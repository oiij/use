import type { RequestCacheAdapter } from './_request-cache'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearRequestCache, createRequestCache } from './_request-cache'

type Row = { id: number }

function createMemoryAdapter() {
  const store = new Map<string, string>()
  const adapter: RequestCacheAdapter = {
    get: key => store.get(key) ?? null,
    set: (key, value) => {
      store.set(key, value)
    },
    remove: (key) => {
      store.delete(key)
    },
  }
  return { adapter, store }
}

function readPersisted(store: Map<string, string>) {
  const raw = [...store.values()][0]
  if (!raw)
    return { v: 0, entries: {} as Record<string, unknown> }
  return JSON.parse(raw) as { v: number, entries: Record<string, unknown> }
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

afterEach(() => {
  clearRequestCache()
  vi.restoreAllMocks()
})

describe('requestCache 持久化体积护栏', () => {
  it('超过单条体积上限的条目不会写入存储', async () => {
    const { adapter, store } = createMemoryAdapter()
    const cache = createRequestCache<{ page: number }, { huge: string }>({
      key: 'oversize',
      storage: adapter,
      api: async () => ({ huge: '' }),
    })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    cache.write({ page: 1 }, { huge: 'x'.repeat(600_000) })
    cache.flush()

    expect(warn).toHaveBeenCalled()
    expect(Object.keys(readPersisted(store).entries)).toHaveLength(0)
  })

  it('体积超限只跳过该条目，后续正常条目仍能落盘', async () => {
    const { adapter, store } = createMemoryAdapter()
    const cache = createRequestCache<{ page: number }, { huge: string }>({
      key: 'oversize-mixed',
      storage: adapter,
      api: async () => ({ huge: '' }),
    })
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    cache.write({ page: 1 }, { huge: 'x'.repeat(600_000) })
    cache.write({ page: 2 }, { huge: 'ok' })
    cache.flush()

    const entries = readPersisted(store).entries as Record<string, { data: { huge: string } }>
    const keys = Object.keys(entries)
    expect(keys).toHaveLength(1)
    expect(Object.values(entries)[0]?.data.huge).toBe('ok')
  })

  it('已落盘的超限条目在重写时被删除', async () => {
    const { adapter, store } = createMemoryAdapter()
    const cache = createRequestCache<{ page: number }, { huge: string }>({
      key: 'oversize-rewrite',
      storage: adapter,
      api: async () => ({ huge: '' }),
    })
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    cache.write({ page: 1 }, { huge: 'ok' })
    cache.flush()
    expect(Object.keys(readPersisted(store).entries)).toHaveLength(1)

    cache.write({ page: 1 }, { huge: 'x'.repeat(600_000) })
    cache.flush()
    expect(Object.keys(readPersisted(store).entries)).toHaveLength(0)
  })
})

describe('requestCache 持久化淘汰', () => {
  it('按最近访问时间淘汰，读过的条目不会被先清掉', async () => {
    const { adapter, store } = createMemoryAdapter()
    const cache = createRequestCache<{ page: number }, { list: Row[] }>({
      key: 'lru',
      storage: adapter,
      max: 2,
      staleTime: -1,
      api: async () => ({ list: [] }),
    })

    cache.write({ page: 1 }, { list: [{ id: 1 }] })
    await sleep(5)
    cache.write({ page: 2 }, { list: [{ id: 2 }] })
    await sleep(5)
    // 读取 page 1，刷新它的 access 时间
    await cache.service({ page: 1 })
    await sleep(5)
    cache.write({ page: 3 }, { list: [{ id: 3 }] })
    cache.flush()

    const keys = Object.keys(readPersisted(store).entries)
    expect(keys).toHaveLength(2)
    expect(keys).toContain(cache.entryKey({ page: 1 }))
    expect(keys).not.toContain(cache.entryKey({ page: 2 }))
  })
})

describe('requestCache 运行时行为', () => {
  it('相同参数的并发请求只发起一次', async () => {
    const api = vi.fn(async () => {
      await sleep(5)
      return { list: [{ id: 1 }] }
    })
    const cache = createRequestCache<{ page: number }, { list: Row[] }>({
      key: 'dedupe',
      api,
    })

    const [first, second] = await Promise.all([
      cache.service({ page: 1 }),
      cache.service({ page: 1 }),
    ])

    expect(api).toHaveBeenCalledTimes(1)
    expect(first).toEqual(second)
  })

  it('内存模式按命名空间隔离且超限淘汰最久未用条目', async () => {
    const apiA = vi.fn(async () => ({ list: [{ id: 1 }] }))
    const cacheA = createRequestCache<{ page: number }, { list: Row[] }>({
      key: 'ns-a',
      max: 2,
      staleTime: -1,
      api: apiA,
    })
    const cacheB = createRequestCache<{ page: number }, { list: Row[] }>({
      key: 'ns-b',
      max: 2,
      staleTime: -1,
      api: vi.fn(async () => ({ list: [{ id: 2 }] })),
    })

    await cacheA.service({ page: 1 })
    await cacheA.service({ page: 2 })
    await cacheA.service({ page: 3 })
    // page 1 已被淘汰，会重新请求；page 3 仍在内存里
    apiA.mockClear()
    await cacheA.service({ page: 1 })
    expect(apiA).toHaveBeenCalledTimes(1)
    await cacheA.service({ page: 3 })
    expect(apiA).toHaveBeenCalledTimes(1)

    // 另一个命名空间的同名参数不会命中
    expect(cacheB.entryKey({ page: 3 })).not.toBe(cacheA.entryKey({ page: 3 }))
  })

  it('clearRequestCache 会广播到所有命名空间并清空自定义适配器', async () => {
    const { adapter, store } = createMemoryAdapter()
    const eventsA: string[] = []
    const eventsB: string[] = []
    const cacheA = createRequestCache<{ page: number }, { list: Row[] }>({
      key: 'clear-a',
      storage: adapter,
      api: async () => ({ list: [] }),
    })
    const cacheB = createRequestCache<{ page: number }, { list: Row[] }>({
      key: 'clear-b',
      storage: adapter,
      api: async () => ({ list: [] }),
    })
    cacheA.subscribe(event => eventsA.push(event.type))
    cacheB.subscribe(event => eventsB.push(event.type))

    cacheA.write({ page: 1 }, { list: [] })
    cacheB.write({ page: 1 }, { list: [] })
    cacheA.flush()
    cacheB.flush()
    expect(store.size).toBe(2)

    clearRequestCache()

    expect(eventsA).toContain('clear')
    expect(eventsB).toContain('clear')
    expect(store.size).toBe(0)
  })
})
