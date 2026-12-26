import type { RtcPeerStatus } from '@oiij/web-rtc'
import type { ComputedRef, Ref } from 'vue'
import type { LiveViewer } from '../types'
import { computed, ref, shallowRef } from 'vue'

/** 数据通道上的监听器 */
type FakeListener = (event: unknown) => void

/** 测试用的数据通道：可手动 open、投递消息并记录已发送内容 */
export type FakeChannel = {
  label: string
  readyState: RTCDataChannelState
  sent: string[]
  closed: boolean
  send: (data: string) => void
  close: () => void
  addEventListener: (type: string, listener: FakeListener) => void
  removeEventListener: (type: string, listener: FakeListener) => void
  /** 把通道置为 open 并触发 open 事件 */
  open: () => void
  /** 模拟收到对端消息 */
  emit: (data: string) => void
  /** 某类事件的监听器数量，用于验证监听是否被正确回收 */
  listenerCount: (type: string) => number
}

/**
 * 创建一条假数据通道
 * @param label 通道标签
 * @returns 可在测试里手动驱动的通道
 * @example
 * const channel = createFakeChannel()
 * channel.open()
 */
export function createFakeChannel(label = 'live'): FakeChannel {
  const listeners = new Map<string, Set<FakeListener>>()

  function dispatch(type: string, event: unknown) {
    for (const listener of listeners.get(type) ?? []) {
      listener(event)
    }
  }

  const channel: FakeChannel = {
    label,
    readyState: 'connecting',
    sent: [],
    closed: false,
    send(data: string) {
      channel.sent.push(data)
    },
    close() {
      if (channel.closed) {
        return
      }
      channel.closed = true
      channel.readyState = 'closed'
      dispatch('close', {})
    },
    addEventListener(type, listener) {
      const set = listeners.get(type) ?? new Set<FakeListener>()
      set.add(listener)
      listeners.set(type, set)
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener)
    },
    open() {
      channel.readyState = 'open'
      dispatch('open', {})
    },
    emit(data: string) {
      dispatch('message', { data })
    },
    listenerCount(type: string) {
      return listeners.get(type)?.size ?? 0
    },
  }

  return channel
}

/** 测试用的 `useWebRTC` 替身，方法与事件钩子与真实实现同形 */
export type FakeRtc = {
  id: Ref<string | undefined>
  remoteStreams: ComputedRef<Map<string, MediaStream>>
  onReady: (handler: () => void) => { off: () => void }
  onChannel: (handler: (payload: { key: string, channel: RTCDataChannel }) => void) => { off: () => void }
  onTrack: (handler: (payload: { key: string, stream: MediaStream }) => void) => { off: () => void }
  onStateChange: (handler: (payload: { key: string, status: RtcPeerStatus }) => void) => { off: () => void }
  onError: (handler: (payload: { error: unknown, key?: string }) => void) => { off: () => void }
  connect: (key: string, options?: { label?: string, stream?: MediaStream }) => FakeChannel | undefined
  connectStream: (key: string, stream: MediaStream, options?: { timeout?: number }) => Promise<MediaStream>
  close: (key: string) => void
  closeAll: (keys?: string[]) => void
  /** 测试驱动：信令注册完成 */
  emitReady: (key?: string) => void
  /** 测试驱动：观众侧收到主播的数据通道 */
  emitChannel: (key: string, channel?: FakeChannel) => void
  /** 测试驱动：主播推来远端流 */
  emitTrack: (key: string, stream?: MediaStream) => MediaStream
  /** 测试驱动：对端状态变化 */
  emitState: (key: string, status: RtcPeerStatus) => void
  /** 测试驱动：底层错误 */
  emitError: (error: unknown, key?: string) => void
  /** 已创建的连接，按标识索引 */
  channels: Map<string, FakeChannel>
  /** 每个对端被推过的本地流，按顺序记录 */
  pushed: Map<string, MediaStream[]>
  /** 触发过 close 的标识 */
  closed: string[]
}

