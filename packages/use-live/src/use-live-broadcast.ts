import type { EventHookOn } from '@vueuse/core'
import type { ComputedRef, Ref, ShallowRef } from 'vue'
import type { LiveBroadcastState, LiveEndReason, LiveSource, LiveViewer, UseLiveOptions } from './types'
import { useWebRTC } from '@oiij/web-rtc'
import { createEventHook, tryOnScopeDispose } from '@vueuse/core'
import { computed, ref, shallowRef, toValue } from 'vue'
import { createCatalogClient, deriveCatalogUrl } from './_internal/catalog'
import { decodeHandshake, sendHandshake } from './_internal/join-handshake'
import { captureLiveStream, resolvePreset, stopStream, watchStreamEnded } from './_internal/media-source'
import { createViewerRegistry } from './_internal/viewer-registry'

/** 默认信令地址，与 `live-server` CLI 的默认端口一致 */
const DEFAULT_SIGNALING_URL = 'ws://localhost:4200/ws'
/** 默认观众上限 */
const DEFAULT_MAX_VIEWERS = 6
/** 等待信令注册完成的超时（毫秒） */
const ID_READY_TIMEOUT = 8_000

/**
 * 随机房间号
 * @returns 6 位小写字母数字
 * @example
 * const room = createRoomId()
 */
function createRoomId(): string {
  return Math.random().toString(36).slice(2, 8).padEnd(6, '0')
}

/**
 * 主播侧：一端开播，多端观看
 *
 * 画面通过 `@oiij/web-rtc` 的 P2P 连接单向推给每个观众；观众靠数据通道里的 `join`
 * 握手申请画面，因此无需扩展信令协议。房间目录（谁在播、多少人看）走 HTTP 接口。
 * @param options 直播配置
 * @returns 主播控制对象
 * @example
 * const live = useLiveBroadcast({ quality: 'medium', maxViewers: 6 })
 * await live.start('screen')
 * console.log(live.room.value, live.viewers.value.length)
 */
