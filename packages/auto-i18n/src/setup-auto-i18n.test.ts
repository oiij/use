import type { I18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { createI18n } from 'vue-i18n'
import { setupAutoI18n } from './setup-auto-i18n'

const STORAGE_KEY = '__LANGUAGE_MODE_PERSIST__'

const defaultMessages = {
  'zh-CN': { hello: '你好' },
  'en-US': { hello: 'Hello' },
}

function createFakeWindow(language: string) {
  const store = new Map<string, string>()
  const localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => {
      store.clear()
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size
    },
  }
  const fakeWindow = {
    navigator: { language, languages: [language] },
    localStorage,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }
  return { fakeWindow, store }
}

function createHarness(init: {
  browserLanguage?: string
  storedLanguage?: string
  messages?: Record<string, Record<string, string>>
  fallbackLocale?: string
  syncFromI18n?: boolean
} = {}) {
  const {
    browserLanguage = 'en-US',
    storedLanguage,
    messages = defaultMessages,
    fallbackLocale = 'en-US',
    syncFromI18n = false,
  } = init

  const i18n = createI18n({ legacy: false, locale: 'zh-CN', fallbackLocale, messages })
  const { fakeWindow, store } = createFakeWindow(browserLanguage)

  if (storedLanguage !== undefined) {
    store.set(STORAGE_KEY, storedLanguage)
  }

  const instance = setupAutoI18n(i18n as I18n<any, any, any, string, false>, {
    syncFromI18n,
    useStorageOptions: {
      window: fakeWindow as unknown as Window,
      listenToStorageChanges: false,
    },
    useNavigatorLanguageOptions: {
      window: fakeWindow as unknown as Window,
    },
  })

  return { i18n, instance, store }
}

describe('setupAutoI18n', () => {
  beforeEach(() => {
    vi.stubGlobal('Storage', class FakeStorage {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('默认 auto 模式跟随浏览器语言', () => {
    const { i18n, instance } = createHarness({ browserLanguage: 'en-US' })

    expect(instance.language.value).toBe('auto')
    expect(instance.locale.value).toBe('en-US')
    expect(i18n.global.locale.value).toBe('en-US')
  })

  it('setLanguage 会同步 i18n.locale 并持久化', async () => {
    const { i18n, instance, store } = createHarness({ browserLanguage: 'en-US' })

    instance.setLanguage('zh-CN')
    await nextTick()

    expect(instance.locale.value).toBe('zh-CN')
    expect(i18n.global.locale.value).toBe('zh-CN')
    expect(store.get(STORAGE_KEY)).toBe('zh-CN')
  })

  it('读取已持久化的合法语言', () => {
    const { instance } = createHarness({ browserLanguage: 'en-US', storedLanguage: 'zh-CN' })

    expect(instance.language.value).toBe('zh-CN')
    expect(instance.locale.value).toBe('zh-CN')
  })

  it('持久化语言不在 availableLocales 时回退 auto 并告警', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { instance, store } = createHarness({ storedLanguage: 'fr-FR' })

    await nextTick()

    expect(warn).toHaveBeenCalled()
    expect(instance.language.value).toBe('auto')
    expect(store.get(STORAGE_KEY)).toBe('auto')
  })

  it('浏览器语言按主语言匹配 availableLocales', () => {
    const { instance } = createHarness({
      browserLanguage: 'zh-CN',
      messages: { zh: { hello: '你好' }, en: { hello: 'Hello' } },
      fallbackLocale: 'en',
    })

    expect(instance.locale.value).toBe('zh')
  })

  it('浏览器语言无法匹配时回退 fallbackLocale', () => {
    const { instance } = createHarness({ browserLanguage: 'ja-JP', fallbackLocale: 'en-US' })

    expect(instance.locale.value).toBe('en-US')
  })

  it('setLanguage auto 恢复跟随浏览器语言', async () => {
    const { instance } = createHarness({ browserLanguage: 'en-US', storedLanguage: 'zh-CN' })

    expect(instance.locale.value).toBe('zh-CN')

    instance.setLanguage('auto')
    await nextTick()

    expect(instance.locale.value).toBe('en-US')
  })

  it('syncFromI18n 开启时回写外部 locale 变更', async () => {
    const { i18n, instance } = createHarness({ browserLanguage: 'en-US', syncFromI18n: true })

    i18n.global.locale.value = 'zh-CN'
    await nextTick()

    expect(instance.language.value).toBe('zh-CN')
    expect(instance.locale.value).toBe('zh-CN')
  })

  it('syncFromI18n 关闭时忽略外部 locale 变更', async () => {
    const { i18n, instance } = createHarness({ browserLanguage: 'en-US' })

    i18n.global.locale.value = 'zh-CN'
    await nextTick()

    expect(instance.language.value).toBe('auto')
  })

  it('stop 后释放内部 watcher', async () => {
    const { i18n, instance } = createHarness({ browserLanguage: 'en-US' })

    instance.stop()
    instance.setLanguage('zh-CN')
    await nextTick()

    expect(instance.locale.value).toBe('zh-CN')
    expect(i18n.global.locale.value).toBe('en-US')
  })
})
