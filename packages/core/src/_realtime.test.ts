import type { HandlerType, MessageRaw } from './_realtime'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'
import { createRealtimeConnection } from './_realtime'

type FakeConn = {
  readyState: number
  close: () => void
  addEventListener: (type: string, listener: (ev: unknown) => void, options?: { signal: AbortSignal }) => void
  fire: (type: string, ev: unknown) => void
  listeners: Map<string, ((ev: unknown) => void)[]>
}

function createFakeConn(): FakeConn {
  const listeners = new Map<string, ((ev: unknown) => void)[]>()
  const conn: FakeConn = {
    readyState: 1,
    listeners,
    close: vi.fn(),
    addEventListener(type, listener) {
      const list = listeners.get(type) ?? []
      list.push(listener)
      listeners.set(type, list)
    },
    fire(type, ev) {
      for (const listener of listeners.get(type) ?? []) {
        listener(ev)
      }
    },
  }
  return conn
}

type ParseOption = boolean | ((raw: MessageRaw) => Record<string, unknown> | Promise<Record<string, unknown>>)

type ListenerMock = { mock: { calls: unknown[][] } }

let docStub: { visibilityState: string, addEventListener: ReturnType<typeof vi.fn>, removeEventListener: ReturnType<typeof vi.fn> }
let winStub: { addEventListener: ReturnType<typeof vi.fn>, removeEventListener: ReturnType<typeof vi.fn> }

/** 取最近一次注册的监听器：`useEventListener` 重绑时旧监听已被移除 */
function lastListener(target: ListenerMock, type: string) {
  const hits = target.mock.calls.filter(call => call[0] === type)
  return hits[hits.length - 1]?.[1] as ((ev?: unknown) => void) | undefined
}

function fireDoc(type: string) {
  lastListener(docStub.addEventListener, type)?.()
}

function fireWin(type: string, ev?: unknown) {
  lastListener(winStub.addEventListener, type)?.(ev)
}

function createKernel(parseMessage: ParseOption, create: () => FakeConn = createFakeConn, extraOptions: Record<string, unknown> = {}) {
  const connRef = shallowRef<FakeConn | null>(null)
  const api = createRealtimeConnection<HandlerType, string, FakeConn, 'CONNECTING' | 'OPEN' | 'CLOSED', true, unknown>({
    options: { parseMessage, manual: true, ...extraOptions },
    readyStateMap: { 0: 'CONNECTING', 1: 'OPEN', 2: 'CLOSED' },
    initialStatus: 'CLOSED',
    closedStatus: 'CLOSED',
    connRef,
    create,
    retryOn: 'close',
    hasCloseEvent: true,
  })
  return { api, connRef }
}

function fireMessage(connRef: { value: FakeConn | null }, data: string) {
  connRef.value!.fire('message', { data })
}

