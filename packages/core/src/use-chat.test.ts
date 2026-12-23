import type { ChatStorageAdapter, UseChatReturns } from './use-chat'
import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useChat } from './use-chat'

type Persisted = {
  version: number
  currentSessionId: string
  sessions: unknown[]
}

function createDeferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function createSavedPayload(): string {
  const payload: Persisted = {
    version: 1,
    currentSessionId: 'old',
    sessions: [
      {
        id: 'old',
        title: '旧会话',
        createdAt: 1,
        updatedAt: 1,
        messages: [
          { id: 'm1', role: 'user', content: '历史消息', createdAt: 1, status: 'done' },
        ],
      },
    ],
  }
  return JSON.stringify(payload)
}

function createApi(storage: ChatStorageAdapter) {
  const scope = effectScope()
  const api = scope.run(() => useChat({ storage, storageKey: '__TEST_CHAT__' })) as UseChatReturns
  return { api, dispose: () => scope.stop() }
}

describe('useChat 异步存储恢复', () => {
  it('恢复回来前用户已新建会话时不会被覆盖，历史会话按 id 追加', async () => {
    const deferred = createDeferred<string | null>()
    const storage: ChatStorageAdapter = {
      getItem: () => deferred.promise,
      setItem: vi.fn(),
    }
    const { api, dispose } = createApi(storage)

    expect(api.ready.value).toBe(false)

    // 恢复还没回来，用户先新建了一个会话
    const manual = api.createSession('手写会话')
    expect(api.sessions.value).toHaveLength(2)
    expect(api.sessions.value.some(session => session.id === manual.id)).toBe(true)

    deferred.resolve(createSavedPayload())
    await vi.waitFor(() => expect(api.ready.value).toBe(true))

    const ids = api.sessions.value.map(session => session.id)
    expect(ids).toContain(manual.id)
    expect(ids).toContain('old')
    expect(api.currentSessionId.value).toBe(manual.id)
    expect(api.sessions.value.find(session => session.id === 'old')?.messages[0]?.content).toBe('历史消息')

    dispose()
  })

  it('用户未改动时仍按持久化结果整体恢复', async () => {
    const storage: ChatStorageAdapter = {
      getItem: () => createSavedPayload(),
      setItem: vi.fn(),
    }
    const { api, dispose } = createApi(storage)

    expect(api.ready.value).toBe(true)
    expect(api.sessions.value).toHaveLength(1)
    expect(api.sessions.value[0]?.title).toBe('旧会话')
    expect(api.currentSessionId.value).toBe('old')

    dispose()
  })

  it('恢复完成前不写入存储，完成后才落盘', async () => {
    const deferred = createDeferred<string | null>()
    const setItem = vi.fn()
    const storage: ChatStorageAdapter = {
      getItem: () => deferred.promise,
      setItem,
    }
    const { api, dispose } = createApi(storage)

    api.createSession('草稿')
    expect(setItem).not.toHaveBeenCalled()

    deferred.resolve(null)
    await vi.waitFor(() => expect(api.ready.value).toBe(true))

    api.createSession('第二次')
    await vi.waitFor(() => expect(setItem).toHaveBeenCalled())

    dispose()
  })
})
