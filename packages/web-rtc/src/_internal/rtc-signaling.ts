import type { MaybeRefOrGetter } from 'vue'
import type { RtcSignaling, RtcSignalMessage } from '../types'
import { useWebSocket } from '@oiij/use'
import { computed, ref, toValue, watch } from 'vue'

const SIGNAL_TYPES = new Set<string>([
  'register',
  'offer',
  'answer',
  'answer-ok',
  'ice-candidate',
  'bye',
  'error',
  'pong',
])

const RECONNECT_BASE_DELAY = 1_000
const RECONNECT_MAX_DELAY = 30_000
const DEFAULT_HEARTBEAT_INTERVAL = 25_000
const DEFAULT_HEARTBEAT_TIMEOUT = 8_000
const HEARTBEAT_FRAME = JSON.stringify({ type: 'ping' })

export type WebSocketSignalingOptions = {
  /** WebSocket 子协议列表，默认为 undefined */
  protocols?: string[]
  /** 是否手动连接，默认为 false */
  manual?: boolean
  /** 断线后是否自动重连，默认为 true */
  reconnect?: boolean
  /** 心跳间隔（毫秒），默认为 25000，传 0 关闭心跳 */
  heartbeatInterval?: number
  /** 存活超时（毫秒），默认为 8000，期间收到任意信令即视为存活 */
  heartbeatTimeout?: number
  /** 读取当前本端标识，重连时通过 query 复用，避免标识变化 */
  key?: () => string | undefined
}

/** 把本端标识拼进地址的 query，地址中已存在 `key` 时不重复追加 */
function withKey(href: string, key: string | undefined): string {
  if (!key || /[?&]key=/.test(href)) {
    return href
  }
  return `${href}${href.includes('?') ? '&' : '?'}key=${encodeURIComponent(key)}`
}

/**
 * 创建基于 WebSocket 的信令通道
 *
 * 连接生命周期（指数退避重连、心跳存活判定、休眠/冻结/断网唤醒恢复）全部交由 `@oiij/use` 的
 * `useWebSocket` 内核处理，本函数只负责三件事：把服务端分配的本端标识带进重连地址、
 * 过滤非法信令、把信令分发给订阅者。
 * @param url 信令服务地址，支持响应式引用
 * @param options 信令配置
 * @returns 信令通道实例
 * @example
 * const signaling = createWebSocketSignaling('ws://localhost:4100/ws', { key: () => id.value })
 */
export function createWebSocketSignaling(
  url: MaybeRefOrGetter<string | URL>,
  options: WebSocketSignalingOptions = {},
): RtcSignaling {
  const listeners = new Set<(message: RtcSignalMessage) => void>()
  const manual = options.manual ?? false
  const heartbeatInterval = options.heartbeatInterval ?? DEFAULT_HEARTBEAT_INTERVAL
  const heartbeatEnabled = heartbeatInterval > 0

  // 连接键刻意做成普通变量 + 响应式 href：register 里更新它只影响「下一次建连」，
  // 不会像响应式 url 那样立刻触发重建（否则对端会因收到 bye 而断开刚建立的会话）
  const key = ref<string | undefined>(options.key?.())

  const href = computed(() => {
    const raw = toValue(url)
    return withKey(raw instanceof URL ? raw.toString() : raw, key.value)
  })

  const {
    connect,
    close,
    sendRaw,
    onMessage: onSocketMessage,
  } = useWebSocket(href, {
    protocols: options.protocols,
    // 连接时机由本模块控制：manual 模式下 url 变化只同步地址，不自动重建
    manual: true,
    autoRetry: (options.reconnect ?? true)
      ? { retries: Infinity, delay: RECONNECT_BASE_DELAY, maxDelay: RECONNECT_MAX_DELAY }
      : undefined,
    // 心跳间隔为 0 或负数视为关闭，避免退化成 0ms 忙循环
    heartbeat: heartbeatEnabled
      ? {
          interval: heartbeatInterval,
          timeout: options.heartbeatTimeout ?? DEFAULT_HEARTBEAT_TIMEOUT,
          message: HEARTBEAT_FRAME,
        }
      : undefined,
    // 唤醒恢复（共享 1s 挂起检测、可见性变化、online、pageshow）由内核统一处理
    wake: true,
  })

  onSocketMessage((event) => {
    let message: RtcSignalMessage
    try {
      message = JSON.parse(String(event.data)) as RtcSignalMessage
    }
    catch {
      return
    }
    const type = (message as { type?: string }).type
    if (!type || !SIGNAL_TYPES.has(type)) {
      return
    }
    // 记住服务端分配的本端标识，断线重连时通过 query 复用，避免对端引用失效
    if (type === 'register') {
      const assigned = (message as { payload?: { key?: string } }).payload?.key
      if (assigned) {
        key.value = assigned
      }
    }
    for (const listener of listeners) {
      listener(message)
    }
  })

  if (!manual) {
    connect()
    // 只有调用方传入的地址变化才重建连接；本端标识变化不触发重建
    watch(() => toValue(url), () => connect())
  }

  return {
    connect() {
      connect()
    },
    send(message) {
      sendRaw(JSON.stringify(message))
    },
    onMessage(handler) {
      listeners.add(handler)
      return () => listeners.delete(handler)
    },
    close() {
      close()
    },
  }
}
