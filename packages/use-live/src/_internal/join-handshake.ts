import type { LiveHandshakeMessage } from '../types'

/** 数据通道最大的握手消息长度，超出直接丢弃 */
const MAX_HANDSHAKE_BYTES = 512

/**
 * 序列化一条握手消息
 * @param message 握手消息
 * @returns JSON 字符串
 * @example
 * encodeHandshake({ t: 'join' })
 */
export function encodeHandshake(message: LiveHandshakeMessage): string {
  return JSON.stringify(message)
}

/**
 * 解析来自数据通道的握手消息
 * 非字符串、非法 JSON、未知类型一律返回 undefined，由调用方忽略
 * @param data 数据通道收到的原始数据
 * @returns 合法握手消息
 * @example
 * const message = decodeHandshake(event.data)
 */
export function decodeHandshake(data: unknown): LiveHandshakeMessage | undefined {
  if (typeof data !== 'string' || data.length > MAX_HANDSHAKE_BYTES) {
    return undefined
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(data)
  }
  catch {
    return undefined
  }
  const type = (parsed as { t?: unknown })?.t
  switch (type) {
    case 'join':
    case 'ping':
    case 'pong':
      return { t: type }
    case 'ready': {
      const message = parsed as { room?: unknown, source?: unknown }
      if (typeof message.room !== 'string' || (message.source !== 'screen' && message.source !== 'camera')) {
        return undefined
      }
      return { t: 'ready', room: message.room, source: message.source }
    }
    case 'end': {
      const reason = (parsed as { reason?: unknown }).reason
      if (reason !== 'host-stop' && reason !== 'full' && reason !== 'kicked' && reason !== 'timeout') {
        return undefined
      }
      return { t: 'end', reason }
    }
    default:
      return undefined
  }
}

/**
 * 在数据通道上发送一条握手消息
 * 通道未 open 时返回 false，不抛错
 * @param channel 数据通道
 * @param message 握手消息
 * @returns 是否已写出
 * @example
 * sendHandshake(channel, { t: 'ready', room, source: 'screen' })
 */
export function sendHandshake(channel: RTCDataChannel | undefined, message: LiveHandshakeMessage): boolean {
  if (!channel || channel.readyState !== 'open') {
    return false
  }
  try {
    channel.send(encodeHandshake(message))
    return true
  }
  catch {
    return false
  }
}

/**
 * 等待数据通道 open
 * 观众加入时先建通道，通道 open 才能发 join，这里带超时避免永久悬挂
 * @param channel 数据通道
 * @param timeout 超时（毫秒），默认为 8000
 * @returns open 后 resolve，超时或通道提前关闭时 reject
 * @example
 * await whenChannelOpen(channel)
 * sendHandshake(channel, { t: 'join' })
 */
export function whenChannelOpen(channel: RTCDataChannel, timeout = 8_000): Promise<void> {
  if (channel.readyState === 'open') {
    return Promise.resolve()
  }
  return new Promise<void>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let onOpen: () => void
    let onClose: () => void

    const settle = (error?: Error) => {
      if (timer) {
        clearTimeout(timer)
      }
      channel.removeEventListener('open', onOpen)
      channel.removeEventListener('close', onClose)
      if (error) {
        reject(error)
      }
      else {
        resolve()
      }
    }

    onOpen = () => settle()
    onClose = () => settle(new Error('数据通道在建立前已关闭'))
    timer = setTimeout(() => settle(new Error(`等待数据通道就绪超时（${timeout}ms）`)), timeout)
    channel.addEventListener('open', onOpen)
    channel.addEventListener('close', onClose)
  })
}
