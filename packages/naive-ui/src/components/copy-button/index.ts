import type { UseClipboardOptions } from '@vueuse/core'
import type { ButtonProps, TooltipProps } from 'naive-ui'
import type { ClassStyle } from '../_utils/types'

export { default as NCopyButton } from './CopyButton.vue'

/**
 * 复制按钮组件属性
 *
 * @example
 * ```vue
 * <NCopyButton value="pnpm add @oiij/naive-ui" />
 * ```
 *
 * 复制成功后图标切换为对勾，并可按需关闭提示层：
 *
 * @example
 * ```vue
 * <NCopyButton
 *   :value="text"
 *   :show-tooltip="false"
 *   :success-icon="true"
 *   :success-duration="2000"
 *   tooltip="复制这段文本"
 *   success-tooltip="已复制"
 * />
 * ```
 */
export type CopyButtonProps = {
  /** 要复制的值 */
  value?: string
  /** 剪贴板配置选项 */
  config?: UseClipboardOptions<string | undefined>
  /** 提示框属性 */
  tooltipProps?: TooltipProps & ClassStyle
  /** 按钮属性 */
  buttonProps?: ButtonProps & ClassStyle
  /**
   * 是否显示悬浮提示，`false` 时提示层被禁用（不弹层、不占位）
   * @default true
   */
  showTooltip?: boolean
  /**
   * 复制成功后图标是否切换为对勾，`false` 时保持原图标，仅提示文案变化
   * @default true
   */
  successIcon?: boolean
  /**
   * 对勾显示的时长（毫秒），`0` 表示保持到下一次复制
   * @default 1500
   */
  successDuration?: number
  /**
   * 未复制时的提示文案
   * @default '复制'
   */
  tooltip?: string
  /**
   * 复制成功后的提示文案
   * @default '复制成功'
   */
  successTooltip?: string
}
