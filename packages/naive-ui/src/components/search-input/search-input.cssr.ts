import { c, nB } from '../_utils/cssr-bem'

export const cName = nB('search-input')

/**
 * SearchInput 样式
 * 前缀搜索图标的尺寸统一在这里声明，避免模板内联
 */
export function searchInputCssr() {
  return c([
    c(`.${cName}__icon`, {
      width: '18px',
      height: '18px',
    }),
  ])
}