/** 构造一条假媒体流 */
export function fakeStream(...kinds: ('audio' | 'video')[]): MediaStream {
  const tracks = kinds.map(kind => ({
    kind,
    id: `${kind}-${Math.random()}`,
    stop: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  return {
    id: `stream-${Math.random()}`,
    getTracks: () => tracks,
    getVideoTracks: () => tracks.filter(track => track.kind === 'video'),
    getAudioTracks: () => tracks.filter(track => track.kind === 'audio'),
  } as unknown as MediaStream
}

/** 构造一条假观众记录 */
export function fakeViewer(key: string): LiveViewer {
  return { key, joinedAt: Date.now() }
}

/**
 * 创建 `useWebRTC` 的测试替身
 * 所有事件都由测试显式触发，因此组合式逻辑可以在 Node 里逐步验证
 * @returns 替身对象
 * @example
 * const rtc = createFakeRtc()
 * rtc.emitReady('host-1')
 */
export function createFakeRtc(): FakeRtc {
  const id = ref<string>()
  const streams = shallowRef(new Map<string, MediaStream>())
  const hooks = {
    ready: new Set<() => void>(),
    channel: new Set<(payload: { key: string, channel: RTCDataChannel }) => void>(),
    track: new Set<(payload: { key: string, stream: MediaStream }) => void>(),
    state: new Set<(payload: { key: string, status: RtcPeerStatus }) => void>(),
    error: new Set<(payload: { error: unknown, key?: string }) => void>(),
  }
  const channels = new Map<string, FakeChannel>()
  const pushed = new Map<string, MediaStream[]>()
  const pending = new Map<string, { resolve: (stream: MediaStream) => void, reject: (error: Error) => void }>()
  const closed: string[] = []

  function subscribe<T>(set: Set<T>, handler: T): { off: () => void } {
    set.add(handler)
    return {
      off: () => {
        set.delete(handler)
      },
    }
  }

  const rtc: FakeRtc = {
    id,
    remoteStreams: computed(() => streams.value),
    onReady: handler => subscribe(hooks.ready, handler),
    onChannel: handler => subscribe(hooks.channel, handler),
    onTrack: handler => subscribe(hooks.track, handler),
    onStateChange: handler => subscribe(hooks.state, handler),
    onError: handler => subscribe(hooks.error, handler),
    connect(key, connectOptions) {
      const channel = createFakeChannel(connectOptions?.label ?? 'live')
      channels.set(key, channel)
      if (connectOptions?.stream) {
        pushed.set(key, [...(pushed.get(key) ?? []), connectOptions.stream])
      }
      return channel
    },
    connectStream(key) {
      return new Promise<MediaStream>((resolve, reject) => {
        pending.set(key, { resolve, reject })
      })
    },
    close(key) {
      closed.push(key)
      channels.get(key)?.close()
      channels.delete(key)
      pending.get(key)?.reject(new Error(`对端 ${key} 在收到媒体流前已关闭`))
      pending.delete(key)
    },
    closeAll(keys) {
      const targets = keys ?? [...new Set([...channels.keys(), ...pending.keys()])]
      for (const key of targets) {
        rtc.close(key)
      }
      streams.value = new Map()
    },
    emitReady(key = 'host-1') {
      id.value = key
      for (const handler of hooks.ready) {
        handler()
      }
    },
    emitChannel(key, channel = createFakeChannel()) {
      channels.set(key, channel)
      for (const handler of hooks.channel) {
        handler({ key, channel: channel as unknown as RTCDataChannel })
      }
      return channel
    },
    emitTrack(key, stream = fakeStream('audio', 'video')) {
      const next = new Map(streams.value)
      next.set(key, stream)
      streams.value = next
      for (const handler of hooks.track) {
        handler({ key, stream })
      }
      pending.get(key)?.resolve(stream)
      pending.delete(key)
      return stream
    },
    emitState(key, status) {
      // 真实实现里对端关闭会连带清掉该键的远端流，这里保持一致
      if (status === 'closed' || status === 'failed') {
        const next = new Map(streams.value)
        next.delete(key)
        streams.value = next
      }
      for (const handler of hooks.state) {
        handler({ key, status })
      }
    },
    emitError(error, key) {
      for (const handler of hooks.error) {
        handler({ error, key })
      }
    },
    channels,
    pushed,
    closed,
  }

  return rtc
}

/**
 * 用假目录服务替换 `fetch`，返回记录下来的请求
 * @param routes 路径到响应体的映射，值为 `[状态码, 响应体]` 时可指定状态码
 * @returns 请求记录
 * @example
 * const calls = stubCatalog({ '/live': [] })
 */
export function stubCatalog(routes: Record<string, unknown>): { calls: { url: string, method: string, body?: any }[] } {
  const calls: { url: string, method: string, body?: any }[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const path = new URL(url).pathname
    calls.push({
      url,
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    })
    const entry = routes[path]
    if (entry === undefined) {
      return new Response('未登记的路由', { status: 404 })
    }
    const [status, body] = Array.isArray(entry) && typeof entry[0] === 'number'
      ? [entry[0] as number, entry[1]]
      : [init?.method === 'POST' ? 201 : 200, entry]
    if (status === 204) {
      return new Response(null, { status })
    }
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    })
  }) as typeof fetch
  return { calls }
}

/**
 * 让出一轮微任务，等组合式内部的异步链推进
 * @param times 让出次数，默认为 3
 * @example
 * await flush()
 */
export async function flush(times = 3): Promise<void> {
  for (let index = 0; index < times; index += 1) {
    await Promise.resolve()
  }
  await new Promise(resolve => setTimeout(resolve, 0))
}
