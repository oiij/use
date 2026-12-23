import { c, nB } from '../_utils/cssr-bem'

export const cName = nB('copy-button')

/**
 * CopyButton 样式
 * 只在图标切换为对勾时播放一次弹入动画，避免图标尺寸抖动影响按钮布局
 */
export function copyButtonCssr() {
  return c([
    c(`.${cName}__icon`, {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
    }),
    c(`.${cName}__icon--success`, {
      animation: `${cName}-pop 260ms ease-out`,
    }),
    c(`@keyframes ${cName}-pop`, {
      '0%': {
        transform: 'scale(0.4)',
        opacity: 0,
      },
      '100%': {
        transform: 'scale(1)',
        opacity: 1,
      },
    }),
  ])
}
