import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-reveal'

/**
 * 图标与词互换时的过渡节奏：320ms，两端都很轻，像通知中心的按钮。
 * 用在同一时间变化的其他属性上（例如内边距）；`GlassReveal` 自身已经内置。
 *
 * @example
 * ```vue
 * <GlassButtonGroupItem class="transition-[padding]" reveal="归档">
 *   <GlassIcon name="plus" />
 * </GlassButtonGroupItem>
 * ```
 */
export const GLASS_REVEAL = 'duration-[320ms] ease-[cubic-bezier(0.4,0,0.6,1)] motion-reduce:transition-none'

/**
 * `GlassReveal` 的结构与过渡。
 * 尺寸与过渡用 `:where()` 降低优先级，使用方仍可覆盖。
 */
export function glassRevealCssr() {
  return c([
    c('.lg-reveal', {
      display: 'inline-flex',
      alignItems: 'center',
      interpolateSize: 'numeric-only',
    }),
    // 词与图标叠化互换：两者占同一格，容器宽度跟随测量结果
    c('.lg-reveal--swap', {
      position: 'relative',
      display: 'grid',
      overflow: 'hidden',
      transition: 'width .32s cubic-bezier(.4,0,.6,1)',
    }),
    // 图标保持原位，词在右侧展开
    c('.lg-reveal__word', {
      display: 'block',
      overflow: 'hidden',
      transition: 'width .32s cubic-bezier(.4,0,.6,1), opacity .32s cubic-bezier(.4,0,.6,1)',
    }),
    c('.lg-reveal__word-inner', {
      display: 'block',
      width: 'max-content',
      // 宽度按完整盒子测量，避免页面缺少全局 border-box 重置时右侧被裁掉
      boxSizing: 'border-box',
      whiteSpace: 'nowrap',
    }),
    // 图标与词之间的间距是词自己的，随它一起展开
    c('.lg-reveal--keep .lg-reveal__word-inner', {
      paddingInlineStart: 'var(--glass-gap, .5em)',
    }),
    c('.lg-reveal__face', {
      gridColumn: '1',
      gridRow: '1',
      transition: 'opacity .32s cubic-bezier(.4,0,.6,1)',
    }),
    c('.lg-reveal__face--unseen', {
      width: '0',
    }),
    c('.lg-reveal__mark', {
      display: 'flex',
      width: 'max-content',
      alignItems: 'center',
      justifySelf: 'start',
    }),
    c('@media (prefers-reduced-motion: reduce)', [
      c('.lg-reveal--swap, .lg-reveal__word, .lg-reveal__face', {
        transition: 'none',
      }),
    ]),
  ])
}
