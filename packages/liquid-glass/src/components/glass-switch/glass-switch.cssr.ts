import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-switch'

/**
 * 开关的布局、焦点环与文字样式；轨道与旋钮由 canvas 绘制。
 */
export function glassSwitchCssr() {
  return c([
    c('.lg-switch', {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '12px',
    }),
    c('.lg-switch--left', {
      flexDirection: 'row-reverse',
    }),
    // 原生 button 只作为行为与焦点载体，视觉全部在 canvas 里
    c('.lg-switch__control', {
      position: 'relative',
      flexShrink: '0',
      padding: '0',
      border: '0',
      borderRadius: '999px',
      background: 'transparent',
      cursor: 'pointer',
      touchAction: 'none',
    }),
    c('.lg-switch__control:disabled', {
      cursor: 'not-allowed',
      opacity: '0.4',
    }),
    c('.lg-switch__control:focus-visible', {
      outline: '2px solid #3291ff',
      outlineOffset: '2px',
    }),
    c('.lg-switch__canvas', {
      position: 'absolute',
      pointerEvents: 'none',
    }),
    // 仅用于表单提交，不参与 Tab 与读屏
    c('.lg-switch__input', {
      position: 'absolute',
      width: '0',
      height: '0',
      opacity: '0',
      pointerEvents: 'none',
    }),
    c('.lg-switch__body', {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      cursor: 'pointer',
      userSelect: 'none',
    }),
    c('.lg-switch__label', {
      fontSize: '13px',
      fontWeight: '500',
      color: '#171717',
    }),
    c('.lg-switch__description', {
      fontSize: '12px',
      lineHeight: '16px',
      color: '#6e6e75',
    }),
    c('.dark .lg-switch__label', {
      color: '#fff',
    }),
    c('.lg-switch[data-theme="dark"] .lg-switch__label', {
      color: '#fff',
    }),
    c('.lg-switch[data-theme="light"] .lg-switch__label', {
      color: '#171717',
    }),
  ])
}
