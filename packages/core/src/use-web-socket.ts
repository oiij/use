import type { MaybeRefOrGetter, ShallowRef } from 'vue'
import type { HandlerType, KernelReturns, MessageRaw, RealtimeOptions } from './_realtime'
import { shallowRef } from 'vue'
import { createRealtimeConnection } from './_realtime'
import { pushLimited } from './_utils'

/**
 * WebSocket 连接状态类型
 * - CONNECTING: 连接中
 * - OPEN: 已连接
 * - CLOSING: 关闭中
 * - CLOSED: 已关闭
 * - PENDING: 待连接
 */
type State = 'CONNECTING' | 'OPEN' | 'CLOSING' | 'CLOSED' | 'PENDING'

/**
 * WebSocket 就绪状态映射
 * 将 WebSocket readyState 数值映射为可读的状态字符串
 */
const ReadyState: Record<number, State> = {
  0: 'CONNECTING',
  1: 'OPEN',
  2: 'CLOSING',
  3: 'CLOSED',
}

/**
 * 心跳配置类型
 * 仅 WebSocket 生效，EventSource 只接收不发送，配置后不生效
 * @example
 * const heartbeat: HeartbeatOptions = { interval: 25000, timeout: 8000, message: 'ping' }
 */
export type { HeartbeatOptions } from './_realtime'

/**
 * WebSocket 选项类型
 * @template T 处理器类型
 * @example
 * const options: UseWebsocketOptions = {
 *   protocols: 'chat',
 *   manual: false,
 *   autoRetry: true,
 *   parseMessage: true,
 *   handlerKey: 'type',
 *   maxRecordSize: 100,
 *   wake: true,
 *   heartbeat: { interval: 25000, timeout: 8000 },
 *   queue: { maxSize: 100, ttl: 30000 }
 * }
 */
export type UseWebsocketOptions<T extends HandlerType = HandlerType> = RealtimeOptions<T> & {
  /** WebSocket 协议，默认为 undefined */
  protocols?: string | string[]
  /**
   * 断线发送缓冲配置，默认为 false（断线时发送的数据直接丢弃）
   * - boolean: 是否在断线期间缓存待发送数据，重连成功后按序补发
   * - object: 详细配置
   */
  queue?: boolean | {
    /** 缓冲区上限，默认为 100，超出时丢弃最早的数据 */
    maxSize?: number
    /** 数据有效期（毫秒），超时后不再补发，默认为 0（不限制） */
    ttl?: number
  }
}

/**
 * WebSocket 组合式函数
 * 提供 WebSocket 连接管理、消息发送与接收、自动重试等功能
 *
 * @template T 处理器类型
 * @template D 消息数据类型
 * @param url WebSocket 连接地址，支持响应式引用
 * @param options WebSocket 配置选项
 * @returns WebSocket 实例及相关方法
 *
 * @example
 * // 基本用法
 * const { status, data, send, onMessage } = useWebSocket('wss://echo.websocket.org')
 *
 * onMessage((event) => {
 *   console.log('收到消息:', event.data)
 * })
 *
 * send({ type: 'ping', timestamp: Date.now() })
 *
 * @example
 * // 带类型定义的用法
 * interface MessageTypes {
 *   ping: { type: 'ping', timestamp: number }
 *   pong: { type: 'pong', timestamp: number }
 * }
 *
 * const { registerHandler } = useWebSocket<MessageTypes>('wss://echo.websocket.org', {
 *   parseMessage: true
 * })
 *
 * registerHandler('pong', (data) => {
 *   console.log('收到 pong 消息:', data.timestamp)
 * })
 */
export function useWebSocket<T extends HandlerType = HandlerType, D extends MessageRaw = MessageRaw>(url?: MaybeRefOrGetter<string | URL>, options?: UseWebsocketOptions<T>): UseWebSocketReturns<T, D> {
  const socket = shallowRef<WebSocket | null>(null)
  const { queue: queueOption, ...restOptions } = options ?? {}

  const queueConfig = typeof queueOption === 'object' ? queueOption : {}
  const queueEnabled = !!queueOption
  const maxQueueSize = queueConfig.maxSize ?? 100
  const queueTTL = queueConfig.ttl ?? 0
  const queue: { data: string, at: number }[] = []

  const core = createRealtimeConnection<T, D, WebSocket, State, true, { protocols?: string | string[] }>({
    url,
    options: restOptions,
    readyStateMap: ReadyState,
    initialStatus: 'PENDING',
    closedStatus: 'CLOSED',
    connRef: socket,
    create: (u, o) => new WebSocket(u, o.protocols),
    retryOn: 'close',
    hasCloseEvent: true,
    probe: (conn) => {
      const message = restOptions.heartbeat?.message
      conn.send(typeof message === 'function' ? message() : message ?? 'ping')
    },
  })

  function flushQueue() {
    const conn = socket.value
    if (!conn || conn.readyState !== WebSocket.OPEN) {
      return
    }
    const now = Date.now()
    while (queue.length) {
      const item = queue.shift()
      if (!item) {
        break
      }
      if (queueTTL > 0 && now - item.at > queueTTL) {
        continue
      }
      conn.send(item.data)
    }
  }

  core.onOpen(() => flushQueue())

  /**
   * 发送原始数据
   * 连接处于 OPEN 时直接发送；启用了 `queue` 时断线期间的数据会缓存，并在重连成功后按序补发
   * @param data 原始字符串数据
   * @example
   * sendRaw('Hello Server')
   */
  function sendRaw(data: string) {
    const conn = socket.value
    if (conn?.readyState === WebSocket.OPEN) {
      conn.send(data)
      return
    }
    if (queueEnabled) {
      pushLimited(queue, { data, at: Date.now() }, maxQueueSize)
    }
  }

  /**
   * 发送对象数据（自动转换为 JSON）
   * 将对象序列化为 JSON 字符串后发送
   * @param data 对象数据
   * @example
   * send({ type: 'ping', timestamp: Date.now() })
   */
  function send(data: object) {
    sendRaw(JSON.stringify(data))
  }

  return {
    socket,
    ...core,
    sendRaw,
    send,
  }
}

/**
 * useWebSocket 函数返回类型
 * 包含 WebSocket 实例、状态、方法和事件钩子
 * @template T 处理器类型
 * @template D 消息数据类型
 * @example
 * const ws: UseWebSocketReturns = useWebSocket('wss://example.com')
 */
export type UseWebSocketReturns<
  T extends HandlerType = HandlerType,
  D extends MessageRaw = MessageRaw,
> = KernelReturns<T, D, State, true, { protocols?: string | string[] }> & {
  /** WebSocket 实例 */
  socket: ShallowRef<WebSocket | null>
  /** 发送原始字符串数据 */
  sendRaw: (data: string) => void
  /** 发送对象数据（自动序列化为 JSON） */
  send: (data: object) => void
}
