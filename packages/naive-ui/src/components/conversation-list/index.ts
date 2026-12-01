import type { BubblePlacement } from '../bubble'

export { default as NConversationList } from './ConversationList.vue'

/**
 * 对话角色类型
 * - 'system': 系统提示词，居中展示，不渲染气泡
 * - 'user': 用户消息，气泡居右
 * - 'assistant': 模型回复，气泡居左
 */
export type ConversationRole = 'system' | 'user' | 'assistant'

/**
 * 消息状态类型
 * 仅 'streaming' 会影响展示，其余状态供业务透传使用
 * - 'pending': 等待发送
 * - 'streaming': 流式输出中
 * - 'done': 已完成
 * - 'error': 请求失败
 */
export type ConversationStatus = 'pending' | 'streaming' | 'done' | 'error'

/**
 * 对话消息
 * 描述单条消息的角色、内容与展示信息，结构与 `@oiij/use` 的 `ChatMessage` 兼容
 * @example
 * const message: ConversationMessage = {
 *   id: 'msg-1',
 *   role: 'user',
 *   content: '你好',
 *   status: 'done'
 * }
 */
export type ConversationMessage = {
  /** 消息唯一标识，默认为 undefined（使用下标作为 key） */
  id?: string | number
  /** 消息角色，默认为 'assistant' */
  role?: ConversationRole
  /** 消息文本内容，默认为 '' */
  content?: string
  /** 消息状态，默认为 undefined（'streaming' 时自动显示打字光标） */
  status?: ConversationStatus
  /** 气泡位置，默认为按角色推断：user 为 'end'，其余为 'start' */
  placement?: BubblePlacement
  /** 名称，覆盖列表级的用户/助手名称，默认为 undefined */
  name?: string
  /** 头像图片地址，覆盖列表级的用户/助手头像，默认为 undefined */
  avatar?: string
  /** 时间文本，默认为 '' */
  datetime?: string
  /** 是否显示加载动画，默认为 false */
  loading?: boolean
  /** 是否在正文末尾显示打字光标，默认为由 status 推断 */
  typing?: boolean
}

/**
 * 对话列表属性
 * 用于配置消息数据、双方名称头像、气泡宽度、空状态与自动滚动
 * @example
 * const props: ConversationListProps = {
 *   messages: [{ role: 'user', content: '你好' }],
 *   userName: '我',
 *   assistantName: 'Vue 助手'
 * }
 */
export type ConversationListProps = {
  /** 消息列表，默认为 [] */
  messages?: ConversationMessage[]
  /** 用户名称，默认为 '' */
  userName?: string
  /** 用户头像图片地址，默认为 undefined */
  userAvatar?: string
  /** 助手名称，默认为 '' */
  assistantName?: string
  /** 助手头像图片地址，默认为 undefined */
  assistantAvatar?: string
  /** 气泡最大宽度，数字按 px 处理，默认为 '80%' */
  maxWidth?: string | number
  /** 空状态文本，默认为 '' */
  emptyText?: string
  /** 消息变化时是否自动滚动到底部，默认为 true */
  autoScroll?: boolean
}
