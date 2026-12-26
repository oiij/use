/**
 * 直播服务配置
 * 信令部分完全沿用 `@oiij/web-rtc` 的配置项，这里只补充目录侧参数
 * @example
 * const options: LiveServerOptions = { path: '/ws', idleTimeout: 45_000 }
 */
export type LiveServerOptions = {
  /** WebSocket 挂载路径，默认为 '/ws' */
  path?: string
  /** 查询接口允许的跨域来源，默认为 '*' */
  cors?: string
  /** 主播心跳超时（毫秒），超过未被续期的房间会被清理，默认为 45000 */
  idleTimeout?: number
  /** 握手鉴权钩子，透传给信令中心，返回 false 时以 401 拒绝连接 */
  onConnect?: (request: Request) => boolean | void | Promise<boolean | void>
}
