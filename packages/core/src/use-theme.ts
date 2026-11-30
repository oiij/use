import type { ConfigurableWindow, UseColorModeOptions, UseColorModeReturn, UseDarkOptions, UseDarkReturn } from '@vueuse/core'
import type { ComputedRef } from 'vue'
import { useColorMode, useDark, usePreferredDark } from '@vueuse/core'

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
 * 主题管理 Composable
 *
 * 提供完整的主题切换功能，支持暗色/亮色模式切换、系统主题跟随等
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
  const { storageKey = '__COLOR_MODE_PERSIST__', useDarkOptions, usePreferredDarkOptions, useColorModeOptions } = options ?? {}

  const isDark = useDark({ storageKey, ...useDarkOptions })
  const preferredDark = usePreferredDark(usePreferredDarkOptions)
  const { store: colorMode, system: systemColorMode } = useColorMode({ emitAuto: true, storageKey, ...useColorModeOptions })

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
  colorMode: UseColorModeReturn['store']
  /** 系统实际生效的颜色模式（'dark' | 'light'） */
  systemColorMode: UseColorModeReturn['system']
  /** 设置颜色模式 */
  setColorMode: (mode: 'dark' | 'light' | 'auto') => void
  /** 设置为暗色模式 */
  setDark: () => void
  /** 设置为亮色模式 */
  setLight: () => void
  /** 切换暗色/亮色模式 */
  toggleDark: () => void
}
