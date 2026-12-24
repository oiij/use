import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-tab-bar'

/**
 * 一条浮动 tab bar 的样式：一排胶囊、静止态的高亮、透镜画布，以及透镜接管颜色时的一次性
 * 覆盖（`--lens-paint`）。
 *
 * 强调色 `--tab-bar-accent` 优先，其次 `--lg-accent`，最后是套件的蓝。焦点环走 `--lg-focus`。
 */
export function glassTabBarCssr() {
  return c([
    c('.lg-tab-bar', {
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      maxWidth: '100%',
    }),
    c('.lg-tab-bar__list', {
      position: 'relative',
      isolation: 'isolate',
      display: 'flex',
      width: '100%',
      height: '62px',
      padding: '4px var(--lg-tab-bar-in, 8px)',
      boxSizing: 'border-box',
      borderRadius: '9999px',
      color: '#171717',
      background: 'rgba(255, 255, 255, 0.7)',
      boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.1)',
      backdropFilter: 'blur(12px)',
      userSelect: 'none',
      WebkitTapHighlightColor: 'transparent',
      touchAction: 'pan-y',
    }),
    c('.lg-tab-bar__tab', {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      flex: '1 1 0%',
      minWidth: '0',
      gap: '1px',
      padding: '1px 2px 0',
      border: '0',
      borderRadius: '9999px',
      background: 'none',
      font: 'inherit',
      fontSize: '10px',
      lineHeight: '12px',
      fontWeight: '600',
      letterSpacing: '.01em',
      cursor: 'pointer',
      color: 'inherit',
      outline: 'none',
    }),
    c('.lg-tab-bar__tab:focus-visible', {
      boxShadow: 'inset 0 0 0 2px var(--lg-focus, #3291ff)',
    }),
    c('.lg-tab-bar__tab[aria-selected="true"]', {
      color: 'var(--tab-bar-accent, var(--lg-accent, #0055b3))',
    }),
    c('.lg-tab-bar__list[data-glass-moving] .lg-tab-bar__tab', {
      color: 'inherit',
    }),
    c('.lg-tab-bar__tab:disabled', {
      cursor: 'default',
      opacity: '0.4',
    }),
    c('.lg-tab-bar__icon', {
      display: 'grid',
      placeItems: 'center',
      flexShrink: '0',
      width: '28px',
      height: '28px',
    }),
    c('.lg-tab-bar__icon > *', {
      width: '100%',
      height: '100%',
    }),
    c('.lg-tab-bar__label', {
      maxWidth: '100%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    }),
    c('.lg-tab-bar__pill', {
      position: 'absolute',
      insetBlock: '4px',
      width: 'var(--lg-tab-bar-pill)',
      pointerEvents: 'none',
      borderRadius: '9999px',
      background: 'rgba(0, 0, 0, 0.075)',
      color: 'var(--tab-bar-accent, var(--lg-accent, #0055b3))',
    }),
    c('.lg-tab-bar__lens', {
      position: 'absolute',
      zIndex: '30',
      maxWidth: 'none',
      pointerEvents: 'none',
      width: '0',
      height: '0',
      opacity: '0',
    }),
    // 拍透镜里的标签时临时接管整排的颜色：透镜里的字是强调色。
    c('.lg-tab-bar--lens-paint, .lg-tab-bar--lens-paint *', {
      color: 'var(--tab-bar-accent, var(--lg-accent, #0055b3)) !important',
    }),
    c('.lg-tab-bar__panel:focus-visible', {
      outline: 'none',
      boxShadow: '0 0 0 2px var(--lg-focus, #3291ff)',
    }),
    // 深色页面：条更深、字更浅，强调色换一支更亮的。
    c('.lg-tab-bar__list[data-glass-tone="dark"]', {
      'color': '#fff',
      'background': 'rgba(23, 23, 23, 0.7)',
      'boxShadow': 'inset 0 0 0 1px rgba(255, 255, 255, 0.15)',
      '--tab-bar-accent': 'var(--lg-accent-dark, #7ac0ff)',
    }),
    c('.lg-tab-bar__list[data-glass-tone="dark"] .lg-tab-bar__pill', {
      background: 'rgba(255, 255, 255, 0.12)',
    }),
    // 系统要求更高对比度时，条与高亮都加一道实线。
    c('.lg-tab-bar__list[data-glass-contrast]', {
      boxShadow: 'inset 0 0 0 2px currentColor',
    }),
    // 降低透明度的系统设置：条不再靠背后的画面表达自身。
    c('.lg-tab-bar__list[data-glass-solid]', {
      background: 'var(--lg-solid-bg, #f5f5f5)',
    }),
  ])
}
