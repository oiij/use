import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-toast'

/**
 * 提示条的样式：整块的定位与堆叠几何、一条玻璃的兜底外观（没有 WebGL2 时就是一块磨砂板）、
 * 标题与描述、两个按钮、角落的关闭钮，以及列表头那层没有起边的磨砂。
 *
 * 堆叠用 CSS 变量说话（由 `GlassToaster` 写在行内）：`--lg-toast-i` 是在队列里的序号、
 * `--lg-toast-shift` 是它该往下挪多少 px、`--lg-toast-open` 是 0（一摞）还是 1（一张列表）。
 */
export function glassToastCssr() {
  return c([
    // 区域本身不画东西：提示条是页面之上的表面，它自己在动。
    c('.lg-toaster', {
      position: 'fixed',
      inset: 'auto',
      zIndex: '2147483000',
      display: 'block',
      width: 'min(22.5rem, calc(100vw - 2rem))',
      margin: '0',
      padding: '0',
      border: '0',
      background: 'transparent',
      color: 'inherit',
      overflow: 'visible',
      contain: 'layout',
      WebkitTapHighlightColor: 'transparent',
    }),
    // 一摞提示的容器：高度由脚本写到行内（一摞等于最新那条，展开等于全部加上间隙与头部）。
    c('.lg-toaster__list', {
      position: 'relative',
      display: 'block',
      width: '100%',
      transition: 'height .45s cubic-bezier(.22, 1, .36, 1)',
    }),
    // 一条提示：绝对定位在容器顶上，往下挪多少由 `--lg-toast-shift` 决定，缩放由序号决定。
    c('.lg-toast', {
      position: 'absolute',
      insetInline: '0',
      top: '0',
      zIndex: 'calc(100 - var(--lg-toast-i, 0))',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      boxSizing: 'border-box',
      padding: '12px 12px 12px 16px',
      borderRadius: '22px',
      fontSize: '14px',
      lineHeight: '1.375',
      outline: 'none',
      userSelect: 'none',
      isolation: 'isolate',
      transformOrigin: 'center bottom',
      translate: '0 var(--lg-toast-shift, 0px)',
      scale: 'var(--lg-toast-scale, 1)',
      // 到场那一下走采好点的弹簧；挪位与淡出用普通的曲线。`--lg-toast-wait` 是等页面倾身的那段。
      transition: 'translate .45s cubic-bezier(.22, 1, .36, 1), scale var(--lg-toast-time, .55s) var(--lg-toast-spring, ease-out) var(--lg-toast-wait, 0ms), opacity .25s ease-out var(--lg-toast-wait, 0ms), filter .15s linear',
      // 没有 WebGL2 时的样子：一块磨砂板，文字的浓淡由引擎画上玻璃后接管。
      border: '1px solid rgba(0, 0, 0, 0.08)',
      background: 'rgba(255, 255, 255, var(--lg-toast-tint, 0.6))',
      backdropFilter: 'blur(var(--lg-toast-blur, 10.25px)) saturate(1.5)',
      WebkitBackdropFilter: 'blur(var(--lg-toast-blur, 10.25px)) saturate(1.5)',
      color: '#171717',
    }),
    // 贴在屏幕底边时整摞从底往上长：每条靠容器底站，缩放的支点也跟着翻到顶边。
    c('.lg-toaster[data-side="bottom"] .lg-toast', {
      top: 'auto',
      bottom: '0',
      transformOrigin: 'center top',
    }),
    // 玻璃画上之后按它自己的色调定文字色。
    c('.lg-toast[data-glass-tone="dark"]', { color: '#ffffff', borderColor: 'rgba(255, 255, 255, 0.08)', background: 'rgba(0, 0, 0, var(--lg-toast-tint, 0.6))' }),
    c('.lg-toast[data-glass-tone="light"]', { color: '#171717' }),
    // 玻璃下面那层软影：一块外扩的箱子，盒子自己的阴影不会画进自己的框里。
    c('.lg-toast__shadow', {
      position: 'absolute',
      inset: '0',
      zIndex: '-2',
      borderRadius: 'inherit',
      pointerEvents: 'none',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)',
    }),
    // 内容：高了就裁（一摞里被压住的几条只露最新那条那么高，多出来的内容裁掉）。
    c('.lg-toast__inner', {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      width: '100%',
      height: '100%',
      minWidth: '0',
      overflow: 'hidden',
      borderRadius: 'inherit',
      opacity: '1',
      transition: 'opacity .2s ease-out',
    }),
    // 一摞里被压住的那几条不说话：展开（`data-behind` 摘掉）才露。藏的时候晚 300ms，等新的一条盖上来。
    c('.lg-toast[data-behind] .lg-toast__inner', {
      opacity: '0',
      transitionDelay: '.3s',
    }),
    c('.lg-toast__body', {
      display: 'flex',
      flexDirection: 'column',
      gap: '2px',
      flex: '1',
      minWidth: '0',
      padding: '2px 0',
    }),
    c('.lg-toast__title', {
      fontWeight: '600',
      lineHeight: '1.375',
      overflowWrap: 'break-word',
    }),
    // 上游的次文字允许多行：提示条自己会长高，堆叠跟着重量。
    c('.lg-toast__desc', {
      opacity: '0.7',
      overflowWrap: 'break-word',
    }),
    c('.lg-toast__icon', {
      display: 'grid',
      flexShrink: '0',
      placeItems: 'center',
      width: '20px',
      height: '20px',
    }),
    // 两个按钮：动作是本体色调的软胶囊，关闭是纯文字。
    c('.lg-toast__btn', {
      display: 'inline-flex',
      flexShrink: '0',
      alignItems: 'center',
      justifyContent: 'center',
      height: '32px',
      padding: '0 14px',
      border: '0',
      borderRadius: '9999px',
      fontSize: '13px',
      fontWeight: '600',
      whiteSpace: 'nowrap',
      color: 'inherit',
      background: 'color-mix(in oklab, currentColor 10%, transparent)',
      cursor: 'pointer',
      outline: 'none',
      textDecoration: 'none',
      transition: 'background-color .15s, scale .15s, opacity .15s',
      WebkitTapHighlightColor: 'transparent',
    }),
    c('.lg-toast__btn:hover', { background: 'color-mix(in oklab, currentColor 15%, transparent)' }),
    c('.lg-toast__btn:active', { scale: '0.97' }),
    c('.lg-toast__btn:focus-visible', { outline: '2px solid var(--lg-focus, #3291ff)', outlineOffset: '2px' }),
    c('.lg-toast__btn[aria-busy="true"]', { opacity: '0.6' }),
    c('.lg-toast__btn--plain', { margin: '0 -6px', padding: '0 10px', background: 'transparent', opacity: '0.7' }),
    c('.lg-toast__btn--plain:hover', { background: 'transparent', opacity: '1' }),
    // 角落的关闭钮：指着这条提示、或焦点落在里面时才显形。
    c('.lg-toast__corner', {
      position: 'absolute',
      top: '-6px',
      left: '-6px',
      zIndex: '1',
      display: 'grid',
      placeItems: 'center',
      width: '22px',
      height: '22px',
      padding: '0',
      border: '0',
      borderRadius: '9999px',
      color: '#52525b',
      background: '#ffffff',
      boxShadow: '0 0 0 0.5px rgba(0, 0, 0, 0.12), 0 2px 6px rgba(0, 0, 0, 0.12)',
      cursor: 'pointer',
      opacity: '0',
      outline: 'none',
      transition: 'opacity .15s, scale .15s',
    }),
    c('.lg-toast:hover .lg-toast__corner', { opacity: '1' }),
    c('.lg-toast:focus-within .lg-toast__corner', { opacity: '1' }),
    // 暗色调上角落钮跟着翻：上游是 neutral-800 底、neutral-300 字。
    c('.lg-toast[data-glass-tone="dark"] .lg-toast__corner', {
      color: '#d4d4d4',
      background: '#262626',
      boxShadow: '0 0 0 0.5px rgba(255, 255, 255, 0.2), 0 2px 6px rgba(0, 0, 0, 0.3)',
    }),
    c('.lg-toast[data-glass-tone="dark"] .lg-toast__corner:hover', { color: '#ffffff' }),
    c('.lg-toast__corner:focus-visible', { outline: '2px solid var(--lg-focus, #3291ff)', outlineOffset: '2px' }),
    c('.lg-toast__corner:active', { scale: '0.92' }),
    // 没有指针可悬停（触屏）时一直露着。
    c('@media (hover: none)', [
      c('.lg-toast__corner', { opacity: '1' }),
    ]),
    // 一摞里非最新那几条的角落钮藏起来：它们本来就被遮住。
    c('.lg-toast[data-behind] .lg-toast__corner', { visibility: 'hidden' }),

    // ── 到场与离开（由组件写 `data-entering` / `data-leaving`） ──────────────
    // 离开：文字糊掉、玻璃略微长大再淡出，于是它还没走完，身后的页面已经清晰了。
    c('.lg-toast[data-leaving]', {
      opacity: '0',
      scale: 'calc(var(--lg-toast-scale, 1) * var(--lg-toast-leave-scale, 1.03))',
      filter: 'blur(var(--lg-toast-leave-blur, 10px))',
      pointerEvents: 'none',
      // 走的时候不等页面倾身那一段，立刻就走。
      transition: 'opacity var(--lg-toast-leave, .15s) ease-out, scale var(--lg-toast-leave, .15s) ease-out, filter var(--lg-toast-leave, .15s) linear(.2, .55, .8, .93, 1), translate .3s cubic-bezier(.32, .72, 0, 1)',
    }),
    // 拖走时不要过渡，手跟哪是哪。
    c('.lg-toast[data-swiping]', { transition: 'none' }),
    // 离场时那条的内容一起糊：文字的模糊比玻璃的淡出更早被看见。
    c('.lg-toast[data-leaving] .lg-toast__inner', { opacity: '0', transition: 'opacity .15s ease-out' }),

    // ── 列表头 ────────────────────────────────────────────────────────────
    // 一行 44px：左侧名字、右侧两个玻璃按钮；行的上下各有磨砂，磨砂没有起边。
    c('.lg-toaster__head', {
      position: 'absolute',
      insetInline: '0',
      top: '0',
      zIndex: '200',
      height: '44px',
      transition: 'translate .3s ease-out, opacity .3s ease-out',
    }),
    // 收起时只是淡下去、往列表一侧退 8px，不从布局里拔掉（条数与位置这时才变）。
    c('.lg-toaster__head[data-shown="false"]', { opacity: '0', translate: '0 8px', pointerEvents: 'none' }),
    // 磨砂层：叠几层 backdrop blur，每层比前一层更糊、起边更靠内（遮罩由脚本按屏幕边缘写）。
    c('.lg-toaster__haze', {
      position: 'absolute',
      pointerEvents: 'none',
    }),
    c('.lg-toaster__haze-layer', {
      position: 'absolute',
      inset: '0',
    }),
    c('.lg-toaster__row', {
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      height: '100%',
      padding: '0 6px 0 16px',
    }),
    c('.lg-toaster__name', {
      flex: '1',
      minWidth: '0',
      overflow: 'hidden',
      fontSize: '15px',
      fontWeight: '600',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    }),
    // 名字跟着提示条玻璃的色调走：深色玻璃上白字，浅色玻璃上深字。
    c('.lg-toaster:has(.lg-toast[data-glass-tone="dark"]) .lg-toaster__name', { color: '#ffffff' }),
    c('.lg-toaster:has(.lg-toast[data-glass-tone="light"]) .lg-toaster__name', { color: '#171717' }),
    // 读屏播报的那一格：看不见，但它在。
    c('.lg-toaster__live', {
      position: 'absolute',
      width: '1px',
      height: '1px',
      margin: '-1px',
      padding: '0',
      border: '0',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
      whiteSpace: 'nowrap',
    }),

    c('@media (prefers-reduced-motion: reduce)', [
      c('.lg-toast', { transition: 'opacity .2s linear' }),
      c('.lg-toast[data-leaving]', { scale: 'var(--lg-toast-scale, 1)', filter: 'none' }),
      c('.lg-toaster__list', { transition: 'none' }),
      c('.lg-toast__corner:active', { scale: '1' }),
      c('.lg-toast__btn:active', { scale: '1' }),
    ]),
    // 高对比度模式下不要那些半透明的底，直接给实色边。
    c('@media (forced-colors: active)', [
      c('.lg-toast', { border: '1px solid CanvasText', background: 'Canvas', backdropFilter: 'none' }),
      c('.lg-toast__corner', { border: '1px solid CanvasText' }),
    ]),
  ])
}
