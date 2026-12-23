import { describe, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { useAutoRatio } from './use-auto-ratio'

/**
 * `useWindowSize` 依赖 `defaultWindow`（import 时求值），
 * 这里注入一个固定 1200×900 的假窗口，并统计 resize 监听数量。
 */
const fake = vi.hoisted(() => {
  const resizeHandlers = new Set<(event: unknown) => void>()
  const fakeDocument = {
    createElement: () => ({ innerHTML: '', content: { firstChild: null, childNodes: [] } }),
    querySelector: () => null,
  }
  const fakeWindow = {
    document: fakeDocument,
    innerWidth: 1200,
    innerHeight: 900,
    addEventListener: (type: string, fn: (event: unknown) => void) => {
      if (type === 'resize') {
        resizeHandlers.add(fn)
      }
    },
    removeEventListener: (type: string, fn: (event: unknown) => void) => {
      if (type === 'resize') {
        resizeHandlers.delete(fn)
      }
    },
    dispatchEvent: () => true,
  }
  vi.stubGlobal('document', fakeDocument)
  vi.stubGlobal('window', fakeWindow)
  return {
    get resizeListenerCount() {
      return resizeHandlers.size
    },
  }
})

function createRatio(...args: Parameters<typeof useAutoRatio>) {
  const scope = effectScope()
  const api = scope.run(() => useAutoRatio(...args))!
  return { api, dispose: () => scope.stop() }
}

describe('useAutoRatio', () => {
  it('默认参考窗口尺寸，按比例取最大可用宽高', () => {
    const { api, dispose } = createRatio(undefined, 16 / 9)

    // 1200 / (16/9) = 675 < 900，因此高度取 675
    expect(api.width.value).toBe(1200)
    expect(api.height.value).toBe(675)

    dispose()
  })

  it('高度受限时反向收缩宽度', () => {
    const { api, dispose } = createRatio(undefined, 2)

    // 1200 / 2 = 600 < 900，高度取 600
    expect(api.width.value).toBe(1200)
    expect(api.height.value).toBe(600)

    dispose()
  })

  it('传入 target 时不再创建窗口 resize 监听', () => {
    const before = fake.resizeListenerCount
    const scope = effectScope()
    const container = ref({ style: {} } as unknown as HTMLElement)

    const api = scope.run(() => useAutoRatio(container, 1, container))!

    expect(fake.resizeListenerCount).toBe(before)
    // 无 ResizeObserver 环境，元素尺寸保持 0，不产生负值
    expect(api.width.value).toBe(0)
    expect(api.height.value).toBe(0)

    scope.stop()
  })

  it('以窗口为参考时会注册一次 resize 监听，并在作用域结束时解绑', () => {
    const before = fake.resizeListenerCount

    const scope = effectScope()
    scope.run(() => useAutoRatio(undefined, 1))
    expect(fake.resizeListenerCount).toBe(before + 1)

    scope.stop()
    expect(fake.resizeListenerCount).toBe(before)
  })

  it('把计算结果写回元素样式', async () => {
    const scope = effectScope()
    const el = { style: {} } as unknown as HTMLElement

    scope.run(() => useAutoRatio(el, 16 / 9))

    expect(el.style.width).toBe('1200px')
    expect(el.style.height).toBe('675px')

    scope.stop()
  })
})
