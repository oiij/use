import type { EventHookOn } from '@vueuse/core'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'
import type { RtcPeerState, RtcPeerStatus, RtcSignaling, RtcSignalMessage, RtcStatus } from './types'
import { createEventHook, tryOnScopeDispose } from '@vueuse/core'
import { computed, markRaw, ref } from 'vue'
import { createPeerSession } from './_internal/rtc-peer'
import { createWebSocketSignaling } from './_internal/rtc-signaling'

/**
 * {@link useWebRTC} 的配置选项
 * 继承原生 `RTCConfiguration`，额外提供信令通道与协商角色配置
 * @example
 * const options: UseWebRTCOptions = {
 *   iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
 *   polite: 'auto',
 * }
 */
export type UseWebRTCOptions = RTCConfiguration & {
  /** WebSocket 子协议列表，默认为 [] */
  protocols?: string[]
  /** 自定义信令通道，默认为 undefined（使用内置 WebSocket 信令） */
  transport?: RtcSignaling
  /** 是否自动建立信令连接，默认为 true */
  autoConnect?: boolean
  /** 冲突协商角色，默认为 'auto'（按 key 字典序自动决定，保证两端互补） */
  polite?: boolean | 'auto'
  /** 信令心跳间隔（毫秒），默认为 25000，传 0 关闭心跳，仅内置 WebSocket 信令生效 */
  heartbeatInterval?: number
  /** 信令存活超时（毫秒），默认为 8000，期间收到任意信令即视为存活，仅内置 WebSocket 信令生效 */
  heartbeatTimeout?: number
  /** 等待对端首个媒体轨的超时（毫秒），默认为 15000，传 0 表示不超时 */
  streamTimeout?: number
}

/**
 * 一对多接通结果
 * 单路失败不影响其它路，因此批量接通不会 reject，失败原因从 `failed` 与 `onError` 获取
 * @example
 * const result: RtcStreamFanoutResult = { streams: new Map(), failed: [] }
 */
export type RtcStreamFanoutResult = {
  /** 已接通的远端流，键为对端标识 */
  streams: Map<string, MediaStream>
  /** 未接通的对端与原因 */
  failed: Array<{ key: string, error: unknown }>
}

/** 默认 ICE 服务器：无配置时也能跨公网建立连接，内网/离线环境可传 `iceServers: []` 关闭 */
const DEFAULT_ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }]
/** 等待对端首个媒体轨的默认超时（毫秒），传 0 表示不超时 */
const DEFAULT_STREAM_TIMEOUT = 15_000

/**
 * WebRTC 实时通信
 *
 * 通过可注入的信令通道为每个对端维护独立的 `RTCPeerConnection`，支持数据通道、媒体流、
 * 完美协商（perfect negotiation）与 ICE 候选缓存，并暴露按对端维度的状态与事件。
 *
 * @param url 信令服务器地址，支持响应式引用
 * @param options WebRTC 配置选项
 * @returns 连接管理对象
 *
 * @example
 * ```ts
 * const { id, status, peers, connect, onChannel } = useWebRTC('ws://localhost:4100/ws')
 *
 * onChannel(({ key, channel }) => {
 *   channel.onmessage = (e) => console.log(key, e.data)
 * })
 *
 * const channel = connect('peer-1', { label: 'chat' })
 * channel?.send('hello')
 * ```
 *
 * @example
 * ```ts
 * const { connectStream, onTrack } = useWebRTC('ws://localhost:4100/ws')
 * const local = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
 *
 * onTrack(({ stream }) => {
 *   videoElement.srcObject = stream
 * })
 *
 * await connectStream('peer-2', local)
 * ```
 *
 * @example
 * ```ts
 * const { send, broadcast, close } = useWebRTC('ws://localhost:4100/ws', {
 *   iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
 * })
 *
 * send('peer-1', 'hi')
 * broadcast('hello everyone')
 * close('peer-1')
 * ```
 *
 * @example
 * ```ts
 * // 一对多（mesh）：一次采集，把同一条流挂到多路连接
 * const { connectStreamAll, remoteStreams } = useWebRTC('ws://localhost:4100/ws')
 * const local = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
 *
 * const { streams, failed } = await connectStreamAll(['peer-1', 'peer-2'], local)
 * for (const [key, stream] of remoteStreams.value) {
 *   console.log(key, stream)
 * }
 * ```
 */
