import { nextTick, ref } from 'vue'

/**
 * 圆形遮罩扩散的原点坐标（视口坐标系，单位 px）
 */
export type ThemeRevealPoint = {
  /** 原点 X 坐标 */
  x: number
  /** 原点 Y 坐标 */
  y: number
}

/**
 * 遮罩过渡动画类型
 * - `reveal`：带高斯模糊的圆形遮罩从原点扩散（默认）
 * - `circle`：硬边圆形从原点扩散，基于 `clip-path`，无额外资源
 * - `fade`：新主题整体淡入
 * - `wipe`：从原点所在侧（左/右）线性擦除展开
 */
export type ThemeRevealType = 'reveal' | 'circle' | 'fade' | 'wipe'

/**
 * 圆形遮罩扩散的原点
 * - `MouseEvent`：以点击位置为原点，键盘触发时为触发元素中心
 * - `Element`：以元素中心为原点
 * - `ThemeRevealPoint`：以指定坐标（视口坐标系）为原点
 * - 省略：以视口中心为原点
 */
export type ThemeRevealOrigin = MouseEvent | Element | ThemeRevealPoint | null | undefined

/**
 * 遮罩过渡效果配置
 */
export type ThemeRevealOptions = {
  /** 动画类型，默认 `reveal` */
  animation?: ThemeRevealType
  /** 动画时长（毫秒），默认 820 */
  duration?: number
  /** 动画缓动函数，默认 `cubic-bezier(0.16, 1, 0.3, 1)` */
  easing?: string
  /** `reveal` 的遮罩边缘模糊程度（SVG 高斯模糊标准差，基准尺寸 100），默认 2 */
  blur?: number
  /** `reveal` 的遮罩最终尺寸相对扩散半径的倍数，默认 2.5 */
  scale?: number
  /** 是否禁用动画，禁用后直接执行回调 */
  disabled?: boolean
}

const BASE_STYLE_ID = 'use-theme-transition-style'
const REVEAL_STYLE_ID = 'use-theme-transition-reveal'
const TRANSITION_CLASS = 'use-theme-transitioning'
const REVEAL_KEYFRAMES = 'use-theme-reveal'

const BASE_STYLE = `
html.${TRANSITION_CLASS}::view-transition-old(root),
html.${TRANSITION_CLASS}::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal !important;
}
html.${TRANSITION_CLASS}::view-transition-old(root) {
  z-index: 1 !important;
}
html.${TRANSITION_CLASS}::view-transition-new(root) {
  z-index: 2 !important;
}
.${TRANSITION_CLASS},
.${TRANSITION_CLASS} * {
  transition: none !important;
}
`

/** 当前是否有遮罩扩散动画正在执行（同一页面共享） */
export const revealRunning = ref(false)

/**
 * 用模糊圆形遮罩扩散的方式执行一次视图过渡
 *
 * 以原点为圆心，用带高斯模糊的圆形 SVG 遮罩从 0 扩散到覆盖整个视口，
 * 遮罩内呈现回调执行后的新状态。不支持 View Transitions、
 * 用户开启「减少动态效果」或传入 `disabled` 时直接执行回调。
 *
 * @param apply 需要在过渡期间执行的状态变更回调
 * @param origin 扩散原点，省略时以视口中心为圆心
 * @param options 动画配置
 * @returns 过渡结束后的 Promise
 */
export async function runThemeReveal(
  apply: () => void | Promise<void>,
  origin?: ThemeRevealOrigin,
  options: ThemeRevealOptions = {},
): Promise<void> {
  const { animation = 'reveal', duration = 820, easing = 'cubic-bezier(0.16, 1, 0.3, 1)', blur = 2, scale = 2.5, disabled = false } = options
  const canAnimate = typeof document !== 'undefined'
    && !disabled
    && !!document.startViewTransition
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!canAnimate) {
    await apply()
    return
  }

  if (revealRunning.value)
    return

  let applied = false
  revealRunning.value = true
  ensureBaseStyle()

  const style = createRevealStyle(animation, resolveOrigin(origin), { blur, duration, easing, scale })
  const root = document.documentElement
  root.classList.add(TRANSITION_CLASS)

  try {
    const transition = document.startViewTransition(async () => {
      await apply()
      applied = true
      await nextTick()
    })

    await transition.ready
    await transition.finished
  }
  catch {
    if (!applied)
      await apply()
  }
  finally {
    style.remove()
    root.classList.remove(TRANSITION_CLASS)
    revealRunning.value = false
  }
}

