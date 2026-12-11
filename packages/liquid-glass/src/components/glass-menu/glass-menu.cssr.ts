import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-menu'

/**
 * 菜单：内容宽度、分组标题、快捷键、勾选标记、分隔线与子菜单卡片。
 * 行复用浮层的 `.lg-popup__item`，子菜单卡片与表面的玻璃参数相同（`SURFACE_CARD`）。
 */
export function glassMenuCssr() {
  return c([
    c('.lg-menu__content', {
      minWidth: '176px',
    }),
    c('.lg-menu__row--destructive', {
      color: '#dc2626',
    }),
    c('.dark .lg-menu__row--destructive', {
      color: '#f87171',
    }),
    c('.lg-menu__group', {
      display: 'flex',
      flexDirection: 'column',
    }),
    c('.lg-menu__label', {
      padding: '8px 14px 4px',
      fontSize: '12px',
      fontWeight: '500',
      opacity: '0.55',
      userSelect: 'none',
    }),
    c('.lg-menu__shortcut', {
      marginLeft: 'auto',
      paddingLeft: '24px',
      fontSize: '13px',
      fontWeight: '400',
      letterSpacing: '0.04em',
      opacity: '0.5',
    }),
    c('.lg-menu__indicator', {
      display: 'inline-flex',
      marginLeft: 'auto',
      paddingLeft: '16px',
    }),
    c('.lg-menu__indicator svg', {
      width: '16px',
      height: '16px',
    }),
    c('.lg-menu__dot', {
      display: 'block',
      width: '8px',
      height: '8px',
      borderRadius: '9999px',
      backgroundColor: 'currentColor',
    }),
    c('.lg-menu__separator', {
      flexShrink: '0',
      height: '1px',
      margin: '4px 14px',
      border: '0',
      backgroundColor: 'currentColor',
      opacity: '0.15',
    }),
    c('.lg-menu__subtrigger[aria-expanded="true"]', {
      backgroundColor: 'rgb(0 0 0 / 8%)',
    }),
    c('.dark .lg-menu__subtrigger[aria-expanded="true"]', {
      backgroundColor: 'rgb(255 255 255 / 12%)',
    }),
    c('.lg-menu__chevron', {
      width: '16px',
      height: '16px',
      flexShrink: '0',
      marginLeft: 'auto',
      opacity: '0.5',
    }),
    c('.lg-menu__subcard', {
      position: 'fixed',
      zIndex: '1100',
      minWidth: '176px',
    }),
    c('.lg-card.lg-menu__subbody', {
      borderRadius: '24px',
    }),
  ])
}
