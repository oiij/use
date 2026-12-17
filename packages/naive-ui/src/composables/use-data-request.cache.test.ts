import type { DataRequestCacheOptions } from './_request-cache'
import type { DataObject, UseDataRequestOptions } from './use-data-request'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { useDataRequest } from './use-data-request'

type Row = { id: number }
type TestData = { list: Row[], count: number }

async function flush() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 0))
  await nextTick()
}

let namespaceSeed = 0
function createCacheOptions(overrides: Partial<DataRequestCacheOptions> = {}): DataRequestCacheOptions {
  namespaceSeed += 1
  return { key: `test-cache-${namespaceSeed}`, ...overrides }
}

function createDeferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function createRequest(
  resolver: (params: DataObject) => Promise<TestData>,
  options: UseDataRequestOptions<DataObject, TestData> = {},
) {
  const calls: DataObject[] = []
  const scope = effectScope()
  const request = scope.run(() => useDataRequest<DataObject, TestData, Row>(
    (params: DataObject) => {
      calls.push(params)
      return resolver(params)
    },
    options,
  ))!
  return { calls, request, scope }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useDataRequest 缓存命中', () => {
  it('新鲜期内命中缓存不再发起请求', async () => {
    const { calls, request, scope } = createRequest(
      async () => ({ list: [{ id: 1 }], count: 1 }),
      { cache: createCacheOptions() },
    )
    await flush()

    expect(calls).toHaveLength(1)
    expect(request.fromCache.value).toBe(false)

    request.runParams({ page: 1 })
    await flush()

    expect(calls).toHaveLength(1)
    expect(request.fromCache.value).toBe(true)
    expect(request.list.value).toEqual([{ id: 1 }])
    scope.stop()
  })

  it('按请求参数分桶，回到已缓存的页码直接命中', async () => {
    const { calls, request, scope } = createRequest(
      async params => ({ list: [{ id: params.page }], count: 20 }),
      { cache: createCacheOptions() },
    )
    await flush()

    request.runParams({ page: 2 })
    await flush()
    request.runParams({ page: 1 })
    await flush()

    expect(calls).toHaveLength(2)
    expect(request.list.value).toEqual([{ id: 1 }])
    scope.stop()
  })

  it('相同参数的并发请求只发起一次', async () => {
    const deferred = createDeferred<TestData>()
    const { calls, request, scope } = createRequest(
      () => deferred.promise,
      { cache: createCacheOptions(), manual: true },
    )

    request.runParams({ page: 3 })
    request.runParams({ page: 3 })
    await Promise.resolve()

    expect(calls).toHaveLength(1)

    deferred.resolve({ list: [], count: 0 })
    await flush()
    scope.stop()
  })

  it('invalidateCache 后重新发起请求', async () => {
    const { calls, request, scope } = createRequest(
      async () => ({ list: [], count: 0 }),
      { cache: createCacheOptions() },
    )
    await flush()

    request.runParams({ page: 1 })
    await flush()
    expect(calls).toHaveLength(1)

    request.invalidateCache()
    request.runParams({ page: 1 })
    await flush()

    expect(calls).toHaveLength(2)
    scope.stop()
  })

  it('mutate 修改数据后同步写回缓存', async () => {
    const { calls, request, scope } = createRequest(
      async () => ({ list: [{ id: 1 }], count: 1 }),
      { cache: createCacheOptions() },
    )
    await flush()

    request.mutate(current => ({ list: [{ id: 99 }], count: current?.count ?? 1 }))
    request.runParams({ page: 1 })
    await flush()

    expect(calls).toHaveLength(1)
    expect(request.list.value).toEqual([{ id: 99 }])
    scope.stop()
  })

  it('超过 cacheTime 后缓存失效并重新请求', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
    const { calls, request, scope } = createRequest(
      async () => ({ list: [], count: 0 }),
      { cache: createCacheOptions({ cacheTime: 1000, staleTime: 1000 }) },
    )
    await flush()

    now.mockReturnValue(1_000_000 + 5000)
    request.runParams({ page: 1 })
    await flush()

    expect(calls).toHaveLength(2)
    scope.stop()
  })

  it('超过新鲜期但未过期时先返回旧数据再后台刷新', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
    let version = 0
    const { calls, request, scope } = createRequest(
      async () => {
        version += 1
        return { list: [{ id: version }], count: version }
      },
      { cache: createCacheOptions({ cacheTime: 10_000, staleTime: 100 }), manual: true },
    )

    await request.runParamsAsync({ page: 1 })
    expect(request.list.value).toEqual([{ id: 1 }])

    now.mockReturnValue(1_000_000 + 500)
    request.runParams({ page: 1 })
    await flush()

    expect(calls).toHaveLength(2)
    expect(request.list.value).toEqual([{ id: 2 }])
    expect(request.pagination.value.itemCount).toBe(2)
    expect(request.fromCache.value).toBe(false)
    scope.stop()
  })
})