export function useLiveBroadcast(options: UseLiveOptions = {}): UseLiveBroadcastReturns {
  const {
    url = DEFAULT_SIGNALING_URL,
    heartbeatInterval = 15_000,
    transport,
  } = options

  /** 画质与上限允许响应式，取值时就地解析，保证开播前改配置立即生效 */
  const readQuality = () => toValue(options.quality ?? 'medium')
  const readMaxViewers = () => (options.maxViewers === undefined ? DEFAULT_MAX_VIEWERS : Number(toValue(options.maxViewers)))

  const room = ref(toValue(options.room) ?? createRoomId())
  const title = ref(options.title ? toValue(options.title) : undefined)
  const state = ref<LiveBroadcastState>('idle')
  const source = ref<LiveSource>()
  const stream = shallowRef<MediaStream>()
  const error = ref<string>()
  const viewerList = ref<LiveViewer[]>([])

  const catalog = createCatalogClient(() => options.catalogUrl
    ? String(toValue(options.catalogUrl))
    : deriveCatalogUrl(String(toValue(url))))

  const rtc = useWebRTC(url, transport ? { transport } : undefined)
  const registry = createViewerRegistry(readMaxViewers)
  const channels = new Map<string, RTCDataChannel>()
  /** 观众自己建的通道：握手（ready/end/pong）只走它，主播推流时新建的通道不参与握手 */
  const joinChannels = new Map<string, RTCDataChannel>()

  /**
   * 取用于握手的通道：优先观众自己建的那条
   * @param key 观众标识
   * @returns 数据通道
   * @example
   * sendHandshake(handshakeChannel(key), { t: 'end', reason: 'kicked' })
   */
  function handshakeChannel(key: string): RTCDataChannel | undefined {
    return joinChannels.get(key) ?? channels.get(key)
  }

  const onViewerJoinEvent = createEventHook<LiveViewer>()
  const onViewerLeaveEvent = createEventHook<{ key: string }>()
  const onErrorEvent = createEventHook<{ error: unknown, key?: string }>()

  let media: MediaStream | undefined
  let stopWatchingEnd: (() => void) | undefined
  let heartbeatTimer: ReturnType<typeof setInterval> | undefined

  const viewers = computed(() => viewerList.value)
  const host = computed(() => rtc.id.value)

  function syncViewers() {
    viewerList.value = registry.list()
  }

  function fail(error_: unknown, key?: string) {
    error.value = error_ instanceof Error ? error_.message : String(error_)
    onErrorEvent.trigger({ error: error_, key })
  }

  /** 等待信令注册完成，拿到本端标识后才能登记房间 */
  function waitForId(timeout = ID_READY_TIMEOUT): Promise<string> {
    const current = rtc.id.value
    if (current) {
      return Promise.resolve(current)
    }
    return new Promise<string>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      let off: (() => void) | undefined

      const onRegistered = () => {
        if (timer) {
          clearTimeout(timer)
        }
        off?.()
        resolve(rtc.id.value ?? '')
      }

      off = rtc.onReady(onRegistered).off
      timer = setTimeout(() => {
        off?.()
        reject(new Error('信令连接未就绪，请确认 live-server 已启动'))
      }, timeout)
    })
  }

  /** 向服务端续期并同步观看人数，失败只在开播中提示，避免停播后刷错误 */
  async function reportViewers(): Promise<void> {
    if (state.value !== 'live' || !rtc.id.value) {
      return
    }
    try {
      await catalog.heartbeat({ room: room.value, host: rtc.id.value, viewers: registry.size })
    }
    catch (error_) {
      fail(error_)
    }
  }

  function startHeartbeat() {
    stopHeartbeat()
    if (heartbeatInterval <= 0) {
      return
    }
    heartbeatTimer = setInterval(() => void reportViewers(), heartbeatInterval)
  }

  function stopHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer)
      heartbeatTimer = undefined
    }
  }

  /**
   * 受理一条 join 请求：满员回 end，正常则推流并回 ready
   *
   * 直播是单向的，主播只推不收，所以这里用 `rtc.connect(key, { stream })` 挂流发协商，
   * 不能用 `connectStream` —— 那个会等对端媒体轨，观众不发流就会一直等到超时。
   * @param key 观众标识
   * @param channel 收到 join 的那条通道（握手只走观众自己建的通道，主播推流时会多出一条，不能混用）
   */
  function admitViewer(key: string, channel?: RTCDataChannel): void {
    if (state.value !== 'live' || !media) {
      sendHandshake(channel ?? handshakeChannel(key), { t: 'end', reason: 'host-stop' })
      return
    }
    const known = registry.list().some(viewer => viewer.key === key)
    if (!known && !registry.add(key)) {
      sendHandshake(channel ?? handshakeChannel(key), { t: 'end', reason: 'full' })
      rtc.close(key)
      fail(new Error(`观众 ${key} 被拒绝：已达上限 ${readMaxViewers()} 人`), key)
      return
    }
    if (!known) {
      syncViewers()
      onViewerJoinEvent.trigger({ key, joinedAt: Date.now() })
    }
    if (!rtc.connect(key, { label: 'live', stream: media })) {
      registry.remove(key)
      syncViewers()
      fail(new Error('当前环境不支持 WebRTC，无法推流'), key)
      return
    }
    sendHandshake(channel ?? handshakeChannel(key), { t: 'ready', room: room.value, source: source.value ?? 'camera' })
    void reportViewers()
  }

  rtc.onChannel(({ key, channel }) => {
    channels.set(key, channel)
    channel.addEventListener('close', () => {
      channels.delete(key)
      if (joinChannels.get(key) === channel) {
        joinChannels.delete(key)
      }
    })
    channel.addEventListener('message', (event) => {
      const message = decodeHandshake(event.data)
      if (!message) {
        return
      }
      switch (message.t) {
        case 'join':
          // 只有观众自己建的那条通道会发 join，握手（ready/end）也只往这条通道回
          joinChannels.set(key, channel)
          admitViewer(key, channel)
          break
        case 'ping':
          sendHandshake(channel, { t: 'pong' })
          break
        default:
          break
      }
    })
  })

  rtc.onStateChange(({ key, status }) => {
    if (status !== 'closed' && status !== 'failed') {
      return
    }
    channels.delete(key)
    joinChannels.delete(key)
    if (!registry.list().some(viewer => viewer.key === key)) {
      return
    }
    registry.remove(key)
    syncViewers()
    onViewerLeaveEvent.trigger({ key })
    void reportViewers()
  })

  rtc.onError(({ error: error_, key }) => fail(error_, key))

  /**
   * 开播：采集画面 → 登记房间 → 受理观众
   * @param input 画面来源，默认为 'camera'；移动端与不支持屏幕共享的环境会退化为摄像头
   * @example
   * await start('screen')
   */
  async function start(input: LiveSource = 'camera'): Promise<void> {
    if (state.value === 'live' || state.value === 'preparing') {
      return
    }
    state.value = 'preparing'
    error.value = undefined
    try {
      const hostId = await waitForId()
      const captured = await captureLiveStream(input, resolvePreset(readQuality()))
      media = captured.stream
      stream.value = media
      source.value = captured.source
      await catalog.start({
        room: room.value,
        host: hostId,
        source: captured.source,
        title: title.value,
      })
      stopWatchingEnd = watchStreamEnded(media, () => void stop())
      state.value = 'live'
      startHeartbeat()
      void reportViewers()
    }
    catch (error_) {
      // 采集失败与房间登记失败都要回到干净状态，避免留下采集中的占用设备
      stopWatchingEnd?.()
      stopWatchingEnd = undefined
      stopStream(media)
      media = undefined
      stream.value = undefined
      source.value = undefined
      state.value = 'error'
      fail(error_)
      throw error_
    }
  }

  /**
   * 下播：通知观众 → 断开全部连接 → 注销房间
   * @param reason 通知观众的原因，默认为 'host-stop'
   * @example
   * await stop()
   */
  async function stop(reason: LiveEndReason = 'host-stop'): Promise<void> {
    if (state.value !== 'live' && state.value !== 'preparing' && state.value !== 'error') {
      return
    }
    state.value = 'stopping'
    stopHeartbeat()
    for (const channel of joinChannels.values()) {
      sendHandshake(channel, { t: 'end', reason })
    }
    for (const channel of channels.values()) {
      sendHandshake(channel, { t: 'end', reason })
    }
    joinChannels.clear()
    channels.clear()
    rtc.closeAll()
    registry.clear()
    syncViewers()
    stopWatchingEnd?.()
    stopWatchingEnd = undefined
    stopStream(media)
    media = undefined
    stream.value = undefined
    const hostId = rtc.id.value
    if (hostId) {
      try {
        await catalog.stop({ room: room.value, host: hostId })
      }
      catch (error_) {
        fail(error_)
      }
    }
    source.value = undefined
    state.value = 'idle'
  }

  /**
   * 切换画面来源
   *
   * P0 用「断开 + 观众重连」实现：断开每路连接后，观众侧会自动重新 `join`，
   * 重连时按新画面重新推流，约有 0.5~0.6 秒闪断；等 `@oiij/web-rtc` 提供
   * `replaceTrack` 后可改成原地换轨的无感切换。
   * @param next 目标来源
   * @example
   * await switchSource('camera')
   */
  async function switchSource(next: LiveSource): Promise<void> {
    if (state.value !== 'live') {
      return
    }
    const previous = media
    const captured = await captureLiveStream(next, resolvePreset(readQuality()))
    media = captured.stream
    stream.value = media
    source.value = captured.source
    stopWatchingEnd?.()
    stopWatchingEnd = watchStreamEnded(media, () => void stop())
    // 已连上的观众无法原地换轨，断开后由观众侧自动重连，重连时按新画面重新推流
    for (const viewer of registry.list()) {
      rtc.close(viewer.key)
    }
    syncViewers()
    stopStream(previous)
    void reportViewers()
  }

  /**
   * 踢掉一个观众
   * @param key 观众标识
   * @example
   * kick('p2')
   */
  function kick(key: string): void {
    sendHandshake(handshakeChannel(key), { t: 'end', reason: 'kicked' })
    joinChannels.delete(key)
    channels.delete(key)
    rtc.close(key)
    registry.remove(key)
    syncViewers()
    void reportViewers()
  }

  tryOnScopeDispose(() => void stop())

  return {
    room,
    title,
    host,
    state: computed(() => state.value),
    source: computed(() => source.value),
    stream,
    viewers,
    error: computed(() => error.value),
    start,
    stop,
    switchSource,
    kick,
    onViewerJoin: onViewerJoinEvent.on,
    onViewerLeave: onViewerLeaveEvent.on,
    onError: onErrorEvent.on,
  }
}

