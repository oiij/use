import type { RtcSignaling } from '@oiij/web-rtc'
import type { MaybeRefOrGetter } from 'vue'

/**
 * 直播画面来源
 * - screen: 屏幕共享（`getDisplayMedia`，移动端不支持）
 * - camera: 摄像头（`getUserMedia`）
 */
export type LiveSource = 'screen' | 'camera'

/** 主播状态 */
export type LiveBroadcastState = 'idle' | 'preparing' | 'live' | 'stopping' | 'error'

/** 观众状态 */
export type LiveWatcherState = 'idle' | 'joining' | 'watching' | 'ended' | 'error'

/**
 * 画质预设
 * 分辨率与帧率越高，主播给每一路观众的上行开销越大
 */
export type LiveQuality = 'low' | 'medium' | 'high'

/**
 * 在播房间信息
 * 由服务端 `GET /live` 返回，`viewers` 是主播上报的当前观看人数
 * @example
 * const room: LiveRoomInfo = {
 *   room: 'ab12cd',
 *   host: 'k3n8x1',
 *   source: 'screen',
 *   viewers: 2,
 *   startedAt: 1735632000000,
 * }
 */
export type LiveRoomInfo = {
  /** 房间号 */
  room: string
  /** 主播在信令服务里的标识 */
  host: string
  /** 画面来源 */
  source: LiveSource
  /** 房间标题，默认为 undefined */
  title?: string
  /** 当前观看人数 */
  viewers: number
  /** 开播时间戳（毫秒） */
  startedAt: number
}

/**
 * 主播侧的观众记录
 * @example
 * const viewer: LiveViewer = { key: 'p2', joinedAt: 1735632000000 }
 */
export type LiveViewer = {
  /** 观众在信令服务里的标识 */
  key: string
  /** 加入时间戳（毫秒） */
  joinedAt: number
}

/**
 * {@link useLiveBroadcast} 与 {@link useLiveWatcher} 的公共配置
 * @example
 * const options: UseLiveOptions = { quality: 'medium', maxViewers: 6 }
 */
export type UseLiveOptions = {
  /** 信令服务地址，默认为 'ws://localhost:4200/ws' */
  url?: MaybeRefOrGetter<string>
  /** 目录接口地址，默认为由信令地址推导出的 `http://…/live` */
  catalogUrl?: MaybeRefOrGetter<string>
  /** 房间号，主播侧可指定，默认为随机 6 位小写字母数字 */
  room?: MaybeRefOrGetter<string>
  /** 房间标题，主播侧开播时随登记一起上报 */
  title?: MaybeRefOrGetter<string>
  /** 观众上限，主播用，默认为 6，传 0 表示不限，可传响应式引用 */
  maxViewers?: MaybeRefOrGetter<number>
  /** 画质预设，默认为 'medium'，可传响应式引用 */
  quality?: MaybeRefOrGetter<LiveQuality>
  /** 观众等待首个媒体轨的超时（毫秒），默认为 15000 */
  joinTimeout?: number
  /** 主播心跳间隔（毫秒），默认为 15000，传 0 关闭 */
  heartbeatInterval?: number
  /** 自定义信令通道，主要供测试注入，默认为 undefined（使用内置 WebSocket 信令） */
  transport?: RtcSignaling
}

/**
 * 数据通道上的直播握手消息
 * 观众加入与主播下播都走这条通道，媒体协商仍复用信令服务
 * @example
 * const message: LiveHandshakeMessage = { t: 'join' }
 */
export type LiveHandshakeMessage
  = | { t: 'join' }
    | { t: 'ready', room: string, source: LiveSource }
    | { t: 'end', reason: LiveEndReason }
    | { t: 'ping' }
    | { t: 'pong' }

/** 观众被结束观看的原因 */
export type LiveEndReason = 'host-stop' | 'full' | 'kicked' | 'timeout'
