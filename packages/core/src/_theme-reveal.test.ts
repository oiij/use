import { afterEach, describe, expect, it, vi } from 'vitest'
import { revealRunning, runThemeReveal } from './_theme-reveal'

type FakeStyle = {
  id: string
  textContent: string
  remove: () => void
}

type FakeTransition = {
  ready: Promise<void>
  finished: Promise<void>
  skipTransition: () => void
}

function createFakeDocument(createTransition: () => FakeTransition) {
  const registry = new Map<string, FakeStyle>()

  return {
    documentElement: {
      classList: { add: vi.fn(), remove: vi.fn() },
    },
    head: {
      appendChild: vi.fn((node: FakeStyle) => {
        if (node.id) {
          registry.set(node.id, node)
        }
      }),
    },
    createElement: vi.fn(() => {
      const style: FakeStyle = {
        id: '',
        textContent: '',
        remove: () => {
          if (style.id) {
            registry.delete(style.id)
          }
        },
      }
      return style
    }),
    getElementById: vi.fn((id: string) => registry.get(id) ?? null),
    startViewTransition: vi.fn((callback: () => Promise<void>) => {
      void callback()
      return createTransition()
    }),
  }
}

function createDeferred() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

const fakeWindow = {
  innerWidth: 1024,
  innerHeight: 768,
  matchMedia: () => ({ matches: false }),
}

describe('runThemeReveal 并发与兜底', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    revealRunning.value = false
  })

  it('过渡进行中的第二次调用不会被吞掉，而是立即同步应用状态', async () => {
    const deferred = createDeferred()
    const skip = vi.fn()
    vi.stubGlobal('document', createFakeDocument(() => ({
      ready: Promise.resolve(),
      finished: deferred.promise,
      skipTransition: skip,
    })))
    vi.stubGlobal('window', fakeWindow)

    const firstApply = vi.fn()
    const first = runThemeReveal(firstApply, { x: 100, y: 100 })
    expect(revealRunning.value).toBe(true)

    // 第一次过渡还没结束时用户再次切换
    const secondApply = vi.fn()
    await runThemeReveal(secondApply, { x: 200, y: 200 })

    expect(secondApply).toHaveBeenCalledTimes(1)
    expect(firstApply).toHaveBeenCalledTimes(1)

    deferred.resolve()
    await first
    expect(revealRunning.value).toBe(false)
  })

  it('过渡 Promise 不落地时超时释放共享标志并跳过动画', async () => {
    vi.useFakeTimers()
    const skip = vi.fn()
    const never = new Promise<void>(() => {})
    vi.stubGlobal('document', createFakeDocument(() => ({
      ready: Promise.resolve(),
      finished: never,
      skipTransition: skip,
    })))
    vi.stubGlobal('window', fakeWindow)

    const apply = vi.fn()
    const running = runThemeReveal(apply, { x: 10, y: 10 }, { duration: 200 })

    await vi.advanceTimersByTimeAsync(0)
    expect(revealRunning.value).toBe(true)

    await vi.advanceTimersByTimeAsync(1_200)
    await running

    expect(skip).toHaveBeenCalledTimes(1)
    expect(revealRunning.value).toBe(false)
    expect(apply).toHaveBeenCalledTimes(1)
  })

  it('不支持 View Transitions 时直接应用状态', async () => {
    vi.stubGlobal('document', {})
    vi.stubGlobal('window', fakeWindow)

    const apply = vi.fn()
    await runThemeReveal(apply, { x: 1, y: 1 })

    expect(apply).toHaveBeenCalledTimes(1)
    expect(revealRunning.value).toBe(false)
  })
})