/** `useLiveBroadcast` 的返回类型 */
export type UseLiveBroadcastReturns = {
  /** 房间号，开播前可修改 */
  room: Ref<string>
  /** 房间标题，开播时会随登记一起上报 */
  title: Ref<string | undefined>
  /** 主播在信令服务里的标识，注册完成前为 undefined */
  host: ComputedRef<string | undefined>
  /** 主播状态 */
  state: ComputedRef<LiveBroadcastState>
  /** 当前生效的画面来源 */
  source: ComputedRef<LiveSource | undefined>
  /** 正在推送的本地画面，可直接贴到 `<video>` 做本地预览 */
  stream: ShallowRef<MediaStream | undefined>
  /** 当前观众列表 */
  viewers: ComputedRef<LiveViewer[]>
  /** 最近一次错误信息 */
  error: ComputedRef<string | undefined>
  /** 开播 */
  start: (source?: LiveSource) => Promise<void>
  /** 下播 */
  stop: (reason?: LiveEndReason) => Promise<void>
  /** 切换画面来源（P0 会有短暂闪断） */
  switchSource: (source: LiveSource) => Promise<void>
  /** 踢掉指定观众 */
  kick: (key: string) => void
  /** 观众加入 */
  onViewerJoin: EventHookOn<LiveViewer>
  /** 观众离开 */
  onViewerLeave: EventHookOn<{ key: string }>
  /** 错误事件 */
  onError: EventHookOn<{ error: unknown, key?: string }>
}
