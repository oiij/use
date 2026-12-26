// 前后端共享的协议类型，服务端入口也予以导出，便于在服务端代码中引用
export type {
  LiveBroadcastState,
  LiveEndReason,
  LiveHandshakeMessage,
  LiveQuality,
  LiveRoomInfo,
  LiveSource,
  LiveViewer,
  LiveWatcherState,
  UseLiveOptions,
} from './types'

export type { UseLiveBroadcastReturns } from './use-live-broadcast'
export { useLiveBroadcast } from './use-live-broadcast'
export type { UseLiveWatcherReturns } from './use-live-watcher'
export { useLiveWatcher } from './use-live-watcher'
