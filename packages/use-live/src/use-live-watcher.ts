import type { EventHookOn } from '@vueuse/core'
import type { ComputedRef, ShallowRef } from 'vue'
import type { LiveEndReason, LiveRoomInfo, LiveSource, LiveWatcherState, UseLiveOptions } from './types'
import { useWebRTC } from '@oiij/web-rtc'
import { createEventHook, tryOnScopeDispose } from '@vueuse/core'
import { computed, ref, shallowRef, toValue } from 'vue'
import { createCatalogClient, deriveCatalogUrl } from './_internal/catalog'
import { decodeHandshake, sendHandshake, whenChannelOpen } from './_internal/join-handshake'

/** 默认信令地址，与 `live-server` CLI 的默认端口一致 */
const DEFAULT_SIGNALING_URL = 'ws://localhost:4200/ws'
/** 观众自动重连次数上限（主播切源会短暂断开） */
const MAX_REJOIN_ATTEMPTS = 3
/** 数据通道就绪等待（毫秒） */
const CHANNEL_TIMEOUT = 8_000
/** 等待本端信令注册完成的超时（毫秒） */
const ID_READY_TIMEOUT = 8_000

/**
 * 观众侧：加入别人的直播，只收不发
 *
 * 观众不采集本地音视频，只通过数据通道发送 `join` 申请，等主播把画面推过来；
 * 主播切源或短暂抖动断开会自动重连，房间下播则收到 `ended`。
 * @param options 直播配置
 * @returns 观众控制对象
 * @example
 * const live = useLiveWatcher()
 * await live.refresh()
 * await live.watch('ab12cd')
 * video.srcObject = live.stream.value
 */
