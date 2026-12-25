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
} from '../src/types'

export type { LiveMutationResult, LiveStartInput, LiveStartResult } from './core/live-hub'
export { LiveHub } from './core/live-hub'
export type { LiveServerOptions } from './core/types'
export { createLiveServer } from './http/app'

// 信令层的构造器原样透出，嵌入已有服务时无需再单独安装 web-rtc
export { createRtcServer, createWsHooks, RtcHub } from '@oiij/web-rtc/server'
