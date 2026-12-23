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

function createKernel(parseMessage: ParseOption) {
  const connRef = shallowRef<FakeConn | null>(null)
  const api = createRealtimeConnection<HandlerType, string, FakeConn, 'CONNECTING' | 'OPEN' | 'CLOSED', true, unknown>({
    options: { parseMessage, manual: true },
    readyStateMap: { 0: 'CONNECTING', 1: 'OPEN', 2: 'CLOSED' },
    initialStatus: 'CLOSED',
    closedStatus: 'CLOSED',
    connRef,
    create: () => createFakeConn(),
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
    vi.stubGlobal('window', { addEventListener: vi.fn(), removeEventListener: vi.fn() })
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() })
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
})
