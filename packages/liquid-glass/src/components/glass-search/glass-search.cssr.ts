import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-search'

/**
 * 搜索字段、结果面板与末端液滴的样式。
 * 兜底外观用 `:where()` 降低优先级，使用方的 `bg-*`、`text-*` 等类仍可覆盖。
 *
 * 液滴的图标跟着引擎写在按钮上的 `--glass-drop-out` 走：从 0.7 开始显现，
 * 到 0.99 完全清晰，途中从自身中心的 0.4 倍长大，并清掉 7px 的模糊。
 */
export function glassSearchCssr() {
  return c([
    c('.lg-search', {
      position: 'relative',
      flexShrink: '0',
      boxSizing: 'border-box',
      // 字段在页面上占的高度：结果从这块地方往下展开，不推动下面的内容
      height: '48px',
    }),
    c('.lg-search--default-width', {
      width: '20rem',
      maxWidth: '100%',
    }),
    c('.lg-search__host', {
      position: 'absolute',
      inset: '0 0 auto',
      boxSizing: 'border-box',
      // 收起时的高度；展开时由组件逐帧写到内联样式上
      height: '48px',
      borderRadius: '24px',
      fontSize: '16px',
      fontWeight: '500',
      cursor: 'text',
      transition: 'border-radius 320ms cubic-bezier(.2, .9, .25, 1)',
    }),
    // 展开时压在页面内容之上
    c('.lg-search__host--open', {
      zIndex: '20',
    }),
    // 清透外观的兜底，玻璃绘制后由引擎接管
    c(':where(.lg-search__host--clear)', {
      border: '1px solid var(--lg-clear-border, rgb(0 0 0 / .1))',
      backgroundColor: 'var(--lg-field-bg, rgb(255 255 255 / .7))',
      color: 'var(--lg-fg, #171717)',
      boxShadow: '0 1px 2px rgb(0 0 0 / 0.05)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    }),
    // 着色外观取组件上的 bg-*（`class` 落在外层，玻璃宿主继承它的底色）
    c(':where(.lg-search__host--tinted)', {
      backgroundColor: 'inherit',
    }),
    c('.lg-search__host[data-glass-tone="dark"]', {
      color: '#fff',
    }),
    c('.lg-search__host[data-glass-tone="light"]', {
      color: '#171717',
    }),
    // 结果随玻璃一起被切：收起的玻璃从下方盖住它们
    c('.lg-search__clip', {
      position: 'relative',
      zIndex: '1',
      height: '48px',
      overflow: 'hidden',
      borderRadius: 'inherit',
    }),
    // 字段行：高度固定 48px，右侧留白为冒出的液滴让位（时长由组件按快慢注入）
    c('.lg-search__field', {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      boxSizing: 'border-box',
      height: '48px',
      paddingLeft: '16px',
      paddingRight: '14px',
      transitionProperty: 'padding-right',
      transitionTimingFunction: 'cubic-bezier(.2, .8, .2, 1)',
    }),
    c('.lg-search__lens', {
      display: 'flex',
      flexShrink: '0',
      alignItems: 'center',
      opacity: '0.6',
    }),
    c('.lg-search__lens svg', {
      width: '18px',
      height: '18px',
    }),
    // 结果 / 层的图标位
    c('.lg-search__glyph', {
      display: 'grid',
      flexShrink: '0',
      placeItems: 'center',
    }),
    c('.lg-search__glyph svg', {
      width: '20px',
      height: '20px',
    }),
    // 只看这一层：字段里的标签，点一下放开
    c('.lg-search__chosen', {
      display: 'inline-flex',
      flexShrink: '0',
      alignItems: 'center',
      gap: '6px',
      height: '28px',
      padding: '0 10px 0 8px',
      border: '0',
      borderRadius: '999px',
      background: 'color-mix(in oklab, currentColor 10%, transparent)',
      color: 'inherit',
      font: 'inherit',
      fontSize: '13px',
      fontWeight: '500',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      outline: 'none',
      userSelect: 'none',
    }),
    c('.lg-search__chosen:hover', {
      background: 'color-mix(in oklab, currentColor 15%, transparent)',
    }),
    c('.lg-search__chosen .lg-search__glyph svg', {
      width: '14px',
      height: '14px',
    }),
    // 文字区域：占位文案与补全都相对它定位
    c('.lg-search__room', {
      position: 'relative',
      height: '100%',
      minWidth: '0',
      flex: '1',
    }),
    c('.lg-search__input', {
      position: 'relative',
      height: '100%',
      width: '100%',
      padding: '0',
      border: '0',
      background: 'transparent',
      font: 'inherit',
      fontWeight: '500',
      color: 'inherit',
      outline: 'none',
    }),
    // 占位文案由组件自己画（要能流动），原生 placeholder 只留给读屏
    c('.lg-search__input::placeholder', {
      color: 'transparent',
    }),
    c('.lg-search__placeholder', {
      pointerEvents: 'none',
      position: 'absolute',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      overflow: 'hidden',
      color: 'color-mix(in srgb, currentColor 50%, transparent)',
      whiteSpace: 'pre',
    }),
    c('.lg-search__sizer', {
      position: 'absolute',
      visibility: 'hidden',
    }),
    c('.lg-search__marquee', {
      display: 'flex',
      width: 'max-content',
    }),
    c('.lg-search__chunk', {
      paddingRight: '40px',
    }),
    // 补全：输入已经盖住的部分隐形，只留剩下的后缀与来源层
    c('.lg-search__completion', {
      pointerEvents: 'none',
      position: 'absolute',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      overflow: 'hidden',
      fontWeight: '500',
      whiteSpace: 'pre',
    }),
    c('.lg-search__ghost', {
      visibility: 'hidden',
    }),
    c('.lg-search__rest', {
      borderRadius: '5px',
      background: 'color-mix(in oklab, currentColor 15%, transparent)',
    }),
    c('.lg-search__from', {
      overflow: 'hidden',
      fontWeight: '400',
      textOverflow: 'ellipsis',
      opacity: '0.5',
    }),
    // 字段末端：当前最好结果的图标
    c('.lg-search__match', {
      display: 'grid',
      flexShrink: '0',
      placeItems: 'center',
      width: '24px',
      height: '24px',
    }),
    c('.lg-search__match svg', {
      width: '20px',
      height: '20px',
    }),
    c('.lg-search__body', {
      position: 'relative',
    }),
    c('.lg-search__rule', {
      height: '1px',
      margin: '0 16px',
      background: 'color-mix(in oklab, currentColor 10%, transparent)',
    }),
    // 答过的层排成标签，点一下只看这一层
    c('.lg-search__chips', {
      display: 'flex',
      gap: '6px',
      overflowX: 'auto',
      padding: '10px 12px 0',
      scrollbarWidth: 'none',
    }),
    c('.lg-search__chips::-webkit-scrollbar', {
      display: 'none',
    }),
    c('.lg-search__chip', {
      display: 'inline-flex',
      flexShrink: '0',
      alignItems: 'center',
      gap: '6px',
      height: '28px',
      padding: '0 10px 0 8px',
      border: '0',
      borderRadius: '999px',
      background: 'color-mix(in oklab, currentColor 10%, transparent)',
      color: 'inherit',
      font: 'inherit',
      fontSize: '13px',
      fontWeight: '500',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      outline: 'none',
      userSelect: 'none',
    }),
    c('.lg-search__chip:hover', {
      background: 'color-mix(in oklab, currentColor 15%, transparent)',
    }),
    c('.lg-search__chip .lg-search__glyph svg', {
      width: '14px',
      height: '14px',
    }),
    c('.lg-search__chosen:focus-visible, .lg-search__chip:focus-visible', {
      outline: '2px solid var(--lg-focus, #3291ff)',
      outlineOffset: '2px',
    }),
    c('.lg-search__list', {
      margin: '0',
      padding: '6px',
      maxHeight: 'min(20rem, 60vh)',
      overflowY: 'auto',
      overscrollBehavior: 'contain',
      outline: 'none',
    }),
    // 收起时留着的是静态图，不进键盘与读屏
    c('.lg-search__list--idle', {
      pointerEvents: 'none',
    }),
    c('.lg-search__option', {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      minHeight: '44px',
      padding: '6px 10px',
      borderRadius: '16px',
      cursor: 'pointer',
      outline: 'none',
      userSelect: 'none',
    }),
    c('.lg-search__option--active', {
      background: 'color-mix(in oklab, currentColor 10%, transparent)',
    }),
    c('.lg-search__option--disabled', {
      cursor: 'not-allowed',
      opacity: '0.4',
    }),
    c('.lg-search__line', {
      display: 'flex',
      flexDirection: 'column',
      minWidth: '0',
      flex: '1',
    }),
    c('.lg-search__label', {
      overflow: 'hidden',
      fontSize: '15px',
      fontWeight: '500',
      lineHeight: '20px',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    }),
    c('.lg-search__desc', {
      overflow: 'hidden',
      fontSize: '12px',
      lineHeight: '16px',
      opacity: '0.6',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    }),
    c('.lg-search__from-layer', {
      flexShrink: '0',
      paddingRight: '4px',
      fontSize: '12px',
      opacity: '0.5',
    }),
    c('.lg-search__empty', {
      padding: '24px 16px',
      textAlign: 'center',
      fontSize: '14px',
      opacity: '0.6',
    }),
    // 末端液滴：位置由内联样式给出，引擎把它在动画中的偏移、大小与「出来多远」写回变量
    c('.lg-search__drop', {
      position: 'absolute',
      top: '0',
      display: 'grid',
      placeItems: 'center',
      width: '48px',
      height: '48px',
      padding: '0',
      border: '0',
      borderRadius: '999px',
      background: 'transparent',
      color: 'inherit',
      cursor: 'pointer',
      outline: 'none',
    }),
    c('.lg-search__drop:focus-visible', {
      outline: '2px solid var(--lg-focus, #3291ff)',
      outlineOffset: '2px',
    }),
    // 融回主体后不再接指针，图标也随引擎的回吸隐去
    c('.lg-search__drop--melted', {
      pointerEvents: 'none',
    }),
    // 没有玻璃时没人告诉按钮它在哪：不在外面就干脆不显示
    c('.lg-search__host:not([data-glass-ready]) .lg-search__drop--melted', {
      opacity: '0',
    }),
    c('.lg-search__drop-fallback', {
      position: 'absolute',
      inset: '0',
      zIndex: '-1',
      borderRadius: '999px',
      border: '1px solid rgb(0 0 0 / .1)',
      backgroundColor: 'rgb(255 255 255 / .7)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    }),
    c('.lg-search__drop-icon', {
      '--lg-search-focus': 'clamp(0, calc((var(--glass-drop-out, 1) - 0.7) / 0.29), 1)',
      'display': 'grid',
      'placeItems': 'center',
      'opacity': 'var(--lg-search-focus)',
      'scale': 'calc(0.4 + 0.6 * var(--lg-search-focus))',
      'filter': 'blur(calc((1 - var(--lg-search-focus)) * 7px))',
    }),
    c('.lg-search__drop-icon svg', {
      width: '20px',
      height: '20px',
    }),
    // 结果数量的播报，只在读屏里出现
    c('.lg-search__sr', {
      position: 'absolute',
      width: '1px',
      height: '1px',
      margin: '-1px',
      padding: '0',
      border: '0',
      overflow: 'hidden',
      whiteSpace: 'nowrap',
      clipPath: 'inset(50%)',
    }),
    c('@media (prefers-reduced-motion: reduce)', [
      c('.lg-search__field, .lg-search__drop', {
        transition: 'none',
      }),
      c('.lg-search__drop-icon', {
        filter: 'none',
      }),
    ]),
  ])
}
