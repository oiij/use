import { c, nB } from '../_utils/cssr-bem'

export const cName = nB('preset-select')

/**
 * PresetSelect 样式
 * 底部区域（footer / footer-extra / 分页器）在弹层里用独立类名排布，
 * 弹层被 teleport，不能依赖组件根节点嵌套
 */
export function presetSelectCssr() {
  return c([
    c(`.${cName}__action`, {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-start',
      gap: '8px',
      width: '100%',
    }),
    c(`.${cName}__pagination`, {
      // footer-extra 靠左、分页器始终贴右
      marginLeft: 'auto',
      flexShrink: '0',
    }),
  ])
}
