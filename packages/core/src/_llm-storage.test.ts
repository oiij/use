import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { createPersistence, isPromise, resolveStorage } from './_llm-storage'

function createMemoryAdapter() {
  const store = new Map<string, string>()
  const setItem = vi.fn((key: string, value: string) => {
    store.set(key, value)
  })
  return {
    setItem,
    store,
    getItem: (key: string) => store.get(key) ?? null,
  }
}

describe('isPromise', () => {
  it('识别 Promise 与 thenable，普通值返回 false', () => {
    expect(isPromise(Promise.resolve())).toBe(true)
    expect(isPromise({ then: () => {} })).toBe(true)
    expect(isPromise('text')).toBe(false)
    expect(isPromise(null)).toBe(false)
    expect(isPromise(undefined)).toBe(false)
  })
})

describe('resolveStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('false 关闭持久化，自定义适配器原样返回', () => {
    const adapter = createMemoryAdapter()
    expect(resolveStorage(false)).toBeNull()
    expect(resolveStorage(adapter)).toBe(adapter)
  })

  it('服务端无 window 时返回 null', () => {
    expect(resolveStorage('localStorage')).toBeNull()
  })

  it('浏览器环境按来源取对应存储', () => {
    const localStorage = createMemoryAdapter()
    const sessionStorage = createMemoryAdapter()
    vi.stubGlobal('window', { localStorage, sessionStorage })
    expect(resolveStorage('localStorage')).toBe(localStorage)
    expect(resolveStorage('sessionStorage')).toBe(sessionStorage)
    expect(resolveStorage(undefined)).toBe(localStorage)
  })
})

describe('createPersistence', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('恢复完成前不写入，完成后再落盘', () => {
    const storage = createMemoryAdapter()
    const persistence = createPersistence({ storage, storageKey: 'k', serialize: () => 'v1' })

    persistence.schedule()
    vi.advanceTimersByTime(5000)
    expect(storage.setItem).not.toHaveBeenCalled()

    persistence.markReady()
    vi.advanceTimersByTime(300)
    expect(storage.setItem).toHaveBeenCalledTimes(1)
    expect(storage.store.get('k')).toBe('v1')
  })

  it('连续改动受最大等待时间约束，不会无限推迟', () => {
    const storage = createMemoryAdapter()
    const persistence = createPersistence({ storage, storageKey: 'k', serialize: () => 'v' })
    persistence.markReady()

    for (let i = 0; i < 12; i++) {
      persistence.schedule()
      vi.advanceTimersByTime(100)
    }

    expect(storage.setItem.mock.calls.length).toBeGreaterThanOrEqual(1)
  })

  it('flush 立即写入并跳过未变更状态', () => {
    const storage = createMemoryAdapter()
    const persistence = createPersistence({ storage, storageKey: 'k', serialize: () => 'v' })
    persistence.markReady()

    persistence.flush()
    expect(storage.setItem).not.toHaveBeenCalled()

    persistence.schedule()
    persistence.flush()
    expect(storage.setItem).toHaveBeenCalledTimes(1)
  })

  it('serialize 抛错或返回 null 时不写入', () => {
    const storage = createMemoryAdapter()
    const throwing = createPersistence({
      storage,
      storageKey: 'k',
      serialize: () => {
        throw new Error('boom')
      },
    })
    throwing.markReady()
    throwing.schedule()
    throwing.flush()

    const empty = createPersistence({ storage, storageKey: 'k', serialize: () => null })
    empty.markReady()
    empty.schedule()
    empty.flush()

    expect(storage.setItem).not.toHaveBeenCalled()
  })

  it('作用域销毁时强制落盘挂起的改动', () => {
    const storage = createMemoryAdapter()
    const scope = effectScope()
    scope.run(() => {
      const persistence = createPersistence({ storage, storageKey: 'k', serialize: () => 'v' })
      persistence.markReady()
      persistence.schedule()
    })

    expect(storage.setItem).not.toHaveBeenCalled()
    scope.stop()
    expect(storage.setItem).toHaveBeenCalledTimes(1)
  })

  it('storage 为 null 时完全跳过', () => {
    const persistence = createPersistence({ storage: null, storageKey: 'k', serialize: () => 'v' })
    persistence.markReady()
    persistence.schedule()
    vi.advanceTimersByTime(5000)
    persistence.flush()
    expect(persistence.ready.value).toBe(true)
  })
})
