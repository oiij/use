import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-lens'

/**
 * 滑动镜片自己的 canvas：由引擎逐帧写入位置与尺寸，初始为 0。
 */
export function glassLensCssr() {
  return c([
    c('.lg-lens', {
      position: 'absolute',
      zIndex: '30',
      maxWidth: 'none',
      pointerEvents: 'none',
      width: '0',
      height: '0',
    }),
  ])
}
