export * from './types'
export * from './upload'
export * from './use-chat'

/**
 * `useChat` 的语义别名
 * 本包的同名函数与 `@oiij/use` 的 LLM 会话 `useChat` 重名，同时引入时可显式使用该别名避免冲突
 * @example
 * import { useChatRoom } from '@oiij/chat'
 * const chat = useChatRoom('ws://localhost:4100/ws', { userId: 'u1' })
 */
export { useChat as useChatRoom } from './use-chat'
