import type { InjectionKey } from 'vue'
import type { GlassButtonGroupOrientation, GlassButtonGroupSize } from './types'

export type GlassButtonGroupContext = {
  readonly size: GlassButtonGroupSize
  readonly orientation: GlassButtonGroupOrientation
  readonly disabled: boolean
  /** 让组的玻璃重新跟随一次尺寸变化 */
  follow: () => void
}

export const glassButtonGroupKey: InjectionKey<GlassButtonGroupContext> = Symbol('lg-group')

/** 标记嵌套在工具栏里的组，内层不再处理键盘导航 */
export const glassButtonGroupBarKey: InjectionKey<boolean> = Symbol('lg-group-bar')
