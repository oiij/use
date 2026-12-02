import type { ConfigurableWindow, RemovableRef, UseStorageOptions } from '@vueuse/core'
import type { App, ComputedRef, Ref } from 'vue'
import type { I18n } from 'vue-i18n'
import { useLocalStorage, useNavigatorLanguage } from '@vueuse/core'
import { computed, effectScope, watch } from 'vue'
import { resolveLocale } from './_utils'

/**
 * 自动国际化选项
 *
 * @example
 * ```ts
 * import { createAutoI18n } from '@oiij/auto-i18n'
 *
 * const plugin = createAutoI18n(i18n, {
 *   storageKey: 'my-app-language',
 *   syncFromI18n: true
 * })
 * ```
 */
export type AutoI18nOptions<T extends Record<string, unknown>> = {
  /**
   * 存储语言的键名
   * @default '__LANGUAGE_MODE_PERSIST__'
   */
  storageKey?: string
  /**
   * 配置 useLocalStorage 选项
   */
  useStorageOptions?: UseStorageOptions<keyof T & string | 'auto'>
  /**
   * 配置 useNavigatorLanguage 选项
   */
  useNavigatorLanguageOptions?: ConfigurableWindow
  /**
   * 外部直接修改 `i18n.global.locale` 时，是否将新值回写到持久化的语言设置
   * @default false
   */
  syncFromI18n?: boolean
}

/**
 * 自动国际化实例
 *
 * @example
 * ```ts
 * import { useAutoI18n } from '@oiij/auto-i18n'
 *
 * const { locale, language, setLanguage, stop } = useAutoI18n()
 * setLanguage('auto') // 恢复跟随浏览器语言
 * console.log(locale.value) // 实际生效的语言
 * stop() // 释放内部 watcher
 * ```
 */
export type AutoI18nInstance<T extends Record<string, unknown>> = {
  /**
   * 语言设置，`'auto'` 表示跟随浏览器语言，持久化到 localStorage
   */
  language: RemovableRef<keyof T & string | 'auto'>
  /**
   * 浏览器语言，SSR 或非浏览器环境下为 `undefined`
   */
  navigatorLanguage: Ref<string | undefined>
  /**
   * 实际生效的语言环境（只读）
   */
  locale: ComputedRef<keyof T & string>
  /**
   * 设置语言环境，等价于 `setLanguage(lang)`
   *
   * @example
   * ```ts
   * setLocale('zh-CN')
   * ```
   */
  setLocale: (lang: keyof T & string) => void
  /**
   * 设置语言，传入 `'auto'` 恢复跟随浏览器语言
   *
   * @example
   * ```ts
   * setLanguage('auto')
   * ```
   */
  setLanguage: (lang: keyof T & string | 'auto') => void
  /**
   * 释放内部 watcher 与事件监听
   *
   * @example
   * ```ts
   * stop()
   * ```
   */
  stop: () => void
}

/**
 * 自动国际化 Vue 插件
 *
 * @example
 * ```ts
 * import { createAutoI18n } from '@oiij/auto-i18n'
 *
 * app.use(createAutoI18n(i18n))
 * ```
 */
export type AutoI18nPlugin<T extends Record<string, unknown>> = AutoI18nInstance<T> & {
  /**
   * Vue 插件安装函数，由 `app.use()` 调用
   */
  install: (app: App) => void
}

/**
 * 设置自动国际化
 *
 * 提供国际化相关的工具方法和状态管理。`language` 是唯一数据源，
 * `locale` 由 `language` 与浏览器语言派生，并单向同步到 `i18n.global.locale`。
 *
 * @param i18n - Vue I18n 实例（必须为非 legacy 模式）
 * @param options - 自动国际化选项
 *
 * @example
 * ```ts
 * import { setupAutoI18n } from '@oiij/auto-i18n'
 * import { i18n } from './i18n'
 *
 * const { locale, stop } = setupAutoI18n(i18n, {
 *   storageKey: '__LANGUAGE_MODE_PERSIST__'
 * })
 * console.log(locale.value) // 当前实际生效的语言环境
 *
 * // 应用卸载时释放内部 watcher
 * stop()
 * ```
 *
 * **Returns**
 * 自动国际化实例，包含语言管理工具方法、响应式状态与清理方法
 */
export function setupAutoI18n<T extends Record<string, unknown>>(
  i18n: I18n<T, any, any, string, false>,
  options?: AutoI18nOptions<T>,
): AutoI18nInstance<T> {
  const scope = effectScope()

  const instance = scope.run<AutoI18nInstance<T>>(() => {
    const {
      storageKey = '__LANGUAGE_MODE_PERSIST__',
      useStorageOptions,
      useNavigatorLanguageOptions,
      syncFromI18n = false,
    } = options ?? {}

    const availableLocales = i18n.global.availableLocales.map(String)

    const language = useLocalStorage<keyof T & string | 'auto'>(storageKey, 'auto', useStorageOptions)
    const { language: navigatorLanguage } = useNavigatorLanguage(useNavigatorLanguageOptions)

    const storedLanguage = language.value
    if (availableLocales.length > 0 && storedLanguage !== 'auto' && !availableLocales.includes(storedLanguage)) {
      console.warn(`[auto-i18n] "${storedLanguage}" is not in availableLocales, fallback to "auto".`)
      language.value = 'auto'
    }

    const fallbackLocale = i18n.global.fallbackLocale.value as unknown
    const locale = computed<keyof T & string>(() => {
      const current = language.value
      if (current !== 'auto') {
        return current
      }
      const resolved = resolveLocale(navigatorLanguage.value, availableLocales)
        ?? (Array.isArray(fallbackLocale) ? fallbackLocale[0] : fallbackLocale)
        ?? availableLocales[0]
      return resolved as keyof T & string
    })

    watch(locale, (value) => {
      i18n.global.locale.value = value
    }, { immediate: true, flush: 'sync' })

    if (syncFromI18n) {
      watch(() => i18n.global.locale.value, (value) => {
        if (value === locale.value) {
          return
        }
        language.value = value as keyof T & string
      })
    }

    /**
     * 设置语言环境
     *
     * @example
     * ```ts
     * setLocale('zh-CN')
     * ```
     */
    function setLocale(lang: keyof T & string): void {
      language.value = lang
    }

    /**
     * 设置语言
     *
     * 传入 `'auto'` 时恢复跟随浏览器语言。
     *
     * @example
     * ```ts
     * setLanguage('en-US')
     * setLanguage('auto')
     * ```
     */
    function setLanguage(lang: keyof T & string | 'auto'): void {
      language.value = lang
    }

    return {
      language,
      navigatorLanguage,
      locale,
      setLocale,
      setLanguage,
      stop() {
        scope.stop()
      },
    }
  })

  if (!instance) {
    scope.stop()
    throw new Error('[auto-i18n] Failed to initialize auto i18n instance.')
  }

  return instance
}
