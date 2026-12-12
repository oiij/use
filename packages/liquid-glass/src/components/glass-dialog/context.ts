import type { InjectionKey } from 'vue'
import type { GlassDialogCloseReason, GlassDialogSize } from './types'

/**
 * 对话框向内部部件（底部操作区、关闭按钮）提供的上下文。
 * 部件必须渲染在 `GlassDialog` 的插槽里，才能拿到它。
 *
 * @example
 * ```ts
 * const dialog = inject(glassDialogKey, null)
 * dialog?.close('close', 'save')
 * ```
 */
export type GlassDialogContext = {
  /** 当前宽度形态，`alert` 时部件表现更克制 */
  size: () => GlassDialogSize
  /** 关闭对话框，可带原因与结果值 */
  close: (reason?: GlassDialogCloseReason, value?: string) => void
}

export const glassDialogKey: InjectionKey<GlassDialogContext> = Symbol('lg-dialog')