export function useLiveWatcher(options: UseLiveOptions = {}): UseLiveWatcherReturns {
  const { url = DEFAULT_SIGNALING_URL, joinTimeout = 15_000, transport } = options

  const catalog = createCatalogClient(() => options.catalogUrl
    ? String(toValue(options.catalogUrl))
    : deriveCatalogUrl(String(toValue(url))))

  const rtc = useWebRTC(url, transport ? { transport } : undefined)

  const rooms = ref<LiveRoomInfo[]>([])
  const state = ref<LiveWatcherState>('idle')
  const stream = shallowRef<MediaStream>()
  const room = ref<string>()
  const host = ref<string>()
  const source = ref<LiveSource>()
  const title = ref<string>()
  const error = ref<string>()

  const onEndedEvent = createEventHook<{ room?: string, reason: LiveEndReason }>()
  const onErrorEvent = createEventHook<{ error: unknown }>()

  let channel: RTCDataChannel | undefined
  let rejoinAttempts = 0
  let leaving = false
  /** 重连令牌：每次结束或新的重连都会自增，用来作废等待中的旧重连 */
  let rejoinToken = 0
  /** 是否已有一次重连在途，重复的断开事件不再排新的退避 */
  let rejoining = false
  /** 正在等画面时被结束（踢人、满员、下播），用它把等待提前打断 */
  let abortTrackWait: ((error: Error) => void) | undefined

  /** 结束原因对应的提示文案 */
  function endReasonText(reason: LiveEndReason): string {
    switch (reason) {
      case 'kicked':
        return '已被主播移出房间'
      case 'full':
        return '房间已满'
      case 'host-stop':
        return '主播已下播'
      default:
        return '直播已结束'
    }
  }

  /** 是否已被结束或主动离开（此时不要再把状态改成 error） */
  function isSettled(): boolean {
    return state.value === 'ended' || state.value === 'idle'
  }

  function fail(error_: unknown) {
    error.value = error_ instanceof Error ? error_.message : String(error_)
    onErrorEvent.trigger({ error: error_ })
  }

  /** 结束观看：带原因通知 UI，并释放连接与画面 */
  function finish(reason: LiveEndReason) {
    if (leaving || state.value === 'ended' || state.value === 'idle') {
      return
    }
    leaving = true
    rejoinToken += 1
    channel = undefined
    // 还没等到画面就被结束（满员/踢人/下播），把 watch() 的等待立刻打断
    abortTrackWait?.(new Error(endReasonText(reason)))
    rtc.closeAll()
    stream.value = undefined
    state.value = 'ended'
    onEndedEvent.trigger({ room: room.value, reason })
    leaving = false
  }

  /** 等主播的媒体轨；先查已到位的远端流，避免重复等待 */
  function waitTrack(hostKey: string, timeout: number): Promise<MediaStream> {
    const known = rtc.remoteStreams.value.get(hostKey)
    if (known) {
      return Promise.resolve(known)
    }
    return new Promise<MediaStream>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      let off: (() => void) | undefined

      const cleanup = () => {
        if (timer) {
          clearTimeout(timer)
        }
        off?.()
        abortTrackWait = undefined
      }

      const onIncoming = (payload: { key: string, stream: MediaStream }) => {
        if (payload.key !== hostKey) {
          return
        }
        cleanup()
        resolve(payload.stream)
      }

      abortTrackWait = (error) => {
        cleanup()
        reject(error)
      }
      off = rtc.onTrack(onIncoming).off
      if (timeout > 0) {
        timer = setTimeout(() => {
          cleanup()
          reject(new Error(`等待主播画面超时（${timeout}ms）`))
        }, timeout)
      }
    })
  }

  /**
   * 等待本端信令注册完成
   *
   * 注册前发出的 offer 没有 `from`，信令服务无法把 answer 路由回来，通道会一直等到超时，
   * 所以必须先拿到自己的 ID 再建通道。
   * @param timeout 超时毫秒数
   * @returns 本端标识
   * @example
   * await waitForId()
   */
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

  /** 建立数据通道 → 发 join → 等画面 */
  async function joinHost(hostKey: string, timeout: number): Promise<MediaStream> {
    await waitForId()
    const created = rtc.connect(hostKey, { label: 'live' })
    if (!created) {
      throw new Error('当前环境不支持 WebRTC 数据通道')
    }
    channel = created
    channel.addEventListener('message', (event) => {
      const message = decodeHandshake(event.data)
      if (!message) {
        return
      }
      if (message.t === 'end') {
        finish(message.reason)
      }
      else if (message.t === 'ping') {
        sendHandshake(channel, { t: 'pong' })
      }
    })
    await whenChannelOpen(created, CHANNEL_TIMEOUT)
    sendHandshake(created, { t: 'join' })
    return waitTrack(hostKey, timeout)
  }

  /**
   * 主播掉线后自动重连：房间还在播就重新申请，房间没了就结束
   *
   * 一次断开可能同时收到通道关闭与连接关闭两个事件，因此用 `rejoining` 做在途去重，
   * 否则第二次事件会白等一轮退避，重连时间被拉长一倍。
   */
  async function autoRejoin(): Promise<void> {
    if (rejoining || leaving || state.value !== 'watching' || !host.value) {
      return
    }
    if (rejoinAttempts >= MAX_REJOIN_ATTEMPTS) {
      finish('host-stop')
      return
    }
    rejoinAttempts += 1
    rejoining = true
    // 断开信号可能比「被踢/下播」的握手先到，等待期间状态已结束时必须放弃这次重连
    const token = ++rejoinToken
    try {
      await new Promise(resolve => setTimeout(resolve, 500 * rejoinAttempts))
      if (token !== rejoinToken || state.value !== 'watching' || leaving) {
        return
      }
      const info = await catalog.get(room.value ?? '')
      if (token !== rejoinToken || state.value !== 'watching' || leaving) {
        return
      }
      host.value = info.host
      source.value = info.source
      title.value = info.title
      stream.value = await joinHost(info.host, joinTimeout)
      if (token !== rejoinToken) {
        return
      }
      state.value = 'watching'
    }
    catch (error_) {
      fail(error_)
      finish('host-stop')
    }
    finally {
      rejoining = false
    }
  }

  rtc.onStateChange(({ key, status }) => {
    if (key !== host.value || (status !== 'closed' && status !== 'failed')) {
      return
    }
    void autoRejoin()
  })

  rtc.onError(({ error: error_ }) => fail(error_))

  /**
   * 刷新在播房间列表
   * @example
   * await refresh()
   */
  async function refresh(): Promise<LiveRoomInfo[]> {
    try {
      rooms.value = await catalog.list()
      return rooms.value
    }
    catch (error_) {
      fail(error_)
      return rooms.value
    }
  }

  /**
   * 加入一个房间并等待第一帧画面
   * @param roomId 房间号
   * @returns 主播的媒体流
   * @example
   * const media = await watch('ab12cd')
   */
  async function watch(roomId: string): Promise<MediaStream> {
    if (state.value === 'joining') {
      throw new Error('正在加入其它房间，请稍候')
    }
    if (state.value === 'watching' && room.value === roomId && stream.value) {
      return stream.value
    }
    state.value = 'joining'
    error.value = undefined
    rejoinAttempts = 0
    rejoinToken += 1
    room.value = roomId
    try {
      const info = await catalog.get(roomId)
      host.value = info.host
      source.value = info.source
      title.value = info.title
      stream.value = await joinHost(info.host, joinTimeout)
      state.value = 'watching'
      return stream.value
    }
    catch (error_) {
      // 已经被主播结束（满员、踢人、下播）或主动离开时保留自身状态，不要覆盖成 error
      if (!isSettled()) {
        state.value = 'error'
        fail(error_)
        rtc.closeAll()
      }
      throw error_
    }
  }

  /**
   * 离开当前房间
   * @example
   * leave()
   */
  function leave(): void {
    leaving = true
    rejoinToken += 1
    channel = undefined
    // 正在等画面时主动离开，把 watch() 的等待打断
    abortTrackWait?.(new Error('已离开房间'))
    rtc.closeAll()
    stream.value = undefined
    room.value = undefined
    host.value = undefined
    source.value = undefined
    title.value = undefined
    state.value = 'idle'
    leaving = false
  }

  tryOnScopeDispose(() => leave())

  return {
    rooms: computed(() => rooms.value),
    state: computed(() => state.value),
    stream,
    room: computed(() => room.value),
    host: computed(() => host.value),
    source: computed(() => source.value),
    title: computed(() => title.value),
    error: computed(() => error.value),
    refresh,
    watch,
    leave,
    onEnded: onEndedEvent.on,
    onError: onErrorEvent.on,
  }
}

/** `useLiveWatcher` 的返回类型 */
export type UseLiveWatcherReturns = {
  /** 在播房间列表 */
  rooms: ComputedRef<LiveRoomInfo[]>
  /** 观众状态 */
  state: ComputedRef<LiveWatcherState>
  /** 主播的媒体流，未加入或已结束时为 undefined */
  stream: ShallowRef<MediaStream | undefined>
  /** 当前房间号 */
  room: ComputedRef<string | undefined>
  /** 当前主播标识 */
  host: ComputedRef<string | undefined>
  /** 当前画面来源 */
  source: ComputedRef<LiveSource | undefined>
  /** 当前房间标题 */
  title: ComputedRef<string | undefined>
  /** 最近一次错误信息 */
  error: ComputedRef<string | undefined>
  /** 刷新房间列表 */
  refresh: () => Promise<LiveRoomInfo[]>
  /** 加入房间并等待第一帧画面 */
  watch: (room: string) => Promise<MediaStream>
  /** 离开房间 */
  leave: () => void
  /** 直播结束事件（主播下播、被踢、满员、超时） */
  onEnded: EventHookOn<{ room?: string, reason: LiveEndReason }>
  /** 错误事件 */
  onError: EventHookOn<{ error: unknown }>
}
