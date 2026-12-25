import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-popup'

/**
 * 浮层外壳的布局样式：锚点、两块 canvas、内容面板与默认的触发按钮 / 菜单项。
 * 玻璃本体由 canvas 绘制，这里只负责结构、兜底外观与焦点可见性。
 */
export function glassPopupCssr() {
  return c([
    // 锚点包裹层：盒子与内部按钮重合，玻璃从这里长出去
    c('.lg-popup__anchor', {
      position: 'relative',
      display: 'inline-flex',
      verticalAlign: 'middle',
      isolation: 'isolate',
      WebkitTapHighlightColor: 'transparent',
    }),
    c('.lg-popup__canvas', {
      position: 'absolute',
      zIndex: '-1',
      maxWidth: 'none',
      pointerEvents: 'none',
      width: '0',
      height: '0',
    }),
    c('.lg-popup__content', {
      position: 'fixed',
      zIndex: '1000',
      isolation: 'isolate',
      overflow: 'visible',
      borderRadius: '24px',
      outline: 'none',
      color: '#171717',
    }),
    c('.lg-popup__content[data-glass-tone="dark"]', {
      color: '#fff',
    }),
    c('.lg-popup__list', {
      display: 'flex',
      flexDirection: 'column',
      padding: '6px',
    }),
    // 默认触发按钮：玻璃画出来之后这层外观会褪去（见下方 ready 规则）
    c('.lg-popup__trigger', {
      display: 'inline-flex',
      height: '48px',
      flexShrink: '0',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      padding: '0 20px',
      border: '1px solid rgb(0 0 0 / 10%)',
      borderRadius: '9999px',
      backgroundColor: 'rgb(255 255 255 / 60%)',
      color: '#171717',
      fontSize: '15px',
      fontWeight: '500',
      lineHeight: '1',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      userSelect: 'none',
      outline: 'none',
      WebkitTapHighlightColor: 'transparent',
    }),
    c('.lg-popup__trigger:focus-visible', {
      outline: '2px solid var(--lg-focus, #3291ff)',
      outlineOffset: '2px',
    }),
    c('.lg-popup__trigger:disabled', {
      cursor: 'not-allowed',
      opacity: '0.4',
    }),
    c('.lg-popup__anchor[data-glass-tone="dark"] .lg-popup__trigger', {
      color: '#fff',
    }),
    c('[data-glass-host][data-glass-ready] .lg-popup__trigger', {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
    }),
    // 默认菜单项
    c('.lg-popup__item', {
      position: 'relative',
      display: 'flex',
      width: '100%',
      height: '40px',
      alignItems: 'center',
      gap: '10px',
      padding: '0 14px',
      border: '0',
      borderRadius: '16px',
      backgroundColor: 'transparent',
      color: 'inherit',
      fontSize: '15px',
      fontWeight: '500',
      lineHeight: '1',
      textAlign: 'left',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      userSelect: 'none',
      outline: 'none',
    }),
    c('.lg-popup__item[data-highlighted]', {
      backgroundColor: 'var(--lg-hover, rgb(0 0 0 / 8%))',
    }),
    c('.lg-popup__item:hover', {
      backgroundColor: 'var(--lg-hover, rgb(0 0 0 / 8%))',
    }),
    c('.lg-popup__item:focus-visible', {
      outline: '2px solid var(--lg-focus, #3291ff)',
      outlineOffset: '-2px',
    }),
    c('.lg-popup__item:disabled', {
      cursor: 'not-allowed',
      opacity: '0.4',
    }),
    // 逐字回来的标签（GlassPopupText）
    c('.lg-popup__sr', {
      position: 'absolute',
      width: '1px',
      height: '1px',
      margin: '-1px',
      padding: '0',
      overflow: 'hidden',
      clip: 'rect(0 0 0 0)',
      whiteSpace: 'nowrap',
      border: '0',
    }),
  ])
}
