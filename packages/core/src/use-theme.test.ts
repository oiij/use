import { describe, expect, it, vi } from 'vitest'
import { useTheme } from './use-theme'

/**
 * `useTheme` 的共享能力依赖 VueUse `createSharedComposable`，
 * 而后者在 `isClient === false` 时会退化为普通 composable，
 * 因此必须在模块导入前就注入 window / document（`vi.hoisted` 早于 import 执行）。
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
    // Vue runtime-dom 在模块求值时就会创建 template 容器用于编译/解析
    createElement: () => ({ innerHTML: '', content: { firstChild: null, childNodes: [] } }),
    querySelector: () => null,
    head: { appendChild: () => {}, removeChild: () => {} },
    body: { appendChild: () => {}, removeChild: () => {} },
  }

  const storage = new FakeStorage()
  const fakeWindow = {
    localStorage: storage,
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
    document: fakeDocument,
  }

  vi.stubGlobal('window', fakeWindow)
  vi.stubGlobal('document', fakeDocument)
  vi.stubGlobal('Storage', FakeStorage)
  vi.stubGlobal('localStorage', storage)
  // useStorage 写入后会用 StorageEvent / CustomEvent 做同页广播，node 环境需补齐构造器
  vi.stubGlobal('StorageEvent', class StorageEvent {
    key: string | null
    newValue: string | null
    constructor(_type: string, init?: { key?: string | null, newValue?: string | null }) {
      this.key = init?.key ?? null
      this.newValue = init?.newValue ?? null
    }
  })
  if (typeof globalThis.CustomEvent === 'undefined') {
    vi.stubGlobal('CustomEvent', class CustomEvent {
      detail: unknown
      constructor(_type: string, init?: { detail?: unknown }) {
        this.detail = init?.detail
      }
    })
  }
})

describe('useTheme', () => {
  it('多次调用共享同一实例', () => {
    const first = useTheme()
    const second = useTheme({ storageKey: 'another-key' })

    expect(second).toBe(first)
    expect(second.isDark).toBe(first.isDark)
    expect(second.colorMode).toBe(first.colorMode)
  })

  it('setDark / setLight / setColorMode 同步写入 colorMode', () => {
    const theme = useTheme()

    theme.setDark()
    expect(theme.colorMode.value).toBe('dark')
    expect(theme.isDark.value).toBe(true)

    theme.setLight()
    expect(theme.colorMode.value).toBe('light')
    expect(theme.isDark.value).toBe(false)

    theme.setColorMode('auto')
    expect(theme.colorMode.value).toBe('auto')
    expect(theme.isDark.value).toBe(theme.systemColorMode.value === 'dark')
  })

  it('toggleDark 在明暗之间翻转', () => {
    const theme = useTheme()

    theme.setLight()
    theme.toggleDark()
    expect(theme.colorMode.value).toBe('dark')

    theme.toggleDark()
    expect(theme.colorMode.value).toBe('light')
  })

  it('isDark 可写，且与系统偏好一致时回落为 auto', () => {
    const theme = useTheme()

    theme.isDark.value = true
    expect(theme.colorMode.value).toBe(theme.systemColorMode.value === 'dark' ? 'auto' : 'dark')

    theme.isDark.value = false
    expect(theme.isDark.value).toBe(false)
  })
})