describe('useDataRequest 乐观更新', () => {
  it('立即应用乐观数据，成功后提交服务端数据', async () => {
    const responses = [createDeferred<TestData>(), createDeferred<TestData>()]
    let index = 0
    const { request, scope } = createRequest(
      () => responses[index++]!.promise,
      { cache: createCacheOptions(), manual: true },
    )

    const initial = request.runParamsAsync({ page: 1 })
    responses[0]!.resolve({ list: [{ id: 1 }, { id: 2 }], count: 2 })
    await initial

    const task = request.runOptimistic({ page: 1 }, current => ({
      ...current!,
      list: current!.list.filter(row => row.id !== 1),
    }))
    expect(request.list.value).toEqual([{ id: 2 }])

    responses[1]!.resolve({ list: [{ id: 2 }], count: 1 })
    await task

    expect(request.list.value).toEqual([{ id: 2 }])
    expect(request.pagination.value.itemCount).toBe(1)
    scope.stop()
  })

  it('请求失败时回滚数据与缓存', async () => {
    const responses = [createDeferred<TestData>(), createDeferred<TestData>()]
    let index = 0
    const { calls, request, scope } = createRequest(
      () => responses[index++]!.promise,
      { cache: createCacheOptions(), manual: true },
    )

    const initial = request.runParamsAsync({ page: 1 })
    responses[0]!.resolve({ list: [{ id: 1 }, { id: 2 }], count: 2 })
    await initial

    const task = request.runOptimistic({ page: 1 }, current => ({
      ...current!,
      list: current!.list.filter(row => row.id !== 1),
    }))
    expect(request.list.value).toEqual([{ id: 2 }])

    responses[1]!.reject(new Error('boom'))
    await expect(task).rejects.toThrow('boom')

    expect(request.list.value).toEqual([{ id: 1 }, { id: 2 }])

    request.runParams({ page: 1 })
    await flush()
    expect(calls).toHaveLength(2)
    expect(request.list.value).toEqual([{ id: 1 }, { id: 2 }])
    scope.stop()
  })

  it('默认失效整个命名空间，避免其它页命中旧数据', async () => {
    const responses = [
      createDeferred<TestData>(),
      createDeferred<TestData>(),
      createDeferred<TestData>(),
      createDeferred<TestData>(),
    ]
    let index = 0
    const { calls, request, scope } = createRequest(
      () => responses[index++]!.promise,
      { cache: createCacheOptions(), manual: true },
    )

    const first = request.runParamsAsync({ page: 1 })
    responses[0]!.resolve({ list: [{ id: 1 }, { id: 2 }], count: 4 })
    await first

    const second = request.runParamsAsync({ page: 2 })
    responses[1]!.resolve({ list: [{ id: 3 }, { id: 4 }], count: 4 })
    await second

    request.runParams({ page: 1 })
    await flush()
    expect(calls).toHaveLength(2)

    const task = request.runOptimistic({}, current => ({
      ...current!,
      list: current!.list.filter(row => row.id !== 1),
      count: current!.count - 1,
    }))
    responses[2]!.resolve({ list: [{ id: 2 }], count: 3 })
    await task

    request.runParams({ page: 2 })
    await flush()
    // 乐观更新本身触发第 3 次请求（第一页），第二页缓存已失效因此触发第 4 次请求
    expect(calls).toHaveLength(4)

    responses[3]!.resolve({ list: [{ id: 3 }, { id: 4 }], count: 3 })
    await flush()
    scope.stop()
  })

  it('修改缓存关键参数时降级为普通请求', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const responses = [createDeferred<TestData>(), createDeferred<TestData>()]
    let index = 0
    const { request, scope } = createRequest(
      () => responses[index++]!.promise,
      { cache: createCacheOptions(), manual: true },
    )

    const initial = request.runParamsAsync({ page: 1 })
    responses[0]!.resolve({ list: [{ id: 1 }], count: 1 })
    await initial

    const task = request.runOptimistic({ page: 2 }, current => current!)
    expect(warn).toHaveBeenCalled()

    responses[1]!.resolve({ list: [{ id: 2 }], count: 2 })
    await task

    expect(request.list.value).toEqual([{ id: 2 }])
    scope.stop()
  })

  it('乐观阶段可按 patchPagination 修正分页并在失败时回滚', async () => {
    const responses = [createDeferred<TestData>(), createDeferred<TestData>()]
    let index = 0
    const { request, scope } = createRequest(
      () => responses[index++]!.promise,
      { cache: createCacheOptions(), manual: true },
    )

    const initial = request.runParamsAsync({ page: 1 })
    responses[0]!.resolve({ list: [{ id: 1 }, { id: 2 }], count: 2 })
    await initial
    expect(request.pagination.value.itemCount).toBe(2)

    const task = request.runOptimistic({}, current => ({
      ...current!,
      list: current!.list.filter(row => row.id !== 1),
      count: current!.count - 1,
    }), { patchPagination: { itemCount: 1 } })
    expect(request.pagination.value.itemCount).toBe(1)

    responses[1]!.reject(new Error('boom'))
    await expect(task).rejects.toThrow('boom')

    expect(request.pagination.value.itemCount).toBe(2)
    expect(request.list.value).toEqual([{ id: 1 }, { id: 2 }])
    scope.stop()
  })
})

