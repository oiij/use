import type { BasicColorMode, BasicColorSchema, ConfigurableWindow, UseColorModeOptions, UseColorModeReturn, UseDarkOptions, UseDarkReturn } from '@vueuse/core'
import type { ComputedRef } from 'vue'
import { createSharedComposable, useColorMode, usePreferredDark } from '@vueuse/core'
import { computed } from 'vue'

/**
 * 主题配置选项
 *
 * @example
 * const options: UseThemeOptions = {
 *   storageKey: 'my-app-theme',
 *   useDarkOptions: { valueDark: 'dark', valueLight: 'light' }
 * }
 */
export type UseThemeOptions = {
  /**
   * 存储在 localStorage 中的键名
   * @default '__COLOR_MODE_PERSIST__'
   */
  storageKey?: string
  /**
   * 暗色模式选项
   */
  useDarkOptions?: UseDarkOptions
  /**
   * 系统主题跟随选项
   */
  usePreferredDarkOptions?: ConfigurableWindow
  /**
   * 颜色模式选项
   */
  useColorModeOptions?: UseColorModeOptions
}

/**
 * 主题实例工厂
 * 由 `useTheme` 通过 `createSharedComposable` 复用，不直接对外导出
 * @param options 主题配置选项
 * @returns 主题状态与切换方法
 */
function useThemeFactory(options?: UseThemeOptions): UseThemeReturns {
  const { storageKey = '__COLOR_MODE_PERSIST__', useDarkOptions, usePreferredDarkOptions, useColorModeOptions } = options ?? {}
  const {
    valueDark = 'dark',
    valueLight = '',
    onChanged: onDarkChanged,
    ...restDarkOptions
  } = useDarkOptions ?? {}

  const preferredDark = usePreferredDark(usePreferredDarkOptions)

  // 只用一份 useColorMode 作为唯一数据源：
  // `useDark` 内部会自己再建一个 `useColorMode` 实例，和外部实例靠 localStorage 事件间接同步，
  // 会出现两份存储、两次 HTML 属性写入，且无 window 环境（SSR / 单元测试）下两侧状态直接失联。
  const colorModeOptions = {
    ...restDarkOptions,
    ...useColorModeOptions,
    modes: { dark: valueDark, light: valueLight },
    emitAuto: true,
    storageKey,
  } as UseColorModeOptions<BasicColorSchema>
  colorModeOptions.onChanged = (mode, defaultHandler) => {
    if (onDarkChanged) {
      // `state` 已经解析过 auto，mode 实际只会是 dark / light，这里仅为类型兼容兜底
      const resolvedMode: BasicColorMode = mode === 'auto' ? (preferredDark.value ? 'dark' : 'light') : mode
      onDarkChanged(resolvedMode === 'dark', defaultHandler, resolvedMode)
      return
    }
    if (useColorModeOptions?.onChanged)
      useColorModeOptions.onChanged(mode as BasicColorMode, handler => defaultHandler(handler))
    else
      defaultHandler(mode)
  }

  const { store: colorMode, system: systemColorMode } = useColorMode<BasicColorSchema>(colorModeOptions)

  /** 当前是否为暗色，语义与 `useDark` 一致：`auto` 时按系统偏好解析 */
  const isDark = computed<boolean>({
    get: () => colorMode.value === 'dark' || (colorMode.value === 'auto' && systemColorMode.value === 'dark'),
    set: (value) => {
      const next = value ? 'dark' : 'light'
      // 与系统一致时写回 auto，保留跟随系统的能力
      colorMode.value = systemColorMode.value === next ? 'auto' : next
    },
  })

  /**
   * 设置颜色模式（暗色/亮色/自动跟随系统）
   *
   * @param mode 目标模式：'dark' | 'light' | 'auto'
   *
   * @example
   * ```ts
   * // 直接切换
   * setColorMode('dark')
   *
   * // 跟随系统
   * setColorMode('auto')
   * ```
   */
  function setColorMode(mode: 'dark' | 'light' | 'auto'): void {
    colorMode.value = mode
  }

  /**
   * 设置为暗色模式
   *
   * @example
   * ```ts
   * setDark()
   * ```
   */
  function setDark(): void {
    setColorMode('dark')
  }

  /**
   * 设置为亮色模式
   *
   * @example
   * ```ts
   * setLight()
   * ```
   */
  function setLight(): void {
    setColorMode('light')
  }

  /**
   * 切换暗色/亮色模式
   *
   * @example
   * ```ts
   * toggleDark()
   * ```
   */
  function toggleDark(): void {
    setColorMode(isDark.value ? 'light' : 'dark')
  }

  return {
    isDark,
    preferredDark,
    colorMode,
    systemColorMode,
    setColorMode,
    setDark,
    setLight,
    toggleDark,
  }
}

/** 页面级共享主题实例，所有 `useTheme()` 调用共用同一份状态 */
const useThemeShared = createSharedComposable(useThemeFactory)

/**
 * 主题管理 Composable
 *
 * 提供完整的主题切换功能，支持暗色/亮色模式切换、系统主题跟随等
 *
 * 整个页面共享同一个主题实例（基于 `createSharedComposable`），因此在任意组件里调用
 * `useTheme()` 拿到的都是同一份 `isDark` / `colorMode`，切换会同步到所有消费方；
 * 选项只在**首次调用**时生效，后续调用传入的选项会被忽略。
 * 确实需要独立实例时可自行组合 `useDark` / `useColorMode`。
 *
 * @param options 主题配置选项
 * @returns 返回主题相关的状态和方法
 *
 * @example
 * ```ts
 * const { isDark, toggleDark, setDark, setLight } = useTheme({
 *   storageKey: 'my-app-theme'
 * })
 *
 * toggleDark()
 * setDark()
 * setLight()
 * ```
 */
export function useTheme(options?: UseThemeOptions): UseThemeReturns {
  return useThemeShared(options)
}

/**
 * useTheme 函数的返回类型
 * 包含主题状态与切换方法
 *
 * @example
 * const theme: UseThemeReturns = useTheme()
 */
export type UseThemeReturns = {
  /** 当前是否为暗色模式，支持直接赋值切换 */
  isDark: UseDarkReturn
  /** 系统是否偏好暗色模式 */
  preferredDark: ComputedRef<boolean>
  /** 持久化的颜色模式（'dark' | 'light' | 'auto'） */
  colorMode: UseColorModeReturn<BasicColorSchema>['store']
  /** 系统实际生效的颜色模式（'dark' | 'light'） */
  systemColorMode: UseColorModeReturn<BasicColorSchema>['system']
  /** 设置颜色模式 */
  setColorMode: (mode: 'dark' | 'light' | 'auto') => void
  /** 设置为暗色模式 */
  setDark: () => void
  /** 设置为亮色模式 */
  setLight: () => void
  /** 切换暗色/亮色模式 */
  toggleDark: () => void
}
