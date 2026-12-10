import type { GlassOptics } from '../glass-layer/glass-layer-core'
import type { GlassButtonGroupSize } from './types'
import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-group'

/** 尺寸对应的类名 */
export const groupSizeClass: Record<GlassButtonGroupSize, string> = {
  sm: 'lg-group--sm',
  md: 'lg-group--md',
  lg: 'lg-group--lg',
}

const sizes: GlassButtonGroupSize[] = ['sm', 'md', 'lg']

/**
 * 按钮组与组内元素的样式。
 * 圆角、兜底外观用 `:where()` 降低优先级，使用方传入的 `bg-*`、`rounded-*` 仍可覆盖。
 */
export function glassButtonGroupCssr() {
  return c([
    c('.lg-group', {
      display: 'inline-flex',
      flexShrink: '0',
      boxSizing: 'border-box',
      fontWeight: '600',
      whiteSpace: 'nowrap',
      userSelect: 'none',
    }),
    c('.lg-group--horizontal', {
      alignItems: 'center',
    }),
    c('.lg-group--vertical', {
      flexDirection: 'column',
      alignItems: 'stretch',
    }),
    c('.lg-group--bare', {
      gap: '8px',
    }),
    c('.lg-group--bare.lg-group--vertical', {
      alignItems: 'stretch',
    }),
    c('.lg-group--sm', {
      padding: '2px',
    }),
    c('.lg-group--md', {
      padding: '4px',
    }),
    c('.lg-group--lg', {
      padding: '4px',
    }),
    // 默认圆角：横排是胶囊，纵排按尺寸收角
    c(':where(.lg-group--horizontal)', {
      borderRadius: '999px',
    }),
    ...sizes.map(size => c(`:where(.lg-group--vertical.lg-group--${size})`, {
      borderRadius: size === 'sm' ? '16px' : size === 'md' ? '20px' : '24px',
    })),
    // 清透外观的兜底，玻璃绘制后由引擎接管
    c(':where(.lg-group--clear)', {
      border: '1px solid rgb(0 0 0 / 0.1)',
      backgroundColor: 'rgb(255 255 255 / 0.6)',
      color: '#171717',
      boxShadow: '0 1px 2px rgb(0 0 0 / 0.05)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    }),
    c('.dark :where(.lg-group--clear)', {
      borderColor: 'rgb(255 255 255 / 0.15)',
      backgroundColor: 'rgb(255 255 255 / 0.1)',
      color: '#fff',
    }),
    // 着色外观默认白色；使用方的 bg-* 可覆盖
    c(':where(.lg-group--tinted)', {
      backgroundColor: '#fff',
      color: '#171717',
    }),
    c('.lg-group[data-glass-tone="dark"]', {
      color: '#fff',
    }),
    c('.lg-group[data-glass-tone="light"]', {
      color: '#171717',
    }),
    // 组内元素：没有自己的玻璃，只作为按钮躺在组的玻璃里
    c('.lg-group-item', {
      display: 'inline-flex',
      flexShrink: '0',
      alignItems: 'center',
      justifyContent: 'center',
      height: '32px',
      minWidth: '32px',
      padding: '0 14px',
      columnGap: '8px',
      border: '0',
      borderRadius: '999px',
      backgroundColor: 'transparent',
      color: 'inherit',
      fontFamily: 'inherit',
      fontSize: '14px',
      fontWeight: '600',
      lineHeight: '1',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      outline: 'none',
      boxSizing: 'border-box',
      userSelect: 'none',
    }),
    c('.lg-group-item--sm', {
      '--lg-pad': '12px',
      '--lg-gap': '6px',
      'height': '28px',
      'minWidth': '28px',
      'padding': '0 12px',
      'columnGap': '6px',
      'fontSize': '13px',
    }),
    c('.lg-group-item--md', {
      '--lg-pad': '14px',
      '--lg-gap': '8px',
      'height': '32px',
      'minWidth': '32px',
      'padding': '0 14px',
      'columnGap': '8px',
      'fontSize': '14px',
    }),
    c('.lg-group-item--lg', {
      '--lg-pad': '18px',
      '--lg-gap': '8px',
      'height': '40px',
      'minWidth': '40px',
      'padding': '0 18px',
      'columnGap': '8px',
      'fontSize': '15px',
    }),
    c('.lg-group-item--sm svg', {
      width: '14px',
      height: '14px',
    }),
    c('.lg-group-item--md svg', {
      width: '16px',
      height: '16px',
    }),
    c('.lg-group-item--lg svg', {
      width: '18px',
      height: '18px',
    }),
    c('.lg-group-item:focus-visible', {
      outline: '2px solid #3291ff',
      outlineOffset: '2px',
    }),
    c('.lg-group-item:disabled, .lg-group-item[aria-disabled="true"]', {
      pointerEvents: 'none',
      opacity: '0.4',
      cursor: 'not-allowed',
    }),
    // 图标项展开成图标 + 词：宽度、间距与内边距一起过渡
    c('.lg-group-item--reveal', {
      paddingInline: 'calc(var(--lg-pad, 14px) * var(--lg-open, 0))',
      columnGap: 'calc(var(--lg-gap, 8px) * var(--lg-open, 0))',
      transition: 'padding-inline .32s cubic-bezier(.4, 0, .6, 1)',
    }),
    c('.lg-group-item__word', {
      display: 'inline-grid',
      gridTemplateColumns: '0fr',
      overflow: 'hidden',
      opacity: '0',
      transition: 'grid-template-columns .32s cubic-bezier(.4, 0, .6, 1), opacity .32s cubic-bezier(.4, 0, .6, 1)',
    }),
    c('.lg-group-item__word[data-open="true"]', {
      gridTemplateColumns: '1fr',
      opacity: '1',
    }),
    c('.lg-group-item__word-inner', {
      overflow: 'hidden',
      whiteSpace: 'nowrap',
      paddingInlineStart: 'var(--lg-gap, 8px)',
    }),
    c('@media (prefers-reduced-motion: reduce)', [
      c('.lg-group-item--reveal, .lg-group-item__word', {
        transition: 'none',
      }),
    ]),
    // 分隔线
    c('.lg-group-sep', {
      flexShrink: '0',
      backgroundColor: 'currentColor',
      opacity: '0.2',
    }),
    c('.lg-group-sep--horizontal', {
      width: '1px',
      margin: '0 2px',
    }),
    c('.lg-group-sep--horizontal.lg-group-sep--sm', {
      height: '14px',
    }),
    c('.lg-group-sep--horizontal.lg-group-sep--md', {
      height: '16px',
    }),
    c('.lg-group-sep--horizontal.lg-group-sep--lg', {
      height: '20px',
    }),
    c('.lg-group-sep--vertical', {
      height: '1px',
      margin: '2px 10px',
    }),
    // 纯文字单元
    c('.lg-group-text', {
      display: 'inline-flex',
      flexShrink: '0',
      alignItems: 'center',
      justifyContent: 'center',
      height: '32px',
      minWidth: '32px',
      padding: '0 14px',
      fontSize: '14px',
      fontWeight: '500',
      opacity: '0.7',
      whiteSpace: 'nowrap',
    }),
    c('.lg-group-text--sm', {
      height: '28px',
      minWidth: '28px',
      padding: '0 12px',
      fontSize: '13px',
    }),
    c('.lg-group-text--lg', {
      height: '40px',
      minWidth: '40px',
      padding: '0 18px',
      fontSize: '15px',
    }),
  ])
}

/** 纵排时玻璃按一个元素的高度投射阴影。 */
export const stackedOptics: GlassOptics = {
  shadowOffset: 0.35,
  shadowSoftness: 0.35,
}
