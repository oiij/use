import type { ButtonProps, InputProps } from 'naive-ui'
import type { ClassStyle } from '../_utils/types'

export { default as NSearchInput } from './SearchInput.vue'

/**
 * 搜索输入框属性
 */
export type SearchInputProps = {
  /** 值 */
  value?: string | null
  /** 按钮类型 */
  type?: ButtonProps['type']
  /** 占位符 */
  placeholder?: string
  /** 是否加载中 */
  loading?: boolean
  /** 是否自动触发，为 number 时表示防抖延迟（ms），false 时关闭自动触发 */
  autoTrigger?: boolean | number
  /** 搜索按钮形态，默认不渲染按钮，true 等价于 'text' */
  searchButton?: 'text' | 'icon' | boolean
  /** 输入框属性 */
  inputProps?: InputProps & ClassStyle
  /** 按钮属性 */
  buttonProps?: ButtonProps & ClassStyle
}
