import type { InjectionKey, Ref } from 'vue'

/**
 * 菜单单选组向组内选项提供的上下文。
 *
 * @example
 * ```ts
 * const group = inject(glassMenuRadioKey, null)
 * const checked = computed(() => group?.value() === props.value)
 * ```
 */
export type GlassMenuRadioContext = {
  /** 当前选中值 */
  value: () => string | null
  /** 组是否禁用 */
  disabled: () => boolean
  /** 选中某个值 */
  select: (value: string) => void
}

export const glassMenuRadioKey: InjectionKey<GlassMenuRadioContext> = Symbol('lg-menu-radio')

/**
 * 子菜单向触发器与内容提供的上下文。
 *
 * @example
 * ```ts
 * const sub = inject(glassMenuSubKey, null)
 * sub?.show()
 * ```
 */
export type GlassMenuSubContext = {
  /** 子菜单是否展开 */
  open: Ref<boolean>
  /** 子菜单触发器的元素，用于定位子菜单卡片 */
  trigger: Ref<HTMLElement | null>
  /** 立即展开 */
  show: () => void
  /** 稍后收起；指针移入卡片时会取消 */
  hideSoon: () => void
  /** 取消收起 */
  cancelHide: () => void
}

export const glassMenuSubKey: InjectionKey<GlassMenuSubContext> = Symbol('lg-menu-sub')
