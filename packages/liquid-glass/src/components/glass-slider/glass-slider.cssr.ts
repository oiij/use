import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-slider'

/**
 * 滑杆的布局、焦点环与文字样式；轨道和拇指由 canvas 绘制。
 */
export function glassSliderCssr() {
  return c([
    c('.lg-slider', {
      display: 'flex',
      width: '100%',
      maxWidth: '28rem',
      flexDirection: 'column',
      gap: '8px',
      color: '#6e6e75',
    }),
    c('.lg-slider__header', {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingInline: '4px',
      fontSize: '13px',
      fontWeight: '500',
    }),
    c('.lg-slider__label', {
      color: '#171717',
    }),
    c('.lg-slider__value', {
      color: '#6e6e75',
      fontVariantNumeric: 'tabular-nums',
    }),
    c('.lg-slider__row', {
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
    }),
    c('.lg-slider__track', {
      position: 'relative',
      flex: '1',
      borderRadius: '999px',
      cursor: 'grab',
      touchAction: 'pan-y',
      userSelect: 'none',
      WebkitTapHighlightColor: 'transparent',
    }),
    c('.lg-slider__track:active', {
      cursor: 'grabbing',
    }),
    c('.lg-slider__track:has(.lg-slider__input:focus-visible)', {
      outline: '2px solid #3291ff',
      outlineOffset: '4px',
    }),
    c('.lg-slider--disabled', {
      opacity: '0.4',
    }),
    c('.lg-slider--disabled .lg-slider__track', {
      cursor: 'not-allowed',
    }),
    // 原生 range 只负责键盘、读屏与表单，视觉与指针都交给 canvas / 轨道
    c('.lg-slider__input', {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      margin: '0',
      opacity: '0',
      appearance: 'none',
      pointerEvents: 'none',
    }),
    c('.lg-slider__canvas', {
      position: 'absolute',
      pointerEvents: 'none',
    }),
    c('.lg-slider__icon', {
      position: 'relative',
      zIndex: '10',
      flexShrink: '0',
    }),
    c('.dark .lg-slider__label', {
      color: '#fff',
    }),
    c('.lg-slider[data-theme="dark"] .lg-slider__label', {
      color: '#fff',
    }),
    c('.lg-slider[data-theme="light"] .lg-slider__label', {
      color: '#171717',
    }),
  ])
}
