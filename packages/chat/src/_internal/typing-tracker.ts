/**
 * 「正在输入」跟踪器配置
 */
export type TypingTrackerOptions = {
  /** 当前用户标识，自身触发的输入状态会被忽略 */
  userId: string
  /** 他人输入状态的最长保留时间（毫秒） */
  timeout: number
  /** 输入状态变化回调，`active` 为 true 表示开始/续期，false 表示超时清除 */
  onChange: (channelId: string, typingUserId: string, active: boolean) => void
}

/**
 * 「正在输入」跟踪器
 *
 * 按「通道 + 用户」维度维护超时定时器，同一用户重复输入时只续期不重复通知，
 * 定时器全部由本模块持有，便于在作用域销毁时一次性清理。
 * @example
 * const tracker = createTypingTracker({
 *   userId: 'user-1',
 *   timeout: 4000,
 *   onChange: (channelId, id, active) => console.log(channelId, id, active),
 * })
 * tracker.mark('lobby', 'user-2')
 */
export type TypingTracker = {
  /** 标记某用户在该通道正在输入，重复调用只会续期 */
  mark: (channelId: string, typingUserId: string) => void
  /** 立即清除某用户在该通道的输入状态 */
  clear: (channelId: string, typingUserId: string) => void
  /** 清除某通道全部输入状态 */
  clearChannel: (channelId: string) => void
  /** 清除全部定时器，作用域销毁时调用 */
  dispose: () => void
}

export function createTypingTracker(options: TypingTrackerOptions): TypingTracker {
  const { userId, timeout, onChange } = options
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  function keyOf(channelId: string, typingUserId: string): string {
    return `${channelId}:${typingUserId}`
  }

  function clear(channelId: string, typingUserId: string): void {
    const key = keyOf(channelId, typingUserId)
    const timer = timers.get(key)
    if (!timer) {
      return
    }
    clearTimeout(timer)
    timers.delete(key)
    onChange(channelId, typingUserId, false)
  }

  function mark(channelId: string, typingUserId: string): void {
    if (typingUserId === userId) {
      return
    }
    const key = keyOf(channelId, typingUserId)
    const existing = timers.get(key)
    if (existing) {
      clearTimeout(existing)
    }
    else {
      onChange(channelId, typingUserId, true)
    }
    timers.set(key, setTimeout(clear, timeout, channelId, typingUserId))
  }

  function clearChannel(channelId: string): void {
    const prefix = `${channelId}:`
    for (const [key, timer] of timers) {
      if (!key.startsWith(prefix)) {
        continue
      }
      clearTimeout(timer)
      timers.delete(key)
      onChange(channelId, key.slice(prefix.length), false)
    }
  }

  function dispose(): void {
    for (const timer of timers.values()) {
      clearTimeout(timer)
    }
    timers.clear()
  }

  return { mark, clear, clearChannel, dispose }
}
