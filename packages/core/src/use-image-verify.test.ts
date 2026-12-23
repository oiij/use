import { describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { useImageVerify } from './use-image-verify'

/**
 * `useDevicePixelRatio` 依赖 import 时求值的 `defaultWindow`，
 * 因此在导入前注入一个 dpr 为 2 的假窗口。
 */
vi.hoisted(() => {
  const fakeDocument = {
    visibilityState: 'visible',
    querySelector: () => null,
    createElement: () => ({ style: {} }),
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  }
  const fakeWindow = {
    devicePixelRatio: 2,
    document: fakeDocument,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  }
  vi.stubGlobal('document', fakeDocument)
  vi.stubGlobal('window', fakeWindow)
})

function createFakeContext() {
  const store: Record<string | symbol, unknown> = {}
  return new Proxy(store, {
    get(target, key) {
      if (key === 'measureText')
        return () => ({ width: 10 })
      if (key === 'createLinearGradient')
        return () => ({ addColorStop: () => {} })
      if (!(key in target))
        target[key] = vi.fn()
      return target[key]
    },
    set(target, key, value) {
      target[key] = value
      return true
    },
  })
}

function createFakeCanvas() {
  const ctx = createFakeContext()
  const listeners = new Map<string, Set<() => void>>()
  const canvas = {
    width: 0,
    height: 0,
    style: {} as Record<string, string>,
    getContext: () => ctx,
    addEventListener: (type: string, fn: () => void) => {
      const set = listeners.get(type) ?? new Set()
      set.add(fn)
      listeners.set(type, set)
    },
    removeEventListener: (type: string, fn: () => void) => {
      listeners.get(type)?.delete(fn)
    },
  }
  return {
    canvas,
    ctx,
    emit(type: string) {
      for (const fn of listeners.get(type) ?? []) {
        fn()
      }
    },
  }
}

function createVerify(options?: Parameters<typeof useImageVerify>[1]) {
  const scope = effectScope()
  const canvasRef = ref<HTMLCanvasElement | null>(null)
  const api = scope.run(() => useImageVerify(canvasRef, options))!
  const fake = createFakeCanvas()
  canvasRef.value = fake.canvas as unknown as HTMLCanvasElement
  return { api, fake, canvasRef, dispose: () => scope.stop() }
}

describe('useImageVerify', () => {
  it('挂载后同步画布尺寸并按 dpr 缩放上下文', async () => {
    const { api, fake, dispose } = createVerify(() => ({ type: 'character', width: 120, height: 40 }))
    await nextTick()

    expect(fake.canvas.width).toBe(240)
    expect(fake.canvas.height).toBe(80)
    expect(fake.canvas.style.width).toBe('120px')
    expect(fake.canvas.style.height).toBe('40px')
    expect(fake.ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0)
    expect(api.code.value).not.toBe('')

    dispose()
  })

  it('passed 跟随输入与验证码是否匹配', async () => {
    const { api, dispose } = createVerify(() => ({ type: 'character' }))
    await nextTick()

    expect(api.passed.value).toBe(false)

    api.value.value = api.code.value
    expect(api.passed.value).toBe(true)

    api.value.value = '____'
    expect(api.passed.value).toBe(false)

    dispose()
  })

  it('validate 通过时 resolve，失败时 reject', async () => {
    const { api, dispose } = createVerify(() => ({ type: 'character' }))
    await nextTick()

    await expect(api.validate()).rejects.toThrow('Failed to verify.')

    api.value.value = api.code.value
    await expect(api.validate()).resolves.toBe(true)

    dispose()
  })

  it('reset 只清空输入，refresh 重新生成并清空输入', async () => {
    const { api, dispose } = createVerify(() => ({ type: 'character' }))
    await nextTick()

    const first = api.code.value
    api.value.value = first

    api.reset()
    expect(api.value.value).toBe('')

    const next = api.refresh()
    expect(next).toBe(api.code.value)
    expect(api.value.value).toBe('')

    dispose()
  })

  it('refreshOnClick 为 false 时点击画布不刷新', async () => {
    const { api, fake, dispose } = createVerify(() => ({ type: 'character', refreshOnClick: false }))
    await nextTick()

    const before = api.code.value
    fake.emit('click')

    expect(api.code.value).toBe(before)

    dispose()
  })

  it('refreshOnClick 为 true 时点击画布会刷新验证码', async () => {
    const { api, fake, dispose } = createVerify(() => ({ type: 'character', refreshOnClick: true }))
    await nextTick()

    api.value.value = api.code.value
    fake.emit('click')

    expect(api.value.value).toBe('')
    expect(api.code.value).not.toBe('')

    dispose()
  })
})
