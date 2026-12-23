import type { InputProps } from 'naive-ui'
import type { ClassStyle } from '../_utils/types'

export { default as NSender } from './Sender.vue'

/**
 * 发送方式类型
 * - 'enter': 按 Enter 发送，Shift + Enter 换行
 * - 'shiftEnter': 按 Shift + Enter 发送，Enter 换行
 */
export type SenderSubmitType = 'enter' | 'shiftEnter'

/**
 * 发送框属性
 * 用于描述对话输入框的值、占位符、发送状态与键盘提交方式
 * @example
 * const props: SenderProps = {
 *   value: '',
 *   placeholder: '输入消息，按 Enter 发送',
 *   submitType: 'enter'
 * }
 */
export type SenderProps = {
  /** 输入框的值，默认为 '' */
  value?: string
  /** 占位符文本，默认为 '' */
  placeholder?: string
  /** 提交方式，默认为 'enter' */
  submitType?: SenderSubmitType
  /** 是否处于发送中，发送中时按钮展示加载动画，默认为 false */
  loading?: boolean
  /** 是否禁用输入与发送，默认为 false */
  disabled?: boolean
  /** 最大输入长度，默认为 undefined（不限制） */
  maxLength?: number
  /** 输入框自适应高度配置，默认为 { minRows: 1, maxRows: 6 } */
  autosize?: InputProps['autosize']
  /** 输入框属性，默认为 undefined */
  inputProps?: InputProps & ClassStyle
  /**
   * 提交成功后是否清空内部值并派发 `update:value('')`，默认为 true
   * 父级自行控制清空时机时传 false，避免内部值与 `value` 抖动
   */
  clearOnSubmit?: boolean
}