function ensureBaseStyle(): void {
  if (document.getElementById(BASE_STYLE_ID))
    return

  const style = document.createElement('style')
  style.id = BASE_STYLE_ID
  style.textContent = BASE_STYLE
  document.head.appendChild(style)
}

function elementCenter(element: Element): ThemeRevealPoint {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

function clampToViewport(point: ThemeRevealPoint): ThemeRevealPoint {
  return {
    x: Math.min(Math.max(point.x, 0), window.innerWidth),
    y: Math.min(Math.max(point.y, 0), window.innerHeight),
  }
}

function resolveOrigin(origin?: ThemeRevealOrigin): ThemeRevealPoint {
  if (!origin)
    return clampToViewport({ x: window.innerWidth / 2, y: window.innerHeight / 2 })

  if ('clientX' in origin) {
    const byKeyboard = origin.clientX === 0 && origin.clientY === 0
    if (!byKeyboard)
      return clampToViewport({ x: origin.clientX, y: origin.clientY })

    const target = origin.currentTarget
    return clampToViewport(target instanceof Element
      ? elementCenter(target)
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 })
  }

  if ('x' in origin)
    return clampToViewport({ x: origin.x, y: origin.y })

  return clampToViewport(elementCenter(origin))
}

function createRevealStyle(
  animation: ThemeRevealType,
  point: ThemeRevealPoint,
  options: { blur: number, duration: number, easing: string, scale: number },
): HTMLStyleElement {
  document.getElementById(REVEAL_STYLE_ID)?.remove()

  const { blur, duration, easing, scale } = options
  const { x, y } = point
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  )
  const animationRule = `animation: ${REVEAL_KEYFRAMES} ${duration}ms ${easing} both;`

  let target = ''
  let keyframes = ''

  if (animation === 'fade') {
    target = `${animationRule}
  will-change: opacity;`
    keyframes = `from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }`
  }
  else if (animation === 'circle') {
    target = `${animationRule}
  will-change: clip-path;`
    keyframes = `from {
    clip-path: circle(0px at ${x}px ${y}px);
  }
  to {
    clip-path: circle(${radius}px at ${x}px ${y}px);
  }`
  }
  else if (animation === 'wipe') {
    const inset = x < window.innerWidth / 2 ? '0% 0 0 100%' : '0 100% 0 0%'
    target = `${animationRule}
  will-change: clip-path;`
    keyframes = `from {
    clip-path: inset(${inset});
  }
  to {
    clip-path: inset(0 0 0 0);
  }`
  }
  else {
    const size = scale * radius
    const left = x - size / 2
    const top = y - size / 2
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${blur}" /></filter></defs><circle cx="50" cy="50" r="42" fill="white" filter="url(#blur)" /></svg>`
    const image = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`

    target = `-webkit-mask-image: ${image};
  mask-image: ${image};
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  ${animationRule}
  transform-origin: ${x}px ${y}px;
  will-change: -webkit-mask-size, -webkit-mask-position, mask-size, mask-position;`
    keyframes = `from {
    -webkit-mask-position: ${x}px ${y}px;
    mask-position: ${x}px ${y}px;
    -webkit-mask-size: 0px 0px;
    mask-size: 0px 0px;
  }
  to {
    -webkit-mask-position: ${left}px ${top}px;
    mask-position: ${left}px ${top}px;
    -webkit-mask-size: ${size}px ${size}px;
    mask-size: ${size}px ${size}px;
  }`
  }

  const style = document.createElement('style')
  style.id = REVEAL_STYLE_ID
  style.textContent = `
html.${TRANSITION_CLASS}::view-transition-new(root) {
  ${target}
}
@keyframes ${REVEAL_KEYFRAMES} {
  ${keyframes}
}
`
  document.head.appendChild(style)

  return style
}
