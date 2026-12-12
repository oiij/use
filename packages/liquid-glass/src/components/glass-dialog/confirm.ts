import type { App, Component, VNodeChild } from 'vue'
import type { GlassDialogSize } from './types'
import { createApp, defineComponent, h, ref } from 'vue'
import GlassDialog from './GlassDialog.vue'

/** 命令式确认框的选项 */
export type GlassConfirmOptions = {
  /** 标题 */
  title: string
  /** 说明文字 */
  description?: string
  /** 标题上方的图标 */
  icon?: VNodeChild
  /** 确认按钮文案，默认「确定」 */
  confirmLabel?: string
  /** 取消按钮文案，默认「取消」 */
  cancelLabel?: string
  /** 确认按钮的样式，默认 `solid`；危险操作传 `danger` */
  tone?: 'solid' | 'danger'
  /** 尺寸，默认 `alert` */
  size?: GlassDialogSize
}

/**
 * 不需要模板就能弹出一次确认：打开一个 `GlassDialog`，用户点确认时 resolve `true`，
 * 点取消、按 Esc 或点遮罩时 resolve `false`。对话框在离场动画结束后自行卸载。
 *
 * @example
 * ```ts
 * import { confirmGlassDialog } from '@oiij/liquid-glass'
 *
 * async function remove() {
 *   const ok = await confirmGlassDialog({
 *     title: '删除这条记录？',
 *     description: '删除后无法恢复，相关附件也会一并移除。',
 *     confirmLabel: '删除',
 *     tone: 'danger',
 *   })
 *   if (ok)
 *     await fetch('/api/records/1', { method: 'DELETE' })
 * }
 * ```
 *
 * @returns 用户是否确认。
 */
export function confirmGlassDialog(options: GlassConfirmOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const host = document.createElement('div')
    host.dataset.glassDialogHost = ''
    document.body.appendChild(host)

    const open = ref(true)
    let settled = false
    let app: App | null = null

    const settle = (ok: boolean) => {
      if (settled)
        return
      settled = true
      resolve(ok)
      open.value = false
    }

    const Dialog = GlassDialog as unknown as Component

    app = createApp(defineComponent({
      name: 'GlassConfirmHost',
      setup() {
        return () => h(Dialog, {
          'open': open.value,
          // Esc、点遮罩、外部改写 v-model 都走这里，一律视为放弃
          'onUpdate:open': (value: boolean) => {
            if (!value)
              settle(false)
          },
          'title': options.title,
          'description': options.description,
          'icon': options.icon,
          'size': options.size ?? 'alert',
          'onAfterLeave': () => {
            app?.unmount()
            host.remove()
          },
        }, {
          // 操作区沿用对话框自带的按钮样式；先落定结果再由 settle 关闭，
          // 否则关闭时下发的 update:open 会被当成「用户放弃」。
          // 初始焦点由 alert 语义落在第一个按钮（取消）上，与上游一致
          footer: () => h('div', { class: 'lg-dialog__actions' }, [
            h('button', {
              type: 'button',
              class: 'lg-dialog__action',
              onClick: () => settle(false),
            }, options.cancelLabel ?? '取消'),
            h('button', {
              type: 'button',
              class: `lg-dialog__action lg-dialog__action--${options.tone ?? 'solid'}`,
              onClick: () => settle(true),
            }, options.confirmLabel ?? '确定'),
          ]),
        })
      },
    }))
    app.mount(host)
  })
}
