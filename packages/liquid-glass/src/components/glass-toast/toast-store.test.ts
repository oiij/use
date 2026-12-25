import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createToaster } from './toast-store'

describe('createToaster', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('新的那条排在前面，并返回 id', () => {
    const store = createToaster({ duration: 0 })
    const a = store.push({ title: '第一' })
    const b = store.push({ title: '第二' })
    expect(store.items.map(item => item.id)).toEqual([b, a])
    expect(store.items[0]?.title).toBe('第二')
    expect(store.items[0]?.type).toBe('default')
  })

  it('同一个 id 再推是更新，不叠两条', () => {
    const store = createToaster({ duration: 0 })
    store.push({ id: 'save', title: '保存中' })
    store.push({ id: 'save', title: '已保存', type: 'success' })
    expect(store.items).toHaveLength(1)
    expect(store.items[0]?.title).toBe('已保存')
    expect(store.items[0]?.type).toBe('success')
  })

  it('超过上限时最旧的那条开始离开，不是被瞬删', () => {
    const store = createToaster({ duration: 0, max: 2 })
    store.push({ title: '一' })
    store.push({ title: '二' })
    store.push({ title: '三' })
    // 三条都还在：最旧的是「离开中」，toaster 得把它画完离场动画再交给 remove 收走。
    expect(store.items.map(item => item.title)).toEqual(['三', '二', '一'])
    expect(store.items.map(item => item.leaving)).toEqual([false, false, true])
    const oldest = store.items[2]
    if (oldest)
      store.remove(oldest.id)
    expect(store.items.map(item => item.title)).toEqual(['三', '二'])
  })

  it('到时间自己开始离开，兜底之后彻底移除', () => {
    const store = createToaster({ duration: 1_000 })
    store.push({ title: '会走的' })
    expect(store.items[0]?.leaving).toBe(false)
    vi.advanceTimersByTime(1_000)
    expect(store.items[0]?.leaving).toBe(true)
    // 没人接手离场动画时，兜底的计时会清掉它。
    vi.advanceTimersByTime(1_000)
    expect(store.items).toHaveLength(0)
  })

  it('duration 为 0 就一直留着', () => {
    const store = createToaster({ duration: 0 })
    store.push({ title: '不走的' })
    vi.advanceTimersByTime(60_000)
    expect(store.items[0]?.leaving).toBe(false)
  })

  it('单条按 id 请走，不传就全清', () => {
    const store = createToaster({ duration: 0 })
    const a = store.push({ title: '甲' })
    store.push({ title: '乙' })
    store.dismiss(a)
    expect(store.items.find(item => item.id === a)?.leaving).toBe(true)
    store.dismiss()
    expect(store.items.every(item => item.leaving)).toBe(true)
  })

  it('update 可以改内容与类型，并重新起表', () => {
    const store = createToaster({ duration: 0 })
    const id = store.push({ title: '加载中', type: 'loading' })
    store.update(id, { title: '好了', type: 'success', duration: 2_000 })
    expect(store.items[0]?.title).toBe('好了')
    expect(store.items[0]?.type).toBe('success')
    vi.advanceTimersByTime(2_000)
    expect(store.items[0]?.leaving).toBe(true)
  })

  it('悬停时停表，离开后重新给一段', () => {
    const store = createToaster({ duration: 1_000 })
    const id = store.push({ title: '悬停中' })
    store.hold(id, true)
    vi.advanceTimersByTime(5_000)
    expect(store.items[0]?.leaving).toBe(false)
    store.hold(id, false)
    vi.advanceTimersByTime(1_000)
    expect(store.items[0]?.leaving).toBe(true)
  })

  it('subscribe 在来新条目时被叫到，dispose 之后清干净', () => {
    const store = createToaster({ duration: 0 })
    const seen = vi.fn()
    const stop = store.subscribe(seen)
    store.push({ title: '一' })
    expect(seen).toHaveBeenCalledTimes(1)
    stop()
    store.push({ title: '二' })
    expect(seen).toHaveBeenCalledTimes(1)
    store.dispose()
    expect(store.items).toHaveLength(0)
  })
})
