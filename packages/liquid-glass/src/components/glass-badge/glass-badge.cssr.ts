import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-badge'

/**
 * 徽标的结构与兜底外观。
 * 尺寸与底色用 `:where()` 降低优先级，使用方的 `bg-*`、`w-*` 等类仍可覆盖。
 */
export function glassBadgeCssr() {
  return c([
    c('.lg-badge', {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      overflow: 'visible',
      pointerEvents: 'none',
      verticalAlign: 'middle',
    }),
    c(':where(.lg-badge)', {
      width: '64px',
      height: '22px',
      borderRadius: '999px',
      backgroundColor: '#3291ff',
      color: '#fff',
      fontSize: '12px',
      fontWeight: '600',
      lineHeight: '1',
      letterSpacing: '-0.01em',
    }),
    c('.lg-badge__canvas', {
      position: 'absolute',
      width: '0',
      height: '0',
      maxWidth: 'none',
      pointerEvents: 'none',
    }),
    c('.lg-badge__sr', {
      position: 'absolute',
      width: '1px',
      height: '1px',
      padding: '0',
      margin: '-1px',
      overflow: 'hidden',
      clip: 'rect(0, 0, 0, 0)',
      whiteSpace: 'nowrap',
      border: '0',
    }),
    // 玻璃绘制前与不支持 WebGL2 时的滚动文字
    c('.lg-badge__fallback', {
      display: 'flex',
      width: '100%',
      overflow: 'hidden',
      WebkitMaskImage: 'linear-gradient(to right, transparent, #000 18%, #000 82%, transparent)',
      maskImage: 'linear-gradient(to right, transparent, #000 18%, #000 82%, transparent)',
    }),
    c('.lg-badge__marquee', {
      display: 'flex',
      width: 'max-content',
      flexShrink: '0',
      alignItems: 'center',
    }),
    c('.lg-badge__unit', {
      display: 'flex',
      alignItems: 'center',
    }),
    c('.lg-badge__label', {
      padding: '0 4px',
    }),
    c('.lg-badge__dot', {
      width: '4px',
      height: '4px',
      backgroundColor: 'currentColor',
    }),
    c('.lg-badge__still', {
      display: 'none',
      width: '100%',
      textAlign: 'center',
    }),
    c('@media (prefers-reduced-motion: reduce)', [
      c('.lg-badge__fallback', {
        display: 'none',
      }),
      c('.lg-badge__still', {
        display: 'block',
      }),
    ]),
  ])
}
