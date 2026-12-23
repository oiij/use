import { c, nB } from '../_utils/cssr-bem'

export const cName = nB('preset-picker')

/** 传给 NModal 的 class，最终落在 `.n-dialog` 根节点上（preset="dialog"） */
export const modalClass = nB('preset-picker-modal')

/**
 * PresetPicker 样式
 * 弹窗宽度跟随内容（表格、分页器通常远宽于 naive-ui 默认的 446px）
 *
 * 必须同时命中 `.n-dialog`：naive-ui 的 dialog 样式在子组件挂载时才注入，
 * 单类选择器 `.n-preset-picker-modal{width:auto}` 会被后注入的
 * `.n-dialog{width:446px}` 覆盖，表现为弹窗只有 446px、内容被横向裁掉。
 */
export function presetPickerCssr() {
  return c([
    c(`.${modalClass}.${nB('dialog')}`, {
      width: 'auto',
      maxWidth: 'calc(100vw - 32px)',
    }),
    // 弹窗底部自定义按钮贴左，把「取消 / 确认」留在最右
    // 不用 margin-right: auto：naive-ui 的 `.n-dialog .n-dialog__action > :not(:last-child)`（特异性 0,3,0）
    // 会把每个子项的 margin-right 固定成 `--n-action-space`，单类选择器压不住；
    // 改成让容器吃掉剩余空间（flex 不被 naive-ui 覆盖），内容自然靠左
    c(`.${cName}__modal-action-extra`, {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px',
      flex: '1 1 auto',
    }),
  ])
}
