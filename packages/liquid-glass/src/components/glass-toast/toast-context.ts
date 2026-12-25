import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { GlassToastItem } from './types'
import { inject, provide } from 'vue'

/** 一摞交给它下面每条的东西：播报、以及「pending 时说什么」。由 `GlassToaster` 提供。 */
export type ToasterContext = {
  /** 让读屏说一句（区域里那个 `aria-live`） */
  announce: (text: string) => void
  /** `pendingAnnouncement`：动作在跑时该说的那句，没配就是空的 */
  pendingText: () => string
}

const TOASTER: InjectionKey<ToasterContext> = Symbol('lg-toaster')

/** 由 `GlassToaster` 调。 */
export function provideToaster(context: ToasterContext) {
  provide(TOASTER, context)
}

/** 由 `GlassToast` 调：不在 `GlassToaster` 里就没有，返回 `null`。 */
export function useToaster(): ToasterContext | null {
  return inject(TOASTER, null)
}

/**
 * 一条提示交给它自己那套部件（`GlassToastTitle` / `Description` / `Action` / `Close`）的东西：
 * 内容、动作按钮的 pending、停表、关掉自己。
 */
export type ToastContext = {
  /** 正在显示的那条 */
  item: ComputedRef<GlassToastItem>
  /** 动作按钮的活儿还没干完 */
  pending: Ref<boolean>
  /** 悬停/聚焦期间停表 */
  hold: (held: boolean) => void
  /** 把自己请走 */
  close: () => void
  /** 动作开始跑时播报一句（`pendingAnnouncement` 配了才有） */
  announcePending: () => void
}

const KEY: InjectionKey<ToastContext> = Symbol('lg-toast')

/** 由 `GlassToast` 调。 */
export function provideToast(context: ToastContext) {
  provide(KEY, context)
}

/** 由 `GlassToast` 的部件调：不在 `GlassToast` 里用就报错，别静默画个空的。 */
export function useToast(): ToastContext {
  const context = inject(KEY, null)
  if (!context)
    throw new Error('[liquid-glass] GlassToastTitle / Description / Action / Close 只能放在 <GlassToast> 里。')
  return context
}
