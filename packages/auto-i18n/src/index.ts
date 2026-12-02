import type { I18n } from 'vue-i18n'
import type { AutoI18nInstance, AutoI18nOptions, AutoI18nPlugin } from './setup-auto-i18n'
import { getCurrentInstance, inject } from 'vue'
import { setupAutoI18n } from './setup-auto-i18n'

const __INJECTION_KEY__ = Symbol('auto-i18n')

/**
 * 获取自动国际化实例
 *
 * 必须在组件 `setup` 中调用，且应用已安装 `createAutoI18n` 插件。
 *
 * @example
 * ```vue
 * <script setup>
 * import { useAutoI18n } from '@oiij/auto-i18n'
 *
 * const { language, navigatorLanguage, locale, setLanguage } = useAutoI18n()
 * </script>
 * ```
 *
 * **Returns**
 * 自动国际化实例，包含语言管理工具方法和响应式状态
 */
export function useAutoI18n<T extends Record<string, unknown>>(): AutoI18nInstance<T> {
  if (!getCurrentInstance()) {
    throw new Error('[auto-i18n] useAutoI18n() must be called inside setup().')
  }
  const instance = inject<AutoI18nInstance<T>>(__INJECTION_KEY__)
  if (!instance) {
    throw new Error('[auto-i18n] Not provided. Make sure app.use(createAutoI18n(i18n)) is called.')
  }
  return instance
}

/**
 * 创建自动国际化插件
 *
 * 必须在 Vue I18n 之后安装。创建插件时即初始化自动国际化实例，
 * 安装后可通过 `useAutoI18n()` 或 `this.$autoI18n` 获取。
 *
 * @param i18n - Vue I18n 实例（必须为非 legacy 模式）
 * @param options - 自动国际化选项
 *
 * @example
 * ```ts
 * import { createApp } from 'vue'
 * import { createI18n } from 'vue-i18n'
 * import messages from '@intlify/unplugin-vue-i18n/messages'
 *
 * import { createAutoI18n } from '@oiij/auto-i18n'
 *
 * const app = createApp(App)
 * const i18n = createI18n({
 *   locale: 'zh-CN',
 *   legacy: false,
 *   fallbackLocale: 'zh-CN',
 *   messages
 * })
 *
 * app.use(i18n)
 * app.use(createAutoI18n(i18n, {
 *   storageKey: '__LANGUAGE_MODE_PERSIST__'
 * }))
 * app.mount('#app')
 * ```
 *
 * **Returns**
 * Vue 插件对象，同时展开自动国际化实例的全部属性与方法
 */
export function createAutoI18n<T extends Record<string, unknown>>(
  i18n: I18n<T, any, any, string, false>,
  options?: AutoI18nOptions<T>,
): AutoI18nPlugin<T> {
  const autoI18n = setupAutoI18n(i18n, options)

  return {
    install(app) {
      app.config.globalProperties.$autoI18n = autoI18n
      app.provide(__INJECTION_KEY__, autoI18n)
      app.onUnmount(autoI18n.stop)
    },
    ...autoI18n,
  }
}

export type { AutoI18nInstance, AutoI18nOptions, AutoI18nPlugin } from './setup-auto-i18n'
export { setupAutoI18n } from './setup-auto-i18n'
