import type { SWEEP, SweepFrom } from '../../sweep'

/** 确认滑块的尺寸 */
export type GlassSlideSize = 'sm' | 'md' | 'lg' | 'xl'

/**
 * 确认滑块的状态。
 *
 * - `idle`：拇指停在起点，可以拖动；
 * - `pending`：拇指已被拖到末端，动作执行中，轨道收进拇指、镂空处换成旋转加载图标；
 * - `success`：保持确认态，玻璃染上填充色，箭头笔画弯成对勾。
 *
 * @example
 * ```ts
 * const state: GlassSlideState = 'pending'
 * ```
 */
export type GlassSlideState = 'idle' | 'pending' | 'success'

/**
 * 确认后整页转场的设置：`action` 作为 `sweepPage` 的 `work`，拖动时页面就已经随拇指倾身。
 *
 * @example
 * ```ts
 * const sweep: GlassSlideSweep = {
 *   change: () => router.push('/sent'),
 *   from: 'center',
 *   colors: ['#18c8ff', '#2f6bff', '#5b3dff', '#19e0c4'],
 * }
 * ```
 */
export type GlassSlideSweep = {
  /**
   * 随波浪翻过页面：一次导航，或一次状态更新（DOM 已在转场内刷新）。它在 View Transitions 回调里执行，
   * 返回或 resolve 时新页面必须已经就位。省略时波浪只是横过当前页面，变化的是滑块自身的成功态。
   */
  change?: () => unknown
  /** 波浪从哪来：屏幕的某条边，或 `center`——从拇指下方开出的光环。默认 `SWEEP.from`。 */
  from?: SweepFrom
  /** 四种自定义颜色（hex），从尾部到前缘；`null` 用内置调色板。默认 `SWEEP.colors`。 */
  colors?: readonly string[] | null
  /** 只对这一枚滑块生效的 `SWEEP` 数字；`from` 与 `colors` 优先于它。 */
  tune?: Partial<typeof SWEEP>
}
