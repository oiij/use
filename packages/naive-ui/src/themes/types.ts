import type { GlobalThemeOverrides } from 'naive-ui'

/**
 * Naive UI 主题预设
 * 描述浅色与暗色两套主题覆盖，供 `useNaiveTheme` 的 `preset` 选项使用
 */
export type NaiveThemePreset = {
  /** 预设名称 */
  name: string
  /** 浅色主题覆盖 */
  light: GlobalThemeOverrides
  /** 暗色主题覆盖 */
  dark: GlobalThemeOverrides
}
