import type { UseTypeWriterReturns } from './use-type-writer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { useTypeWriter } from './use-type-writer'

function createApi(...args: Parameters<typeof useTypeWriter>) {
  const scope = effectScope()
  const api = scope.run(() => useTypeWriter(...args)) as UseTypeWriterReturns
  return { api, dispose: () => scope.stop() }
}

describe('useTypeWriter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('按 interval 逐字推进并在末尾结束', async () => {
    const { api, dispose } = createApi('abc', { interval: 10 })
    await nextTick()

    expect(api.typedValue.value).toBe('')
    expect(api.isTyping.value).toBe(true)

    vi.advanceTimersByTime(10)
    await nextTick()
    expect(api.typedValue.value).toBe('a')

    vi.advanceTimersByTime(20)
    await nextTick()
    expect(api.typedValue.value).toBe('abc')
    expect(api.progress.value).toBe(100)
    expect(api.ended.value).toBe(true)
    expect(api.isTyping.value).toBe(false)

    dispose()
  })

  it('pause 停止推进，resume 从原处继续', async () => {
    const { api, dispose } = createApi('abcd', { interval: 10 })
    await nextTick()

    vi.advanceTimersByTime(10)
    await nextTick()
    api.pause()
    expect(api.paused.value).toBe(true)

    vi.advanceTimersByTime(100)
    await nextTick()
    expect(api.typedValue.value).toBe('a')

    api.resume()
    expect(api.paused.value).toBe(false)
    vi.advanceTimersByTime(30)
    await nextTick()
    expect(api.typedValue.value).toBe('abcd')

    dispose()
  })

  it('manual 模式不自动开始，stop 直接显示全文', async () => {
    const { api, dispose } = createApi('hello', { manual: true })
    await nextTick()

    expect(api.typedValue.value).toBe('')
    expect(api.isTyping.value).toBe(false)

    api.stop()
    expect(api.typedValue.value).toBe('hello')
    expect(api.ended.value).toBe(true)

    dispose()
  })

  it('源文本变化后重新从头打字', async () => {
    const text = ref('ab')
    const { api, dispose } = createApi(text, { interval: 10 })
    await nextTick()

    vi.advanceTimersByTime(20)
    await nextTick()
    expect(api.typedValue.value).toBe('ab')

    text.value = 'xyz'
    await nextTick()
    expect(api.typedValue.value).toBe('')
    expect(api.isTyping.value).toBe(true)

    dispose()
  })

  it('不回传源文本镜像，状态只读', async () => {
    const { api, dispose } = createApi('ab')

    expect('value' in api).toBe(false)
    for (const key of ['typeIndex', 'paused', 'ended', 'isTyping']) {
      expect(key in api).toBe(true)
    }

    dispose()
  })
})
