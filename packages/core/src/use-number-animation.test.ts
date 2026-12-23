import { describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { useNumberAnimation } from './use-number-animation'

/**
 * `useRafFn` 依赖 `defaultWindow`（import 时求值），
 * 因此必须在模块导入前注入 window / document，`vi.hoisted` 早于 import 执行。
 * 这里只提供驱动动画所需的最小实现，帧回调不会被真正调度。
 */
vi.hoisted(() => {
  const fakeDocument = {
    createElement: () => ({ innerHTML: '', content: { firstChild: null, childNodes: [] } }),
    querySelector: () => null,
  }
  vi.stubGlobal('document', fakeDocument)
  vi.stubGlobal('window', {
    document: fakeDocument,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  })
})

function createScope() {
  const scope = effectScope()
  return {
    scope,
    run: <T>(fn: () => T): T => scope.run(fn)!,
  }
}

describe('useNumberAnimation', () => {
  it('value 返回数值，valueText 按 precision 补零', () => {
    const { scope, run } = createScope()
    const api = run(() => useNumberAnimation(100, { manual: true, precision: 1 }))

    expect(api.value.value).toBe(0)
    expect(api.valueText.value).toBe('0.0')

    api.run()
    api.stop()

    expect(api.value.value).toBe(100)
    expect(api.valueText.value).toBe('100.0')

    scope.stop()
  })

  it('precision 为 0 时不做小数补位', () => {
    const { scope, run } = createScope()
    const api = run(() => useNumberAnimation(7, { manual: true, precision: 0 }))

    api.run()
    api.stop()

    expect(api.value.value).toBe(7)
    expect(api.valueText.value).toBe('7')

    scope.stop()
  })

  it('manual 模式下目标值变化不会自动播放', async () => {
    const { scope, run } = createScope()
    const target = ref(10)
    const api = run(() => useNumberAnimation(target, { manual: true }))
    const endFn = vi.fn()
    api.onEnd(endFn)

    target.value = 20
    await nextTick()

    expect(api.targetValue.value).toBe(20)
    expect(api.isActive.value).toBe(false)
    expect(endFn).not.toHaveBeenCalled()

    scope.stop()
  })

  it('run(value) 可临时覆盖目标值', () => {
    const { scope, run } = createScope()
    const api = run(() => useNumberAnimation(10, { manual: true, precision: 0 }))

    api.run(42)
    api.stop()

    expect(api.targetValue.value).toBe(42)
    expect(api.value.value).toBe(42)

    scope.stop()
  })
})
