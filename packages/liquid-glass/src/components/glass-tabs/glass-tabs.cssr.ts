import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-tabs'

/**
 * 分段控件的轨道、选项与选中高亮。
 * 默认样式统一包在 `:where()` 里，使用方的 `rounded-*`、`bg-*` 可以直接覆盖。
 */
export function glassTabsCssr() {
  return c([
    c(':where(.lg-tabs)', {
      position: 'relative',
      isolation: 'isolate',
      display: 'inline-flex',
      gap: '4px',
      padding: '4px',
      backgroundColor: 'var(--lg-track, rgb(0 0 0 / .05))',
    }),
    c(':where(.lg-tabs--horizontal)', {
      alignItems: 'center',
      borderRadius: '999px',
    }),
    c(':where(.lg-tabs--vertical)', {
      flexDirection: 'column',
      alignItems: 'stretch',
    }),
    c(':where(.lg-tabs--vertical.lg-tabs--sm)', {
      borderRadius: '18px',
    }),
    c(':where(.lg-tabs--vertical.lg-tabs--md)', {
      borderRadius: '20px',
    }),
    c(':where(.lg-tabs--vertical.lg-tabs--lg)', {
      borderRadius: '24px',
    }),
    c(':where(.lg-tabs__option)', {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      border: '0',
      borderRadius: '999px',
      background: 'transparent',
      color: 'var(--lg-fg-muted, #737373)',
      fontWeight: '600',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      outline: 'none',
      userSelect: 'none',
      transition: 'color .2s',
    }),
    c(':where(.lg-tabs__option:hover)', {
      color: 'var(--lg-fg, #171717)',
    }),
    c(':where(.lg-tabs__option[aria-checked="true"])', {
      color: 'var(--lg-fg, #171717)',
    }),
    // 镜片清透移动时，选中标签按未选中颜色绘制，才能在玻璃下读出来
    c(':where(.lg-tabs[data-glass-traveling] .lg-tabs__option[aria-checked="true"])', {
      color: 'var(--lg-fg-muted, #737373)',
    }),
    c(':where(.lg-tabs[data-glass-moving] .lg-tabs__option)', {
      transition: 'none',
    }),
    c(':where(.lg-tabs__option:focus-visible)', {
      outline: '2px solid var(--lg-focus, #3291ff)',
      outlineOffset: '2px',
    }),
    c(':where(.lg-tabs__option svg)', {
      flexShrink: '0',
    }),
    c(':where(.lg-tabs--sm .lg-tabs__option)', {
      height: '28px',
      paddingInline: '12px',
      gap: '6px',
      fontSize: '12px',
    }),
    c(':where(.lg-tabs--sm .lg-tabs__option svg)', {
      width: '14px',
      height: '14px',
    }),
    c(':where(.lg-tabs--md .lg-tabs__option)', {
      height: '32px',
      paddingInline: '14px',
      gap: '6px',
      fontSize: '13px',
    }),
    c(':where(.lg-tabs--md .lg-tabs__option svg)', {
      width: '16px',
      height: '16px',
    }),
    c(':where(.lg-tabs--lg .lg-tabs__option)', {
      height: '40px',
      paddingInline: '16px',
      gap: '8px',
      fontSize: '14px',
    }),
    c(':where(.lg-tabs--lg .lg-tabs__option svg)', {
      width: '16px',
      height: '16px',
    }),
    // 选中项的扁平高亮：背景色就是镜片颜色，圆角就是镜片圆角
    c(':where(.lg-tabs__highlight)', {
      position: 'absolute',
      inset: '0',
      borderRadius: '999px',
      background: 'var(--lg-surface-highlight, #fff)',
    }),
    c(':where(.lg-tabs[data-glass-moving] .lg-tabs__highlight)', {
      opacity: '0',
    }),
    // 磨砂 / hybrid：轨道自己也是一块玻璃（模板里的 `GlassLayer`），CSS 只管那层白
    // （暗色页上是深灰）与兜底背后的迷糊。上游 `bg-white/70 backdrop-blur-md dark:bg-neutral-800/70`。
    c('.lg-tabs--frosted', {
      backgroundColor: 'var(--lg-track-frosted, rgb(255 255 255 / .7))',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    }),
    c(':is(.dark, [data-theme=dark]) .lg-tabs--frosted', {
      backgroundColor: 'var(--lg-track-frosted, rgb(38 38 38 / .7))',
    }),
    // 轨道是玻璃时没有「清透镜片下要不要改色」那套换算：标签一色到底，镜片移动时也不变。
    c('.lg-tabs--frosted .lg-tabs__option', {
      color: 'var(--lg-fg, #171717)',
    }),
    c(':is(.dark, [data-theme=dark]) .lg-tabs--frosted .lg-tabs__option', {
      color: '#fff',
    }),
    // 磨砂轨道上的高亮是那层暗（`bg-black/[0.075]`，暗色页上更深），不是清透镜片的白。
    c('.lg-tabs--frosted .lg-tabs__highlight', {
      background: 'var(--lg-track-highlight, rgb(0 0 0 / .075))',
    }),
    c(':is(.dark, [data-theme=dark]) .lg-tabs--frosted .lg-tabs__highlight', {
      background: 'var(--lg-track-highlight, rgb(0 0 0 / .34))',
    }),
    // 轨道后面压着页面的文字时镜片会给轨道挂上 `data-glass-over-text`：轨道多盖一点，
    // 未选中的标签也压深一档，否则两行字叠在一起读不出来（上游 `COVERED` / `LABEL_OVER_TEXT`）。
    // 轨道自己就是玻璃（frosted / hybrid）时不再盖：那块玻璃本身已经挡住了。
    c(':where(.lg-tabs[data-glass-over-text]:not(.lg-tabs--frosted))', {
      backgroundColor: 'var(--lg-track-over-text, rgb(245 245 245 / .9))',
      backdropFilter: 'blur(3px)',
      WebkitBackdropFilter: 'blur(3px)',
    }),
    c(':is(.dark, [data-theme=dark]) :where(.lg-tabs[data-glass-over-text]:not(.lg-tabs--frosted))', {
      backgroundColor: 'var(--lg-track-over-text, rgb(23 23 23 / .9))',
    }),
    c(':where(.lg-tabs[data-glass-over-text] .lg-tabs__option:not(:hover))', {
      color: 'var(--lg-fg-over-text, #525252)',
    }),
    c(':is(.dark, [data-theme=dark]) :where(.lg-tabs[data-glass-over-text] .lg-tabs__option:not(:hover))', {
      color: 'var(--lg-fg-over-text, #d4d4d4)',
    }),
    c(':where(.lg-tabs__icon)', {
      position: 'relative',
      zIndex: '20',
      display: 'flex',
    }),
    c(':where(.lg-tabs__label)', {
      position: 'relative',
      zIndex: '20',
    }),
    // 每个选项的隐藏 radio，用于随表单提交
    c('.lg-tabs__input', {
      position: 'absolute',
      width: '0',
      height: '0',
      opacity: '0',
      pointerEvents: 'none',
    }),
  ])
}