describe('useDataRequest 多实例同步', () => {
  it('同命名空间实例在缓存写入后同步数据', async () => {
    const cache = createCacheOptions()
    const first = createRequest(async () => ({ list: [{ id: 1 }], count: 1 }), { cache, manual: true })
    const second = createRequest(async () => ({ list: [{ id: 1 }], count: 1 }), { cache, manual: true })

    await first.request.runParamsAsync({ page: 1 })
    await second.request.runParamsAsync({ page: 1 })
    expect(second.request.list.value).toEqual([{ id: 1 }])

    first.request.mutate(() => ({ list: [{ id: 2 }], count: 1 }))
    await flush()

    expect(second.request.list.value).toEqual([{ id: 2 }])
    first.scope.stop()
    second.scope.stop()
  })

  it('缓存被移除时已加载的实例自动重新拉取', async () => {
    const cache = createCacheOptions()
    let call = 0
    const api = async () => {
      call += 1
      return { list: [{ id: call }], count: 1 }
    }
    const first = createRequest(api, { cache, manual: true })
    const second = createRequest(api, { cache, manual: true })

    await first.request.runParamsAsync({ page: 1 })
    await second.request.runParamsAsync({ page: 1 })
    expect(call).toBe(1)

    first.request.invalidateCache()
    await flush()

    expect(call).toBe(2)
    expect(second.request.list.value).toEqual([{ id: 2 }])
    first.scope.stop()
    second.scope.stop()
  })
})

describe('useDataRequest 缓存预热', () => {
  it('预热只写缓存，不改变当前数据与 loading', async () => {
    const { calls, request, scope } = createRequest(
      async () => ({ list: [{ id: 1 }], count: 1 }),
      { cache: createCacheOptions(), manual: true },
    )

    await request.warmCache({ page: 1 })

    expect(calls).toHaveLength(1)
    expect(request.data.value).toBeUndefined()
    expect(request.loading.value).toBe(false)
    expect(request.fromCache.value).toBe(false)

    await request.runParamsAsync({ page: 1 })

    expect(calls).toHaveLength(1)
    expect(request.list.value).toEqual([{ id: 1 }])
    expect(request.fromCache.value).toBe(true)
    scope.stop()
  })
})