export function useWebRTC(url: MaybeRefOrGetter<string | URL>, options?: UseWebRTCOptions): UseWebRTCReturns {
  const { protocols = [], transport, autoConnect = true, polite = 'auto', heartbeatInterval, heartbeatTimeout, streamTimeout = DEFAULT_STREAM_TIMEOUT, ...restConfig } = options ?? {}
  const rtcConfig: RTCConfiguration = {
    ...restConfig,
    // 未显式配置时给出公共 STUN，避免「只在本机/内网能连」的默认行为
    iceServers: restConfig.iceServers ?? DEFAULT_ICE_SERVERS,
  }
  const supported = typeof RTCPeerConnection !== 'undefined'

  const id = ref<string>()
  const peerMap = ref<Map<string, RtcPeerState>>(new Map())
  const destroyed = ref(false)

  const onReadyEvent = createEventHook<void>()
  const onChannelEvent = createEventHook<{ key: string, channel: RTCDataChannel }>()
  const onTrackEvent = createEventHook<{ key: string, stream: MediaStream }>()
  const onStateChangeEvent = createEventHook<{ key: string, status: RtcPeerStatus }>()
  const onErrorEvent = createEventHook<{ error: unknown, key?: string }>()

  const sessions = new Map<string, ReturnType<typeof createPeerSession>>()
  const trackWaiters = new Map<string, {
    resolve: (stream: MediaStream) => void
    reject: (error: Error) => void
    timer?: ReturnType<typeof setTimeout>
  }>()

  const peers = computed(() => [...peerMap.value.values()])
  const connected = computed(() => peers.value.filter(item => item.status === 'connected').map(item => item.key))
  // 远端流单独存一份：`session.stream` 只保留最后一帧的来源，且不是响应式数据
  const streamMap = ref<Map<string, MediaStream>>(new Map())
  const remoteStreams = computed(() => new Map(streamMap.value))
  const status = computed<RtcStatus>(() => {
    if (destroyed.value) {
      return 'closed'
    }
    if (!id.value) {
      return 'pending'
    }
    return connected.value.length > 0 ? 'connected' : 'ready'
  })

  const signaling: RtcSignaling | null = supported
    ? transport ?? createWebSocketSignaling(url, {
      protocols,
      manual: !autoConnect,
      heartbeatInterval,
      heartbeatTimeout,
      key: () => id.value,
    })
    : null

  function isPolite(key: string): boolean {
    if (typeof polite === 'boolean') {
      return polite
    }
    // 本端标识还没下发时无法比较大小，先按「不礼让」处理，避免两端同时回滚
    if (!id.value) {
      return false
    }
    return id.value < key
  }

  function updateStatus(key: string, next: RtcPeerStatus) {
    const target = peerMap.value.get(key)
    if (target) {
      target.status = next
    }
    onStateChangeEvent.trigger({ key, status: next })
  }

  function ensureSession(key: string) {
    const existing = sessions.get(key)
    if (existing) {
      return existing
    }
    const session = createPeerSession({
      key,
      polite: isPolite(key),
      config: rtcConfig,
      getSelfKey: () => id.value,
      sendSignal: message => signaling?.send(message),
      onStatus: next => updateStatus(key, next),
      onChannel: channel => onChannelEvent.trigger({ key, channel: markRaw(channel) }),
      onTrack: (stream) => {
        const raw = markRaw(stream)
        streamMap.value.set(key, raw)
        const waiter = trackWaiters.get(key)
        if (waiter) {
          trackWaiters.delete(key)
          if (waiter.timer) {
            clearTimeout(waiter.timer)
          }
          waiter.resolve(raw)
        }
        onTrackEvent.trigger({ key, stream: raw })
      },
      onError: error => onErrorEvent.trigger({ error, key }),
    })
    sessions.set(key, session)
    peerMap.value.set(key, { key, status: 'new', polite: isPolite(key) })
    return session
  }

  function handleSignal(message: RtcSignalMessage) {
    switch (message.type) {
      case 'register':
        id.value = message.payload.key
        onReadyEvent.trigger()
        break
      case 'offer': {
        const key = message.payload.from ?? message.payload.key
        void ensureSession(key).acceptOffer(message.payload.desc).catch(error => onErrorEvent.trigger({ error, key }))
        break
      }
      case 'answer': {
        const key = message.payload.from ?? message.payload.key
        void ensureSession(key).acceptAnswer(message.payload.desc).catch(error => onErrorEvent.trigger({ error, key }))
        break
      }
      case 'ice-candidate': {
        const key = message.payload.from ?? message.payload.key
        void ensureSession(key).addCandidate(message.payload.candidate).catch(error => onErrorEvent.trigger({ error, key }))
        break
      }
      case 'bye':
        close(message.payload.from ?? message.payload.key)
        break
      case 'answer-ok':
        break
      case 'error':
        onErrorEvent.trigger({ error: new Error(message.payload.message), key: message.payload.refKey })
        break
    }
  }

  signaling?.onMessage(handleSignal)

  /**
   * 与指定对端建立数据通道
   * 内部会自动创建 `RTCPeerConnection` 并触发完美协商
   * @param key 对端标识
   * @param options 连接选项，可指定通道名称或同时附加本地媒体流
   * @param options.label 数据通道名称，默认为 `channel-<key>`
   * @param options.stream 同时附加的本地媒体流，默认为 undefined
   * @returns 创建的数据通道，运行环境不支持 WebRTC 时返回 undefined
   * @example
   * const channel = connect('peer-1', { label: 'chat' })
   * channel?.onmessage = e => console.log(e.data)
   */
  function connect(key: string, options?: { label?: string, stream?: MediaStream }) {
    if (!supported || !key) {
      return undefined
    }
    const session = ensureSession(key)
    if (options?.stream) {
      session.addStream(options.stream)
    }
    return session.createChannel(options?.label ?? `channel-${key}`)
  }

  /**
   * 与指定对端建立媒体流连接（呼叫与接听共用）
   * 挂载本地流后等待对端首个媒体轨；若对端媒体流已经到达（被叫方接听场景），
   * 会补挂本地流并立即返回已有远端流，因此两端可复用同一段代码
   * @param key 对端标识
   * @param stream 本地媒体流
   * @param options 等待配置
   * @param options.timeout 等待对端首个媒体轨的超时（毫秒），默认为 `streamTimeout`，传 0 表示不超时
   * @returns 收到对端首个媒体轨时 resolve 的远端流；超时或连接被关闭时 reject
   * @example
   * const local = await navigator.mediaDevices.getUserMedia({ video: true })
   * const remote = await connectStream('peer-1', local)
   */
  function connectStream(key: string, stream: MediaStream, options?: { timeout?: number }): Promise<MediaStream> {
    if (!supported) {
      return Promise.reject(new Error('RTCPeerConnection is not supported'))
    }
    const session = ensureSession(key)
    const known = session.stream
    // 先用轨道去重挂本地流：接听时远端流已到，仍然要把自己的画面回给对方
    session.addStream(stream)
    if (known) {
      return Promise.resolve(known)
    }
    const timeout = options?.timeout ?? streamTimeout
    return new Promise<MediaStream>((resolve, reject) => {
      const waiter: Parameters<typeof trackWaiters.set>[1] = { resolve, reject }
      if (timeout > 0) {
        waiter.timer = setTimeout(() => {
          if (trackWaiters.get(key) !== waiter) {
            return
          }
          trackWaiters.delete(key)
          reject(new Error(`等待对端 ${key} 的媒体流超时（${timeout}ms）`))
        }, timeout)
      }
      trackWaiters.set(key, waiter)
    })
  }

  /**
   * 向指定对端发送数据
   * @param key 对端标识
   * @param data 字符串或二进制数据
   * @returns 通道未就绪时返回 false
   * @example
   * send('peer-1', 'hello')
   */
  function send(key: string, data: string | Blob | ArrayBuffer | ArrayBufferView) {
    const channel = sessions.get(key)?.channel
    if (!channel || channel.readyState !== 'open') {
      return false
    }
    ;(channel.send as (data: unknown) => void)(data)
    return true
  }

  /**
   * 向所有已建立的对端广播数据
   * @param data 字符串或二进制数据
   * @example
   * broadcast('hello everyone')
   */
  function broadcast(data: string | Blob | ArrayBuffer | ArrayBufferView) {
    for (const key of sessions.keys()) {
      send(key, data)
    }
  }

  /** 移除并回收某个对端的等待项，避免 `connectStream` 返回的 Promise 永久悬挂 */
  function dropWaiter(key: string, error: Error): void {
    const waiter = trackWaiters.get(key)
    if (!waiter) {
      return
    }
    trackWaiters.delete(key)
    if (waiter.timer) {
      clearTimeout(waiter.timer)
    }
    waiter.reject(error)
  }

  /**
   * 关闭与指定对端的连接
   *
   * 关闭前先发一条 `bye` 信令，对端会立即收到 closed 状态并回收连接；
   * 否则对端只能等 ICE 超时（十几秒到几十秒）才发现这边已经断开。
   * @param key 对端标识
   * @example
   * close('peer-1')
   */
  function close(key: string) {
    const session = sessions.get(key)
    if (!session) {
      return
    }
    signaling?.send({ type: 'bye', payload: { key, from: id.value } })
    session.close()
    sessions.delete(key)
    dropWaiter(key, new Error(`与对端 ${key} 的连接在收到媒体流前已关闭`))
    peerMap.value.delete(key)
    streamMap.value.delete(key)
  }

  /**
   * 同时与多个对端建立媒体流连接（一对多 / mesh）
   *
   * 逐个复用 {@link connectStream}，同一条本地流会被挂到每一条连接；
   * 单路失败不影响其它路，失败项进入 `failed` 并触发 `onError`，因此本方法不会 reject。
   * @param keys 对端标识列表，空值与重复项会被忽略
   * @param stream 本地媒体流
   * @param options 等待配置
   * @param options.timeout 等待每个对端首个媒体轨的超时（毫秒），默认为 `streamTimeout`
   * @returns 已接通的远端流与失败明细
   * @example
   * const local = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
   * const { streams, failed } = await connectStreamAll(['peer-1', 'peer-2'], local)
   * console.log(streams.size, failed.length)
   */
  async function connectStreamAll(keys: string[], stream: MediaStream, options?: { timeout?: number }): Promise<RtcStreamFanoutResult> {
    const unique = [...new Set(keys.filter(Boolean))]
    const result: RtcStreamFanoutResult = { streams: new Map(), failed: [] }
    if (!supported) {
      for (const key of unique) {
        const error = new Error('RTCPeerConnection is not supported')
        result.failed.push({ key, error })
        onErrorEvent.trigger({ error, key })
      }
      return result
    }
    await Promise.all(unique.map(async (key) => {
      try {
        result.streams.set(key, await connectStream(key, stream, options))
      }
      catch (error) {
        result.failed.push({ key, error })
        onErrorEvent.trigger({ error, key })
      }
    }))
    return result
  }

  /**
   * 同时与多个对端建立数据通道（一对多）
   * @param keys 对端标识列表，空值与重复项会被忽略
   * @param options 通道选项，可指定通道名称或同时附加本地媒体流
   * @param options.label 数据通道名称，默认为 `channel-<key>`
   * @param options.stream 同时附加的本地媒体流，默认为 undefined
   * @returns 已创建的数据通道，键为对端标识；运行环境不支持 WebRTC 时为空 Map
   * @example
   * const channels = connectAll(['peer-1', 'peer-2'], { label: 'chat' })
   * channels.get('peer-1')?.addEventListener('open', () => broadcast('hello'))
   */
  function connectAll(keys: string[], options?: { label?: string, stream?: MediaStream }): Map<string, RTCDataChannel> {
    const channels = new Map<string, RTCDataChannel>()
    for (const key of new Set(keys.filter(Boolean))) {
      const channel = connect(key, options)
      if (channel) {
        channels.set(key, channel)
      }
    }
    return channels
  }

  /**
   * 批量关闭对端连接，仅关闭点对点连接，保留信令通道
   * @param keys 对端标识列表，省略时关闭全部对端
   * @example
   * closeAll() // 挂断整场一对多通话
   */
  function closeAll(keys?: string[]): void {
    const targets = keys ? [...new Set(keys.filter(Boolean))] : [...sessions.keys()]
    for (const key of targets) {
      close(key)
    }
  }

  /**
   * 手动建立（或重建）信令连接
   * 仅在 `autoConnect: false` 时需要调用；自定义 `transport` 未实现 `connect` 时为空操作
   * @example
   * const rtc = useWebRTC('ws://localhost:4100/ws', { autoConnect: false })
   * rtc.connectSignaling()
   */
  function connectSignaling(): void {
    signaling?.connect?.()
  }

  /**
   * 销毁全部连接并关闭信令通道
   * 组件卸载或作用域销毁时会自动调用
   * @example
   * destroy()
   */
  function destroy() {
    if (destroyed.value) {
      return
    }
    for (const key of [...sessions.keys()]) {
      close(key)
    }
    // 没有对应会话的等待项也要回收，避免 Promise 悬挂
    for (const key of [...trackWaiters.keys()]) {
      dropWaiter(key, new Error('WebRTC 实例已销毁，未收到媒体流'))
    }
    signaling?.close()
    peerMap.value.clear()
    streamMap.value.clear()
    destroyed.value = true
  }

  tryOnScopeDispose(destroy)

  return {
    id,
    status,
    peers,
    connected,
    remoteStreams,
    connect,
    connectStream,
    connectStreamAll,
    connectAll,
    send,
    broadcast,
    close,
    closeAll,
    connectSignaling,
    destroy,
    onReady: onReadyEvent.on,
    onChannel: onChannelEvent.on,
    onTrack: onTrackEvent.on,
    onStateChange: onStateChangeEvent.on,
    onError: onErrorEvent.on,
  }
}

