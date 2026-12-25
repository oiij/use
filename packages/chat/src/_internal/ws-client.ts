import type { ClientWireMessage, ServerWireMessage } from '../types'
import { useWebSocket } from '@oiij/use'

const DEFAULT_HEARTBEAT = 25_000
const RECONNECT_BASE = 1_000
const RECONNECT_MAX = 30_000
const HEARTBEAT_FRAME = JSON.stringify({ type: 'ping' })

export type WsClientHandlers = {
  onMessage: (message: ServerWireMessage) => void
  onConnected?: () => void
  onDisconnected?: () => void
  onError?: (error: Event) => void
}

/**
 * 离线队列持久化适配器
 * 用于在页面刷新或应用重启后恢复尚未送达的发送消息
 * @example
 * const persistence: WsQueuePersistence = {
 *   load: () => JSON.parse(localStorage.getItem('chat-queue') ?? 'null'),
 *   save: queue => localStorage.setItem('chat-queue', JSON.stringify(queue)),
 * }
 */
export type WsQueuePersistence = {
  /** 读取上次持久化的待发送消息，无数据时返回 null，无默认值（必填） */
  load: () => ClientWireMessage[] | null
  /** 写入当前待发送消息队列，无默认值（必填） */
  save: (queue: ClientWireMessage[]) => void
}

/**
 * 创建基于 localStorage 的离线队列持久化适配器
 * 仅在存在 localStorage 的环境生效，持久化内容只包含 `send` 类型消息
 * @param key localStorage 键名
 * @returns 可直接传给 createWsClient 的持久化适配器
 * @example
 * ```ts
 * const persistence = createLocalQueuePersistence('__CHAT_QUEUE__')
 * ```
 */
export function createLocalQueuePersistence(key: string): WsQueuePersistence {
  function getStorage(): Storage | null {
    if (typeof localStorage === 'undefined') {
      return null
    }
    return localStorage
  }

  return {
    load() {
      const storage = getStorage()
      if (!storage) {
        return null
      }
      try {
        const raw = storage.getItem(key)
        if (!raw) {
          return null
        }
        const parsed: unknown = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed as ClientWireMessage[] : null
      }
      catch {
        return null
      }
    },
    save(queue) {
      const storage = getStorage()
      if (!storage) {
        return
      }
      try {
        const pending = queue.filter(wire => wire.type === 'send')
        if (pending.length === 0) {
          storage.removeItem(key)
        }
        else {
          storage.setItem(key, JSON.stringify(pending))
        }
      }
      catch {
        // 存储不可用时忽略
      }
    },
  }
}

export type WsClientOptions = WsClientHandlers & {
  /** WebSocket 服务地址，无默认值（必填） */
  url: string
  /** 断开后是否自动重连，默认为 true */
  reconnect?: boolean
  /** 心跳间隔（毫秒），默认为 25000 */
  heartbeatInterval?: number
  /** 离线队列持久化适配器，默认为 undefined（仅保存在内存） */
  queuePersistence?: WsQueuePersistence
}

/**
 * 内部 WebSocket 客户端
 * 基于 `@oiij/use` 的 `useWebSocket` 内核，复用其心跳存活判定、唤醒恢复（休眠/冻结/断网）与
 * 指数退避重连能力，并在其上维护离线消息队列与持久化
 */
export type WsClient = {
  /** 当前是否处于已连接状态 */
  readonly isConnected: boolean
  /** 建立连接，会先销毁旧连接 */
  connect: () => void
  /** 主动断开连接，停止心跳、唤醒恢复与自动重连 */
  disconnect: () => void
  /** 发送一条协议消息；未连接时进入离线队列，连接恢复后自动补发 */
  send: (wire: ClientWireMessage) => void
}

/**
 * 创建内部 WebSocket 客户端
 * 复用 `useWebSocket` 内核处理重连（指数退避）、心跳存活判定与休眠恢复，本函数只负责
 * 协议消息的序列化、离线队列与持久化
 * @param options 客户端配置
 * @returns WebSocket 客户端实例
 * @example
 * ```ts
 * const client = createWsClient({
 *   url: 'ws://localhost:3000/ws?userId=user-1',
 *   onMessage: message => console.log(message),
 * })
 * client.connect()
 * client.send({ type: 'subscribe', channelId: 'lobby' })
 * ```
 */
export function createWsClient(options: WsClientOptions): WsClient {
  const { onMessage, onConnected, onDisconnected, onError } = options
  const persistence = options.queuePersistence
  const queue: ClientWireMessage[] = persistence?.load()?.filter(wire => wire?.type === 'send') ?? []

  const heartbeatInterval = options.heartbeatInterval ?? DEFAULT_HEARTBEAT

  const {
    socket,
    connect,
    close,
    sendRaw,
    onOpen,
    onMessage: onSocketMessage,
    onClose,
    onError: onSocketError,
  } = useWebSocket(options.url, {
    manual: true,
    autoRetry: (options.reconnect ?? true)
      ? { retries: Infinity, delay: RECONNECT_BASE, maxDelay: RECONNECT_MAX }
      : undefined,
    // 传入 0 或负数表示关闭心跳，避免被当成「0 毫秒间隔」而变成忙循环
    heartbeat: heartbeatInterval > 0
      ? { interval: heartbeatInterval, message: HEARTBEAT_FRAME }
      : undefined,
  })

  function persistQueue() {
    persistence?.save(queue)
  }

  function flushQueue() {
    while (queue.length > 0 && socket.value?.readyState === WebSocket.OPEN) {
      const wire = queue.shift()
      if (wire) {
        sendRaw(JSON.stringify(wire))
      }
    }
    persistQueue()
  }

  onOpen(() => {
    flushQueue()
    onConnected?.()
  })

  onSocketMessage((event) => {
    try {
      onMessage(JSON.parse(String(event.data)) as ServerWireMessage)
    }
    catch {
      // 忽略格式错误的消息
    }
  })

  onClose(() => {
    onDisconnected?.()
  })

  onSocketError((event) => {
    onError?.(event)
  })

  return {
    get isConnected() {
      return socket.value?.readyState === WebSocket.OPEN
    },
    connect,
    disconnect() {
      close()
    },
    send(wire) {
      if (socket.value?.readyState === WebSocket.OPEN) {
        sendRaw(JSON.stringify(wire))
        return
      }
      queue.push(wire)
      persistQueue()
    },
  }
}
