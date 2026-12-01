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
  /** 过渡属性 */
  transitionProps?: BaseTransitionProps & ClassStyle
}
