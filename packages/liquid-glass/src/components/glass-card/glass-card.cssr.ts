import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-card'

/** 默认圆角类，使用方传入 rounded-* 时不会添加 */
export const cardRadiusClass = 'lg-card--round'

const SHADOW = '0 16.5px 36px rgba(0, 0, 0, 0.08), 0 26.4px 55.9px rgba(0, 0, 0, 0.08)'

/**
 * 卡片的基础外观与阴影层。
 * 底色由玻璃引擎通过 `--glass-card-tint` 系列变量绘制。
 */
export function glassCardCssr() {
  return c([
    c(':where(.lg-card)', {
      border: '1px solid transparent',
      color: '#171717',
      backdropFilter: 'blur(var(--glass-card-blur)) saturate(1.5)',
      WebkitBackdropFilter: 'blur(var(--glass-card-blur)) saturate(1.5)',
    }),
    c('.dark :where(.lg-card)', {
      color: '#fff',
    }),
    c('.lg-card--round', {
      borderRadius: '28px',
    }),
    c('.lg-card__shadow', {
      position: 'absolute',
      inset: '0',
      zIndex: '-2',
      borderRadius: 'inherit',
      boxShadow: SHADOW,
      pointerEvents: 'none',
    }),
  ])
}
