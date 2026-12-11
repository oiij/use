import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-checkbox'

/**
 * 复选框的结构、焦点环与文字样式。
 * 盒子本身由 canvas 绘制，这里只负责布局、无障碍与兜底文字。
 */
export function glassCheckboxCssr() {
  return c([
    c('.lg-checkbox', {
      display: 'inline-flex',
      alignItems: 'flex-start',
      gap: '12px',
    }),
    c('.lg-checkbox--disabled', {
      cursor: 'not-allowed',
      opacity: '0.4',
    }),
    c('.lg-checkbox__control', {
      position: 'relative',
      flexShrink: '0',
      cursor: 'pointer',
    }),
    c('.lg-checkbox--disabled .lg-checkbox__control', {
      cursor: 'not-allowed',
    }),
    // 原生 checkbox 铺满盒子，负责键盘、表单与读屏
    c('.lg-checkbox__input', {
      position: 'absolute',
      inset: '0',
      zIndex: '1',
      width: '100%',
      height: '100%',
      margin: '0',
      opacity: '0',
      appearance: 'none',
      cursor: 'inherit',
    }),
    c('.lg-checkbox__canvas', {
      position: 'absolute',
      pointerEvents: 'none',
    }),
    c('.lg-checkbox__control:has(.lg-checkbox__input:focus-visible)', {
      outline: '2px solid #3291ff',
      outlineOffset: '2px',
    }),
    c('.lg-checkbox__body', {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      cursor: 'pointer',
      userSelect: 'none',
    }),
    c('.lg-checkbox--disabled .lg-checkbox__body', {
      cursor: 'not-allowed',
    }),
    c('.lg-checkbox__label', {
      fontSize: '13px',
      lineHeight: '20px',
      fontWeight: '500',
      color: '#171717',
    }),
    c('.lg-checkbox__description', {
      fontSize: '12px',
      lineHeight: '16px',
      color: '#6e6e75',
    }),
    // 深色页面与局部 data-theme 都能切换文字颜色
    c('.dark .lg-checkbox__label', {
      color: '#fff',
    }),
    c('.lg-checkbox[data-theme="dark"] .lg-checkbox__label', {
      color: '#fff',
    }),
    c('.lg-checkbox[data-theme="light"] .lg-checkbox__label', {
      color: '#171717',
    }),
  ])
}
