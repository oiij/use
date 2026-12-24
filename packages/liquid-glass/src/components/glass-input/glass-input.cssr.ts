import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-input'

/**
 * 输入框的结构、尺寸与兜底外观。
 * 兜底样式用 `:where()` 降低优先级，使用方的 `bg-*`、`text-*` 等类仍可覆盖。
 */
export function glassInputCssr() {
  return c([
    c('.lg-input', {
      position: 'relative',
      display: 'inline-flex',
      flexShrink: '0',
      alignItems: 'center',
      gap: '8px',
      boxSizing: 'border-box',
      borderRadius: '999px',
      cursor: 'text',
      fontWeight: '500',
    }),
    c('.lg-input--default-width', {
      width: '18rem',
      maxWidth: '100%',
    }),
    // 手机上保持 16px，避免 iOS 聚焦时放大页面
    c('.lg-input--sm', {
      fontSize: '13px',
    }),
    c('.lg-input--md', {
      fontSize: '14px',
    }),
    c('.lg-input--lg', {
      fontSize: '16px',
    }),
    c('@media (max-width: 639px)', [
      c('.lg-input--sm, .lg-input--md', {
        fontSize: '16px',
      }),
    ]),
    // 清透外观的兜底，玻璃绘制后由引擎接管
    c(':where(.lg-input--clear)', {
      border: '1px solid var(--lg-clear-border, rgb(0 0 0 / .1))',
      backgroundColor: 'var(--lg-field-bg, rgb(255 255 255 / .7))',
      color: 'var(--lg-fg, #171717)',
      boxShadow: '0 1px 2px rgb(0 0 0 / 0.05)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    }),
    // 着色外观使用宿主自己的 bg-*；引擎只能读 solid / none 的边框
    c(':where(.lg-input--tinted)', {
      backgroundColor: 'transparent',
    }),
    c('.lg-input[data-glass-tone="dark"]', {
      color: '#fff',
    }),
    c('.lg-input[data-glass-tone="light"]', {
      color: '#171717',
    }),
    c('.lg-input--disabled', {
      cursor: 'not-allowed',
      opacity: '0.4',
    }),
    // 图标尺寸随输入框尺寸
    c('.lg-input--sm :where(.lg-input__affix svg, .lg-input__cross svg)', {
      width: '14px',
      height: '14px',
    }),
    c('.lg-input--md :where(.lg-input__affix svg, .lg-input__cross svg)', {
      width: '16px',
      height: '16px',
    }),
    c('.lg-input--lg :where(.lg-input__affix svg, .lg-input__cross svg)', {
      width: '18px',
      height: '18px',
    }),
    // 起点 / 终点的附属内容：不参与取值
    c('.lg-input__affix', {
      display: 'flex',
      flexShrink: '0',
      alignItems: 'center',
      whiteSpace: 'nowrap',
      opacity: '0.6',
      userSelect: 'none',
    }),
    c('.lg-input__field', {
      height: '100%',
      minWidth: '0',
      flex: '1',
      padding: '0',
      border: '0',
      background: 'transparent',
      font: 'inherit',
      fontWeight: '500',
      color: 'inherit',
      outline: 'none',
    }),
    c('.lg-input__field::placeholder', {
      fontWeight: '400',
      color: 'color-mix(in srgb, currentColor 50%, transparent)',
    }),
    c('.lg-input__field:disabled', {
      cursor: 'not-allowed',
    }),
    // 文字区域为分离出去的清除按钮让位
    c('.lg-input__room', {
      flexShrink: '0',
      marginLeft: '-8px',
      transition: 'width .3s cubic-bezier(.2, .8, .2, 1)',
    }),
    // 清除按钮：玻璃在宿主末端画出液滴，按钮骑在液滴里
    c('.lg-input__clear', {
      position: 'absolute',
      top: '50%',
      right: '0',
      transform: 'translateY(-50%)',
      display: 'grid',
      placeItems: 'center',
      padding: '0',
      border: '0',
      borderRadius: '999px',
      background: 'transparent',
      color: 'inherit',
      cursor: 'pointer',
      outline: 'none',
    }),
    // 清透玻璃有 1px 描边，按钮外移 1px 让叉号落在液滴中心
    c('.lg-input--clear .lg-input__clear', {
      right: '-1px',
    }),
    c('.lg-input__clear:focus-visible', {
      outline: '2px solid var(--lg-focus, #3291ff)',
      outlineOffset: '2px',
    }),
    c('.lg-input__clear--idle', {
      pointerEvents: 'none',
    }),
    c('.lg-input__cross', {
      display: 'grid',
      placeItems: 'center',
      opacity: '0',
      transform: 'scale(.4)',
      filter: 'blur(6px)',
      transition: 'opacity .15s cubic-bezier(.2, .8, .2, 1), transform .15s cubic-bezier(.2, .8, .2, 1), filter .15s cubic-bezier(.2, .8, .2, 1)',
    }),
    c('.lg-input__cross--in', {
      opacity: '0.7',
      transform: 'scale(1)',
      filter: 'blur(0)',
      transitionDuration: '.3s',
      transitionDelay: '.15s',
    }),
    // 校验提示：浮在输入框下方（绝对定位，不占流），从下面 20px、缩到 90%、带 4px 模糊浮起。
    // 隐藏时只是视觉上移出视线，文字仍在无障碍树上（挂在输入框的 aria-describedby 上）。
    c('.lg-input__error', {
      position: 'absolute',
      top: 'calc(100% + 6px)',
      insetInline: '0',
      zIndex: '20',
      padding: '0 4px',
      fontSize: '12px',
      lineHeight: '16px',
      fontWeight: '500',
      color: 'var(--lg-error, #d92d20)',
      pointerEvents: 'none',
      opacity: '0',
      transform: 'translateY(20px) scale(.9)',
      filter: 'blur(4px)',
      transition: 'opacity .2s cubic-bezier(.34, 1.4, .64, 1), transform .2s cubic-bezier(.34, 1.4, .64, 1), filter .2s cubic-bezier(.34, 1.4, .64, 1)',
    }),
    c('.lg-input__error--shown', {
      opacity: '1',
      transform: 'none',
      filter: 'blur(0)',
    }),
    c('@media (prefers-reduced-motion: reduce)', [
      c('.lg-input__room, .lg-input__cross', {
        transition: 'none',
      }),
      c('.lg-input__cross--in', {
        transform: 'none',
        filter: 'none',
      }),
      c('.lg-input__error', {
        transition: 'none',
        transform: 'none',
        filter: 'none',
      }),
    ]),
  ])
}
