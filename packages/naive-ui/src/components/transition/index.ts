import type { TransitionProps as BaseTransitionProps } from 'vue'
import type { ClassStyle } from '../_utils/types'
import type { TransitionName } from './transition.cssr'

export { default as NTransition } from './BaseTransition.vue'
export type { TransitionName } from './transition.cssr'

/**
 * 过渡动画属性
 */
export type TransitionProps = {
  /** 过渡名称，支持内置动画名或自定义过渡类名前缀 */
  name?: TransitionName | (string & {})
  /**
   * 多个元素切换时的过渡模式
   * 默认 `undefined`：进入与离场同时进行；`out-in` 先离场再进入，`in-out` 先进入再离场
   */
  mode?: 'default' | 'in-out' | 'out-in'
  /** 过渡属性 */
  transitionProps?: BaseTransitionProps & ClassStyle
}
