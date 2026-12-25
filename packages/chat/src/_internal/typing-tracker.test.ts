import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTypingTracker } from './typing-tracker'

afterEach(() => {
  vi.useRealTimers()
})

describe('createTypingTracker', () => {
  it('首次标记通知 active，重复标记只续期不重复通知', () => {
    vi.useFakeTimers()
    const calls: string[] = []
    const tracker = createTypingTracker({
      userId: 'me',
      timeout: 4000,
      onChange: (channelId, userId, active) => calls.push(`${channelId}:${userId}:${active}`),
    })
    tracker.mark('lobby', 'peer-1')
    tracker.mark('lobby', 'peer-1')
    expect(calls).toEqual(['lobby:peer-1:true'])
  })

  it('超时后自动回落为 false', () => {
    vi.useFakeTimers()
    const calls: boolean[] = []
    const tracker = createTypingTracker({
      userId: 'me',
      timeout: 4000,
      onChange: (_channelId, _userId, active) => calls.push(active),
    })
    tracker.mark('lobby', 'peer-1')
    vi.advanceTimersByTime(3999)
    expect(calls).toEqual([true])
    vi.advanceTimersByTime(1)
    expect(calls).toEqual([true, false])
  })

  it('忽略自身输入状态', () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const tracker = createTypingTracker({ userId: 'me', timeout: 4000, onChange })
    tracker.mark('lobby', 'me')
    vi.advanceTimersByTime(10_000)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('clearChannel 只清理指定通道并逐个通知', () => {
    vi.useFakeTimers()
    const calls: string[] = []
    const tracker = createTypingTracker({
      userId: 'me',
      timeout: 4000,
      onChange: (channelId, userId, active) => calls.push(`${channelId}:${userId}:${active}`),
    })
    tracker.mark('lobby', 'peer-1')
    tracker.mark('lobby', 'peer-2')
    tracker.mark('other', 'peer-3')
    calls.length = 0
    tracker.clearChannel('lobby')
    expect(calls.sort()).toEqual(['lobby:peer-1:false', 'lobby:peer-2:false'])
    // other 通道不受影响
    vi.advanceTimersByTime(4000)
    expect(calls).toEqual(['lobby:peer-1:false', 'lobby:peer-2:false', 'other:peer-3:false'])
  })

  it('dispose 后不再触发任何通知', () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const tracker = createTypingTracker({ userId: 'me', timeout: 4000, onChange })
    tracker.mark('lobby', 'peer-1')
    onChange.mockClear()
    tracker.dispose()
    vi.advanceTimersByTime(10_000)
    expect(onChange).not.toHaveBeenCalled()
  })
})
