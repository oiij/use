/**
 * 选择器中的一个选项。
 *
 * @example
 * ```ts
 * const options: GlassSelectOption[] = [
 *   { value: 'standard', label: '标准' },
 *   { value: 'express', label: '加急' },
 *   { value: 'pickup', label: '自取（今日休息）', disabled: true },
 * ]
 * ```
 */
export type GlassSelectOption = {
  /** 选中后写入 `v-model` 的值 */
  value: string
  /** 显示的文字 */
  label: string
  /** 禁用该项 */
  disabled?: boolean
}
