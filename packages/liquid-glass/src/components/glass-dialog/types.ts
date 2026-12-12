/** 对话框宽度：`default` 为普通对话框，`alert` 为更窄的短提示 */
export type GlassDialogSize = 'default' | 'alert'

/**
 * 形态：`dialog` 是居中的浮层，`sheet` 是从底部升起的抽屉（贴底、顶部圆角、可下拉关闭）。
 *
 * @example
 * ```vue
 * <GlassDialog v-model:open="open" variant="sheet" title="分享" />
 * ```
 */
export type GlassDialogVariant = 'dialog' | 'sheet'

/**
 * 关闭原因。`close` 由内部按钮调用，`escape` 是按 Esc，`outside` 是点遮罩，
 * `drag` 是抽屉被下拉到阈值后松手。
 *
 * @example
 * ```ts
 * function onClose(reason: GlassDialogCloseReason) {
 *   if (reason === 'outside') return
 *   open.value = false
 * }
 * ```
 */
export type GlassDialogCloseReason = 'close' | 'escape' | 'outside' | 'drag'

/**
 * 操作按钮的样式：`quiet` 是浅底（取消类），`solid` 是蓝底（主操作），`destructive` 是红字（危险操作）。
 *
 * @example
 * ```vue
 * <GlassDialogClose variant="destructive" value="delete">
 *   删除
 * </GlassDialogClose>
 * ```
 */
export type GlassDialogCloseVariant = 'quiet' | 'solid' | 'destructive'
