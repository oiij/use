import type { IconName } from '../icon'

/**
 * 一个分段选项：要么有可见文字，要么给出无障碍名称，二者必居其一。
 *
 * 只有图标的分段控件如果不给 `ariaLabel`，屏幕阅读器只能读出「单选按钮」，所以类型上就不允许两者都缺。
 *
 * @example
 * ```ts
 * const options: GlassTabOption<'day' | 'week'>[] = [
 *   { value: 'day', label: 'Day', icon: 'sun' },
 *   { value: 'week', ariaLabel: '按周', icon: 'bell' },
 * ]
 * ```
 */
export type GlassTabOption<T extends string = string> = {
  /** 选中后写入 `v-model` 的值 */
  value: T
  /** 图标名，取自 `iconNames` */
  icon?: IconName
} & (
  | {
    /** 可见文字标签 */
    label: string
    /** 仅图标时的无障碍名称；与 `label` 同时给出时作为更精确的朗读文案 */
    ariaLabel?: string
  }
  | {
    /** 仅图标时的无障碍名称，此时 `label` 必须省略 */
    ariaLabel: string
    label?: never
  }
)

/** 分段控件尺寸：选项高度 28 / 32 / 40 px */
export type GlassTabsSize = 'sm' | 'md' | 'lg'

/** 排列方向 */
export type GlassTabsOrientation = 'horizontal' | 'vertical'
