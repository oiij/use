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
      backgroundColor: 'rgb(0 0 0 / 0.05)',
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
    c(':where(.dark .lg-tabs)', {
      backgroundColor: 'rgb(255 255 255 / 0.08)',
    }),
    c(':where(.lg-tabs__option)', {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      border: '0',
      borderRadius: '999px',
      background: 'transparent',
      color: '#737373',
      fontWeight: '600',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      outline: 'none',
      userSelect: 'none',
      transition: 'color .2s',
    }),
    c(':where(.lg-tabs__option:hover)', {
      color: '#171717',
    }),
    c(':where(.lg-tabs__option[aria-checked="true"])', {
      color: '#171717',
    }),
    c(':where(.dark .lg-tabs__option)', {
      color: '#a3a3a3',
    }),
    c(':where(.dark .lg-tabs__option:hover)', {
      color: '#fff',
    }),
    c(':where(.dark .lg-tabs__option[aria-checked="true"])', {
      color: '#fff',
    }),
    // 镜片清透移动时，选中标签按未选中颜色绘制，才能在玻璃下读出来
    c(':where(.lg-tabs[data-glass-traveling] .lg-tabs__option[aria-checked="true"])', {
      color: '#737373',
    }),
    c(':where(.dark .lg-tabs[data-glass-traveling] .lg-tabs__option[aria-checked="true"])', {
      color: '#a3a3a3',
    }),
    c(':where(.lg-tabs[data-glass-moving] .lg-tabs__option)', {
      transition: 'none',
    }),
    c(':where(.lg-tabs__option:focus-visible)', {
      outline: '2px solid #3291ff',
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
      background: '#fff',
    }),
    c(':where(.dark .lg-tabs__highlight)', {
      background: '#404040',
    }),
    c(':where(.lg-tabs[data-glass-moving] .lg-tabs__highlight)', {
      opacity: '0',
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
