/**
 * WebRTC 信令服务配置
 * 同时用于 {@link RtcHub} 与 `createRtcServer`
 * @example
 * const options: RtcServerOptions = { path: '/ws', maxPayloadSize: 64 * 1024 }
 */
export type RtcServerOptions = {
  /** WebSocket 挂载路径，默认为 '/ws' */
  path?: string
  /** 查询接口（`/`、`/health`、`/peers`）允许的跨域来源，默认为 '*' */
  cors?: string
  /** 自定义标识生成函数，默认为 8 位短 uuid */
  keyGenerator?: () => string
  /** 单条信令消息的最大字节数，默认为 65536 */
  maxPayloadSize?: number
  /** 单个连接每秒最多可转发的信令条数，默认为 50，传 0 关闭限流 */
  maxMessagesPerSecond?: number
  /** 握手鉴权钩子，返回 false 时以 401 拒绝连接，默认为 undefined（全部放行） */
  onConnect?: (request: Request) => boolean | void | Promise<boolean | void>
}
