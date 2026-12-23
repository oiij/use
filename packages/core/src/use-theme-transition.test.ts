import { describe, expect, it, vi } from 'vitest'
import { isReadonly } from 'vue'
import { useTheme } from './use-theme'
import { useThemeTransition } from './use-theme-transition'

/**
 * `useTheme` 的页面级共享依赖 `isClient`（import 时求值），
 * 因此需要在导入前注入 window / document。
 * 假 document 不提供 `startViewTransition`，`runThemeReveal` 会退化为直接应用状态，
 * 正好用来验证「动画层可降级」这一契约。
 */
vi.hoisted(() => {
  class FakeStorage {
    private store = new Map<string, string>()
    get length() {
      return this.store.size
    }

    clear() {
      this.store.clear()
    }

    getItem(key: string) {
      return this.store.get(key) ?? null
    }

    key(index: number) {
      return [...this.store.keys()][index] ?? null
    }

    removeItem(key: string) {
      this.store.delete(key)
    }

    setItem(key: string, value: string) {
      this.store.set(key, value)
    }
  }

  const fakeDocument = {
    createElement: () => ({ innerHTML: '', content: { firstChild: null, childNodes: [] }, style: {} }),
    querySelector: () => null,
    getElementById: () => null,
    head: { appendChild: () => {}, removeChild: () => {} },
    documentElement: { classList: { add: () => {}, remove: () => {} } },
  }
  const storage = new FakeStorage()
  const fakeWindow = {
    localStorage: storage,
    document: fakeDocument,
    innerWidth: 1024,
    innerHeight: 768,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    getComputedStyle: () => ({ opacity: '1' }),
    matchMedia: () => ({
      matches: false,
      media: '',
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    }),
  }

  vi.stubGlobal('window', fakeWindow)
  vi.stubGlobal('document', fakeDocument)
  vi.stubGlobal('Storage', FakeStorage)
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('StorageEvent', class StorageEvent {})
  if (typeof globalThis.CustomEvent === 'undefined') {
    vi.stubGlobal('CustomEvent', class CustomEvent {})
  }
})

describe('useThemeTransition', () => {
  it('不支持 View Transitions 时仍完成切换，且过渡标志归位', async () => {
    const theme = useTheme()
    theme.setLight()
    const { toggle, isTransitioning } = useThemeTransition(theme)

    await toggle()

    expect(theme.colorMode.value).toBe('dark')
    expect(theme.isDark.value).toBe(true)
    expect(isTransitioning.value).toBe(false)
  })

  it('目标与当前一致时只同步颜色模式', async () => {
    const theme = useTheme()
    theme.setDark()
    const { setMode } = useThemeTransition(theme)

    await setMode('dark')

    expect(theme.colorMode.value).toBe('dark')
    expect(theme.isDark.value).toBe(true)
  })

  it('setMode 支持 auto，并按系统偏好即时生效', async () => {
    const theme = useTheme()
    theme.setDark()
    const { setMode } = useThemeTransition(theme)

    await setMode('auto')

    expect(theme.colorMode.value).toBe('auto')
    expect(theme.isDark.value).toBe(theme.preferredDark.value)
  })

  it('默认使用共享主题实例，isTransitioning 只读', async () => {
    const shared = useTheme()
    const { toggle, isTransitioning } = useThemeTransition(undefined)
    const before = shared.isDark.value

    expect(isReadonly(isTransitioning)).toBe(true)

    await toggle()

    expect(shared.isDark.value).toBe(!before)
  })
})
