import type { GlassOptics } from '../glass-layer/glass-layer-core'

/**
 * 提示条的玻璃：60% 底色（浅色页上白、深色页上黑）+ 10.25px 磨砂，
 * 与 Dialog 面板、Popup 表面、手风琴同一套取值——提示条是一块表面，不自带光。
 */
export const TOAST_TINT = 0.6
export const TOAST_BLUR = 10.25

/**
 * 提示条的微调：折射贴边、磨砂盖住弯曲、饱和度抬高，
 * 没有自己的光、没有投影（投影由组件单独垫一层，`shadow: 0` 关掉引擎那层）。
 */
export const TOAST_OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0,
  borderWidth: 0.3,
  frostMix: 0.89,
  frostEdge: 1.15,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
}

/** 深色页上的那层：底色换黑、边线换白且默认不画。 */
export const TOAST_DARK = { tintColor: '#000000', borderColor: '#ffffff', borderAlpha: 0 }

/**
 * 提示条飞过一片本身不动的页面：它比自身宽出这么多 px 去拍一张页面的照片，
 * 移动时从这张照片里取，而不是每帧重拍；宽度固定（`fixedWidth`），
 * 手机上一张提示条离屏幕边 16px，画布多出的部分不能越界。
 */
export const TOAST_SLACK = { x: 96, y: 240, fixedWidth: true }

/** 展开成列表时，条与条之间的间隙（px）。 */
export const TOAST_GAP = 10
/** 列表头部的行高（px），以及它连间隙一共占的高度。 */
export const TOAST_ROW = 44
export const TOAST_HEAD = TOAST_ROW + 10

/**
 * 列表头那一行自己不带玻璃：不铺底色、不画边线、不弯曲、不打光、不投影。
 * 它只对背后的页面做磨砂，让列表的名字在任何底上都读得出来；而且这层磨砂没有起边——
 * 它从行的两侧各探出 `x` px、上下各探出 `top` / `bottom` px，
 * 从边缘处的 0 慢慢长到 `peak` 倍的模糊（`rampX` / `rampTop` / `rampBottom` 决定长多快）。
 * 一共 `layers` 层，每层比前一层更糊、起边更靠内，所以模糊是长出来的，
 * 而不是一张糊的页面淡入到一张清晰的页面上；每层糊的是前一层留下的，中间叠起来正好是那个模糊。
 * 最浅的一层不低于 2px：WebKit 画不到两个设备像素的模糊很难看。
 *
 * 朝列表那一侧只探出 16px（上游 40px）：`rampBottom` 是硬边，探到 40px 会把第一条的标题
 * 整块糊掉；头部与第一条之间本来只有 `TOAST_GAP` 的缝。
 */
export const TOAST_HAZE = { x: 40, top: 50, bottom: 16, rampX: 143, rampTop: 120, rampBottom: 0, layers: 4, peak: 2 }

/**
 * 头部磨砂的每一层：多糊、遮罩长什么样。
 *
 * `cut` 是两侧被屏幕边缘切掉多少 px（头部不能探出屏幕，iOS 会把探出去的部分算进页面宽度）。
 *
 * @example
 * ```ts
 * toastHazeLayers(10.25, { left: 0, right: 0 })
 * ```
 */
export function toastHazeLayers(blur: number, cut: { left: number, right: number }) {
  const n = Math.max(1, Math.round(TOAST_HAZE.layers))
  // (1² + 2² + … + n²：第 k 层是第 1 层的 k 倍糊。)
  const squares = (n * (n + 1) * (2 * n + 1)) / 6
  const most = Math.max(0, blur * TOAST_HAZE.peak)
  return Array.from({ length: n }, (_, i) => {
    // 从边缘的 0 到往里一步的满，四个方向各算一遍。
    const at = (length: number, step: number, less = 0) => `${((Math.max(0, length) * step) / n - less).toFixed(1)}px`
    const across = `linear-gradient(to right, transparent ${at(TOAST_HAZE.rampX, i, cut.left)}, #000 ${at(TOAST_HAZE.rampX, i + 1, cut.left)}, #000 calc(100% - ${at(TOAST_HAZE.rampX, i + 1, cut.right)}), transparent calc(100% - ${at(TOAST_HAZE.rampX, i, cut.right)}))`
    const down = `linear-gradient(to bottom, transparent ${at(TOAST_HAZE.rampTop, i)}, #000 ${at(TOAST_HAZE.rampTop, i + 1)}, #000 calc(100% - ${at(TOAST_HAZE.rampBottom, i + 1)}), transparent calc(100% - ${at(TOAST_HAZE.rampBottom, i)}))`
    return { blur: `blur(${((most * (i + 1)) / Math.sqrt(squares)).toFixed(2)}px)`, mask: `${across}, ${down}` }
  })
}

/**
 * 提示条怎么到场：页面先倾身过去一半（`wait` 是这段的占比），
 * 它再从 `from` 倍大小弹到略过一点再落定，同时淡入；落定时页面松开。
 * 弹簧参数与 Dialog 面板一致：mass 1、stiffness 256、damping 19.2（omega 16、zeta 0.6）。
 * `haze` 是页面倾斜处那圈模糊的宽度（px），提示条比别的更宽。
 */
export const TOAST_ARRIVE = { wait: 0.5, from: 0.8, mass: 1, stiffness: 256, damping: 19.2, haze: 40 }

/**
 * 提示条怎么走：`time` 秒内文字糊掉（到 `blur` px），玻璃边长到 `scale` 边淡掉，
 * 于是它还没完全消失，身后的页面就已经清晰可见了。
 */
export const TOAST_LEAVE = { time: 0.15, blur: 10, scale: 1.03 }

/** 提示条显示之后多久页面才开始倾身（ms）：到那时只是路过的一条已经走了。 */
export const TOAST_LEAD = 48

/**
 * 把一条弹簧折成 CSS 的 `linear()` 缓动，以及它采样的时长（秒）：
 * 每 24 步采一次，直到离静止不足五百分之一为止。CSS 自己跑，所以到场不需要一帧脚本。
 *
 * @example
 * ```ts
 * const { time, easing } = springEasing(TOAST_ARRIVE) // time ≈ 0.53, easing 是 linear(...)
 * ```
 */
export function springEasing({ mass, stiffness, damping }: { mass: number, stiffness: number, damping: number }) {
  const omega = Math.sqrt(Math.max(1, stiffness) / Math.max(0.05, mass))
  const zeta = Math.max(0.05, damping / (2 * Math.sqrt(Math.max(1, stiffness) * Math.max(0.05, mass))))
  const time = Math.min(3, Math.max(0.15, Math.log(500) / (Math.min(zeta, 1) * omega)))
  const at = (t: number) => {
    if (zeta < 1) {
      const wd = omega * Math.sqrt(1 - zeta * zeta)
      return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t))
    }
    // 临界阻尼（阻尼更大也按这条画：只是到得更晚）。
    return 1 - Math.exp(-omega * t) * (1 + omega * t)
  }
  const steps = 24
  const points = Array.from({ length: steps + 1 }, (_, i) => (i === steps ? 1 : Number(at((time * i) / steps).toFixed(3))))
  return { time, easing: `linear(${points.join(',')})` }
}
