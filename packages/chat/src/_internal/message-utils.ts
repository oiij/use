import type { ChatAttachment, ChatMessage, ChatMessageType, ChatQuotedMessage, ChatSendInput } from '../types'

/**
 * 生成客户端消息标识
 * 优先使用 `crypto.randomUUID`，非安全上下文下退回时间戳 + 随机串
 * @returns 全局唯一程度足够的消息标识
 * @example
 * const id = createMessageId()
 */
export function createMessageId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * 按 MIME 类型推导消息类型
 * @param mimeType 文件 MIME 类型
 * @returns 图片/视频/音频/普通文件对应的消息类型
 * @example
 * resolveMediaType('image/png') // 'image'
 */
export function resolveMediaType(mimeType: string): ChatMessageType {
  if (mimeType.startsWith('image/')) {
    return 'image'
  }
  if (mimeType.startsWith('video/')) {
    return 'video'
  }
  if (mimeType.startsWith('audio/')) {
    return 'audio'
  }
  return 'file'
}

/**
 * 归一化发送输入
 * 把字符串简写与完整对象统一成固定结构，避免调用方各自判断
 * @param input 消息内容或带类型/元数据/附件/@提及/引用标识的发送输入
 * @returns 归一化后的发送字段
 * @example
 * normalizeInput('你好') // { content: '你好' }
 */
export function normalizeInput(input: ChatSendInput): {
  content: string
  type?: ChatMessageType
  metadata?: Record<string, unknown>
  attachments?: ChatAttachment[]
  mentions?: string[]
  quoteId?: string
} {
  if (typeof input === 'string') {
    return { content: input }
  }
  return {
    content: input.content,
    type: input.type,
    metadata: input.metadata,
    attachments: input.attachments,
    mentions: input.mentions,
    quoteId: input.quoteId,
  }
}

/**
 * 构造引用回复快照
 * 只保留被引用消息在发送时刻的关键字段，原消息后续编辑或撤回不会影响该快照
 * @param message 被引用的消息
 * @returns 引用快照
 * @example
 * const quote = buildQuoteSnapshot(message)
 */
export function buildQuoteSnapshot(message: ChatMessage): ChatQuotedMessage {
  return {
    id: message.id,
    senderId: message.senderId,
    ...(message.sender?.name ? { senderName: message.sender.name } : {}),
    content: message.recalled ? '' : message.content,
    type: message.type,
    createdAt: message.createdAt,
    ...(message.recalled ? { recalled: true } : {}),
  }
}
