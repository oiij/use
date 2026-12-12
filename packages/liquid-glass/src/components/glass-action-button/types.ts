import type { SWEEP, SweepFrom } from '../../sweep'

/** 玻璃动作按钮尺寸 */
export type GlassActionButtonSize = 'sm' | 'md' | 'lg'

/**
 * 按钮成功时整页转场的设置：动作本身作为 `sweepPage` 的 `work`，`change` 在波浪之后翻页。
 *
 * @example
 * ```ts
 * const sweep: GlassActionSweep = {
 *   change: () => router.push('/published'),
 *   from: 'center',
 *   colors: ['#18c8ff', '#2f6bff', '#5b3dff', '#19e0c4'],
 * }
 * ```
 */
export type GlassActionSweep = {
  /**
   * 随波浪翻过页面：一次导航，或一次状态更新（DOM 已在转场内刷新）。它在 View Transitions 回调里执行，
   * 返回或 resolve 时新页面必须已经就位。省略时波浪只是横过当前页面，变化的是按钮自身的成功态。
   */
  change?: () => unknown
  /** 波浪从哪来：屏幕的某条边，或 `center`——从按钮里开出的光环。默认 `SWEEP.from`。 */
  from?: SweepFrom
  /** 四种自定义颜色（hex），从尾部到前缘；`null` 用内置调色板。默认 `SWEEP.colors`。 */
  colors?: readonly string[] | null
  /** 只对这一枚按钮生效的 `SWEEP` 数字（例如自有调色板）；`from` 与 `colors` 优先于它。 */
  tune?: Partial<typeof SWEEP>
}

/**
 * 动作按钮的状态。
 *
 * - `idle`：箭头作为独立液滴浮在右侧，可再次点击；
 * - `pending`：液滴已并入主体，箭头位置换成旋转的加载图标；
 * - `success`：保持合并，对勾自绘出现，玻璃膨胀一次。
 *
 * @example
 * ```ts
 * const state: GlassActionState = 'pending'
 * ```
 */
export type GlassActionState = 'idle' | 'pending' | 'success'
