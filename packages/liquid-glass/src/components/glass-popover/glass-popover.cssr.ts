import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-popover'

/**
 * 气泡卡片的内容排版：宽度、标题、说明与动作按钮。
 * 玻璃与定位由 GlassPopup 负责，这里只描述内部留白与文字层级。
 */
export function glassPopoverCssr() {
  return c([
    c('.lg-popover__body', {
      display: 'flex',
      width: '288px',
      maxWidth: 'calc(100vw - 16px)',
      flexDirection: 'column',
      gap: '12px',
      padding: '16px',
      fontSize: '15px',
      lineHeight: '1.5',
    }),
    c('.lg-popover__title', {
      margin: '0',
      padding: '0 4px',
      fontSize: '16px',
      fontWeight: '600',
      letterSpacing: '-0.01em',
    }),
    c('.lg-popover__description', {
      margin: '-8px 0 0',
      padding: '0 4px',
      fontSize: '14px',
      lineHeight: '1.6',
      opacity: '0.7',
    }),
    c('.lg-popover__content', {
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
    }),
    c('.lg-popover__action', {
      display: 'flex',
      height: '40px',
      flexShrink: '0',
      alignItems: 'center',
      gap: '8px',
      padding: '0 16px',
      border: '0',
      borderRadius: '9999px',
      backgroundColor: 'color-mix(in srgb, currentColor 10%, transparent)',
      color: 'inherit',
      fontSize: '14px',
      fontWeight: '600',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      userSelect: 'none',
      outline: 'none',
    }),
    c('.lg-popover__action:hover', {
      backgroundColor: 'color-mix(in srgb, currentColor 15%, transparent)',
    }),
    c('.lg-popover__action:focus-visible', {
      outline: '2px solid var(--lg-focus, #3291ff)',
      outlineOffset: '2px',
    }),
    c('.lg-popover__action--solid', {
      backgroundColor: '#171717',
      color: '#fff',
    }),
    c('.lg-popover__action--solid:hover', {
      backgroundColor: '#262626',
    }),
  ])
}
