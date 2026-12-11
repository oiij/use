import type { IconName } from '../icon'

/**
 * 一个分段选项。
 *
 * @example
 * ```ts
 * const options: GlassTabOption<'day' | 'week'>[] = [
 *   { value: 'day', label: 'Day', icon: 'sun' },
 *   { value: 'week', label: 'Week', icon: 'bell' },
 * ]
 * ```
 */
export type GlassTabOption<T extends string = string> = {
  /** 选中后写入 `v-model` 的值 */
  value: T
  /** 文字标签 */
  label?: string
  /** 图标名，取自 `iconNames` */
  icon?: IconName
  /** 仅图标时的无障碍名称 */
  ariaLabel?: string
}

/** 分段控件尺寸：选项高度 28 / 32 / 40 px */
export type GlassTabsSize = 'sm' | 'md' | 'lg'

/** 排列方向 */
export type GlassTabsOrientation = 'horizontal' | 'vertical'