/**
 * useWebRTC 函数的返回类型
 * 包含本端标识、连接状态、对端状态与事件钩子
 * @example
 * const rtc: UseWebRTCReturns = useWebRTC('ws://localhost:4100/ws')
 */
export type UseWebRTCReturns = {
  /** 本端唯一标识，信令注册完成前为 undefined */
  id: Ref<string | undefined>
  /** 整体连接状态 */
  status: ComputedRef<RtcStatus>
  /** 全部对端状态列表 */
  peers: ComputedRef<RtcPeerState[]>
  /** 已建立连接的对端标识列表 */
  connected: ComputedRef<string[]>
  /** 各对端的远端媒体流，键为对端标识；对端关闭后自动移除 */
  remoteStreams: ComputedRef<Map<string, MediaStream>>
  /** 与指定对端建立数据通道，运行环境不支持 WebRTC 时返回 undefined */
  connect: (key: string, options?: { label?: string, stream?: MediaStream }) => RTCDataChannel | undefined
  /** 与指定对端建立媒体流连接，已收到远端流时补挂本地流并立即返回该远端流 */
  connectStream: (key: string, stream: MediaStream, options?: { timeout?: number }) => Promise<MediaStream>
  /** 一对多接通：同一条本地流挂到多条连接，单路失败不影响其它路 */
  connectStreamAll: (keys: string[], stream: MediaStream, options?: { timeout?: number }) => Promise<RtcStreamFanoutResult>
  /** 一对多建数据通道，返回以对端标识为键的通道 Map */
  connectAll: (keys: string[], options?: { label?: string, stream?: MediaStream }) => Map<string, RTCDataChannel>
  /** 向指定对端发送数据，通道未就绪时返回 false */
  send: (key: string, data: string | Blob | ArrayBuffer | ArrayBufferView) => boolean
  /** 向所有已建立的对端广播数据 */
  broadcast: (data: string | Blob | ArrayBuffer | ArrayBufferView) => void
  /** 关闭与指定对端的连接 */
  close: (key: string) => void
  /** 批量关闭对端连接，省略参数时关闭全部（保留信令连接） */
  closeAll: (keys?: string[]) => void
  /** 手动建立（或重建）信令连接，`autoConnect: false` 时使用 */
  connectSignaling: () => void
  /** 销毁全部连接并关闭信令通道 */
  destroy: () => void
  /** 信令注册完成事件 */
  onReady: EventHookOn<void>
  /** 收到对端数据通道事件 */
  onChannel: EventHookOn<{ key: string, channel: RTCDataChannel }>
  /** 收到对端媒体流事件 */
  onTrack: EventHookOn<{ key: string, stream: MediaStream }>
  /** 对端连接状态变更事件 */
  onStateChange: EventHookOn<{ key: string, status: RtcPeerStatus }>
  /** 错误事件 */
  onError: EventHookOn<{ error: unknown, key?: string }>
}