describe('createRealtimeConnection', () => {
  let intervals: Map<number, () => void>

  beforeEach(() => {
    intervals = new Map()
    let seq = 0
    docStub = { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() }
    winStub = { addEventListener: vi.fn(), removeEventListener: vi.fn() }
    vi.stubGlobal('window', winStub)
    vi.stubGlobal('document', docStub)
    vi.stubGlobal('setInterval', (cb: () => void) => {
      seq += 1
      intervals.set(seq, cb)
      return seq
    })
    vi.stubGlobal('clearInterval', (handle: number) => {
      intervals.delete(handle)
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('多个连接共用一个挂起检测定时器', () => {
    const first = createKernel(false)
    const second = createKernel(false)

    first.api.connect('ws://a')
    second.api.connect('ws://b')
    expect(intervals.size).toBe(1)

    const third = createKernel(false)
    third.api.connect('ws://c')
    expect(intervals.size).toBe(1)

    first.api.destroy()
    expect(intervals.size).toBe(1)

    second.api.destroy()
    third.api.destroy()
    expect(intervals.size).toBe(0)
  })

  it('异步解析按消息到达顺序分发', async () => {
    const delays = [40, 20, 0]
    let index = 0
    const { api, connRef } = createKernel(async () => {
      const wait = delays[index++] ?? 0
      await new Promise(resolve => setTimeout(resolve, wait))
      return { type: 'tick', payload: wait }
    })
    const received: unknown[] = []
    api.registerHandler('tick', (payload) => {
      received.push(payload)
    })

    api.connect('ws://a')
    fireMessage(connRef, '1')
    fireMessage(connRef, '2')
    fireMessage(connRef, '3')

    await vi.waitFor(() => expect(received).toHaveLength(3))
    expect(received).toEqual([
      { type: 'tick', payload: 40 },
      { type: 'tick', payload: 20 },
      { type: 'tick', payload: 0 },
    ])
  })

  it('布尔解析模式同步分发，无需等待微任务', () => {
    const { api, connRef } = createKernel(true)
    const received: unknown[] = []
    api.registerHandler('tick', (payload) => {
      received.push(payload)
    })

    api.connect('ws://a')
    fireMessage(connRef, JSON.stringify({ type: 'tick', n: 1 }))

    expect(received).toEqual([{ type: 'tick', n: 1 }])
  })

  it('连接仍存活时唤醒信号只探活不重建', () => {
    const create = vi.fn(createFakeConn)
    const { api } = createKernel(false, create)
    api.connect('ws://a')
    expect(create).toHaveBeenCalledTimes(1)

    fireWin('pageshow', { persisted: true })
    fireWin('online')
    expect(create).toHaveBeenCalledTimes(1)

    api.destroy()
  })

  it('同一次恢复中的多条信号只重建一次', () => {
    let now = 1000
    vi.spyOn(Date, 'now').mockImplementation(() => now)

    const create = vi.fn(createFakeConn)
    const { api, connRef } = createKernel(false, create)
    api.connect('ws://a')

    connRef.value!.readyState = 3
    fireWin('pageshow', { persisted: true })
    expect(create).toHaveBeenCalledTimes(2)

    // 新连接尚未就绪，同一次恢复的后续信号不得再拆建
    connRef.value!.readyState = 3
    fireWin('online')
    fireWin('pageshow', { persisted: true })
    expect(create).toHaveBeenCalledTimes(2)

    // 合并窗口结束后再次断开才允许重建
    now += 401
    connRef.value!.readyState = 3
    fireWin('online')
    expect(create).toHaveBeenCalledTimes(3)

    api.destroy()
  })

  it('页面隐藏后恢复可见，存活连接不重建', () => {
    const create = vi.fn(createFakeConn)
    const { api } = createKernel(false, create)
    api.connect('ws://a')

    docStub.visibilityState = 'hidden'
    fireDoc('visibilitychange')
    docStub.visibilityState = 'visible'
    fireDoc('visibilitychange')

    expect(create).toHaveBeenCalledTimes(1)
    api.destroy()
  })

  it('页面恢复可见时已断开的连接会重建', () => {
    const create = vi.fn(createFakeConn)
    const { api, connRef } = createKernel(false, create)
    api.connect('ws://a')

    docStub.visibilityState = 'hidden'
    fireDoc('visibilitychange')
    connRef.value!.readyState = 3
    docStub.visibilityState = 'visible'
    fireDoc('visibilitychange')

    expect(create).toHaveBeenCalledTimes(2)
    api.destroy()
  })

  it('主动关闭后不会被挂起的退避重试重新拉起', () => {
    vi.useFakeTimers()
    try {
      const create = vi.fn(createFakeConn)
      const { api, connRef } = createKernel(false, create, { autoRetry: true })
      api.connect('ws://a')

      // 异常关闭进入退避重试
      connRef.value!.readyState = 3
      connRef.value!.fire('close', { code: 1006 })
      expect(create).toHaveBeenCalledTimes(1)

      api.close()
      vi.advanceTimersByTime(5000)
      expect(create).toHaveBeenCalledTimes(1)
      api.destroy()
    }
    finally {
      vi.useRealTimers()
    }
  })
})
