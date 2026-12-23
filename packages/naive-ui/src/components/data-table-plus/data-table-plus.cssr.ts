import { c, cB, cE, nB } from '../_utils/cssr-bem'

export const cName = nB('data-table-plus')

/**
 * DataTablePlus 的基础布局样式
 * 尺寸类硬编码收敛成 CSS 变量，颜色与字号仍由主题注入
 */
export function dataTablePlusCssr() {
  return c([
    cB('data-table-plus', {
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
    }, [
      cE('header', {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        width: '100%',
      }),
      cE('title', {
        display: 'flex',
        alignItems: 'center',
        height: '100%',
        fontSize: 'var(--n-data-table-plus-title-size, 16px)',
        fontWeight: 'var(--n-data-table-plus-title-weight, 500)',
      }),
      cE('search', {
        marginLeft: 'auto',
        width: 'var(--n-data-table-plus-search-width, 280px)',
        flex: 'none',
      }),
      cE('body', {
        flex: '1 1 0%',
        minHeight: '0',
        position: 'relative',
      }),
      cE('table', {
        width: '100%',
        height: '100%',
      }),
      cE('footer', {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }),
      cE('pagination', {
        marginLeft: 'auto',
      }),
    ]),
  ])
}
