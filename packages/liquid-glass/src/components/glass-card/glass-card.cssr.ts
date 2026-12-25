import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-card'

/** 默认圆角类，使用方传入 rounded-* 时不会添加 */
export const cardRadiusClass = 'lg-card--round'

const SHADOW = '0 16.5px 36px rgba(0, 0, 0, 0.08), 0 26.4px 55.9px rgba(0, 0, 0, 0.08)'

/**
 * 卡片的基础外观与阴影层。
 * 底色由玻璃引擎通过 `--glass-card-tint` 系列变量绘制；玻璃画出来之前（首帧、无 WebGL2）
 * 就靠这套 CSS 兜底：浅色页一层白、深色页一层深灰，与上游的 fallback 同值。
 */
export function glassCardCssr() {
  return c([
    c(':where(.lg-card)', {
      border: '1px solid transparent',
      color: 'var(--lg-fg, #171717)',
      backdropFilter: 'blur(var(--glass-card-blur)) saturate(1.5)',
      WebkitBackdropFilter: 'blur(var(--glass-card-blur)) saturate(1.5)',
    }),
    // 暗色页（玻璃还没画、拿不到 data-glass-tone 时）：字色与上游的 `dark:text-white` 一致。
    // 用 `:where` 压住特异度，玻璃写出 `data-glass-tone` 后由引擎那两条规则接管。
    c(':is(.dark, [data-theme=dark]) :where(.lg-card)', {
      color: 'var(--lg-fg, #fff)',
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
    // `hybrid` + `clear` 材质：浅色页用的是磨砂的面（自带投影，这层不画），
    // 深色页换成 `liquid`（要画）。按玻璃实测的色调显隐，还没测出来时先按页面主题。
    c('.lg-card__shadow--tone', {
      display: 'none',
    }),
    c(':is(.dark, [data-theme=dark]) .lg-card__shadow--tone', {
      display: 'block',
    }),
    c('[data-glass-tone=light] > .lg-card__shadow--tone', {
      display: 'none',
    }),
    c('[data-glass-tone=dark] > .lg-card__shadow--tone', {
      display: 'block',
    }),
  ])
}
