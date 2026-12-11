import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-dropdown'

/**
 * 下拉菜单：内容宽度、危险操作与分隔线。
 * 条目复用浮层的 `.lg-popup__item`，出场排队由 `--glass-i` 决定。
 */
export function glassDropdownMenuCssr() {
  return c([
    c('.lg-dropdown__content', {
      minWidth: '176px',
    }),
    c('.lg-dropdown__item--destructive', {
      color: '#dc2626',
    }),
    c('.dark .lg-dropdown__item--destructive', {
      color: '#f87171',
    }),
    c('.lg-dropdown__separator', {
      flexShrink: '0',
      height: '1px',
      margin: '4px 14px',
      border: '0',
      backgroundColor: 'currentColor',
      opacity: '0.15',
    }),
  ])
}
