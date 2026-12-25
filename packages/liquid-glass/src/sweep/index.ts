/**
 * Sweep 整页转场子系统。
 *
 * 用在「页面被要求做某件事、随后变成另一页」的那一个瞬间：页面向波浪来的方向倾身，动作结束时被再推入一次，
 * 一道彩色波浪横过屏幕、沿途弯曲并模糊旧页面，新页面在它背后出现。它是一个瞬间，不是一种习惯：
 * 一处关键跳转用一次，而不是每个链接都播。
 *
 * 条件不满足时整体降级（返回 `false` 且不调用 `change`）：减弱动效、页面处于隐藏、浏览器没有
 * View Transitions 或 WebGL2、已有一次 sweep 正在播放。
 *
 * @example
 * ```ts
 * import { sweepFrom, sweepPage } from '@oiij/liquid-glass'
 *
 * const button = document.querySelector('#sign-in')!
 * sweepPage({
 *   ...sweepFrom(button),
 *   work: fetch('/api/session').then(res => res.json()),
 *   change: () => router.push('/home'),
 * })
 * ```
 */
export type { SweepFrom, SweepLook, SweepOptions, SweepWave } from './glass-sweep'

/**
 * 一次翻转的全部数字：默认值本身，可整份替换，也可用 `SweepOptions.tune` 为单次调用覆盖。
 *
 * - `look`：`wave` 用 WebGL2 画波浪，`band` 是缺少 WebGL2 时的降级色带（不是可选项）；
 * - `from` / `colors`：波浪从哪来、用哪四种颜色（从尾部的深到前缘的浅）；
 * - `gather` / `snap` / `run`：倾身、击入与波浪横过的时长（ms）；
 * - `warm`：页面空闲多久后预先编译着色器（ms，`0` 表示不预热）。
 *
 * @example
 * ```ts
 * import { SWEEP } from '@oiij/liquid-glass'
 *
 * // 让默认波浪慢一点、从左侧来
 * SWEEP.run = 2100
 * SWEEP.from = 'left'
 * ```
 */
export { SWEEP } from './glass-sweep'

/**
 * 播放一次整页转场所需的样式：View Transitions 的图层改为手动摆放（老页面始终在新页面上方、
 * 倾身与波浪各自成层），只在 `html[data-sweep]` 生效，第一次播放时自动注入页面。
 *
 * 一般不用自己插入；需要把样式随 SSR 输出预置时使用。
 *
 * @example
 * ```ts
 * import { SWEEP_CSS } from '@oiij/liquid-glass'
 *
 * const style = document.createElement('style')
 * style.textContent = SWEEP_CSS
 * document.head.append(style)
 * ```
 */
export { SWEEP_CSS } from './glass-sweep'

/**
 * 把页面在一道波浪后翻到新内容。
 *
 * `work` 是页面等待的事情（加载路由、发请求），等待期间页面持续倾身；`change` 负责真正翻页，
 * 它在 View Transitions 回调里执行，最多等 200 ms。`at`（倾身朝的点，CSS px）必填，
 * 通常由 `sweepFrom` 给出。
 *
 * @example
 * ```ts
 * import { sweepPage } from '@oiij/liquid-glass'
 *
 * const played = sweepPage({
 *   at: { x: innerWidth / 2, y: 0 },
 *   from: 'top',
 *   work: loadNextStep(),
 *   change: () => router.replace('/next'),
 * })
 * // false：什么都没播，change 也不会被调用，请按原来的方式翻页
 * if (!played)
 *   router.replace('/next')
 * ```
 *
 * @returns 是否播放了转场；`false` 时 `change` 不会被调用，调用方需要自己翻页。
 */
export { sweepPage } from './glass-sweep'

/**
 * 以某个控件为基准，算出 `sweepPage` 需要的 `at` / `keep` / `under` / `span` / `above` / `from`。
 *
 * `at` 落在波浪来的那条边与该控件对齐的位置（`center` 时就是控件中心）；`keep` 是控件本身
 * （或最近的 `data-sweep-keep` 元素），转场期间对它设 `inert`；`above` 取所有标了
 * `data-sweep-above` 的元素底边，倾身不会越过它。
 *
 * @example
 * ```ts
 * import { sweepFrom, sweepPage } from '@oiij/liquid-glass'
 *
 * const button = event.currentTarget as HTMLElement
 * sweepPage({ ...sweepFrom(button, 'center'), work: save(), change: () => done() })
 * // 透玻璃的按钮不需要在光环里留洞
 * sweepPage({ ...sweepFrom(button, 'center'), under: null, work: save(), change: () => done() })
 * ```
 *
 * @returns 可直接展开进 `sweepPage` 参数的对象。
 */
export { sweepFrom } from './glass-sweep'

/**
 * 在页面空闲时把第一次 sweep 需要的东西提前做好（倾身的上下文、着色器、第一张页面快照），
 * 每个空闲期只做一步，这样首次点击不会在着色器编译上卡住两下。
 *
 * 页面加载后对「将来会被按下」的控件调用一次即可；不调用也能正常播放，只是第一次会边走边建。
 *
 * @example
 * ```ts
 * import { onMounted, onBeforeUnmount } from 'vue'
 * import { warmSweep } from '@oiij/liquid-glass'
 *
 * let stop = () => {}
 * onMounted(() => {
 *   stop = warmSweep(document.querySelector('#sign-in') ?? undefined)
 * })
 * onBeforeUnmount(() => stop())
 * ```
 *
 * @returns 停止预热的函数。
 */
export { warmSweep } from './glass-sweep'

/**
 * 让页面随滑杆被拉动而倾身：拉到轨道末端时倾身 `SWEEP.drag`，提前松手则随拇指退回。
 * 滑杆通过自身的 `data-glass-value`（每一帧的位置，0–100）被读取，没有时退回 `aria-valuenow`；
 * 组件不需要改动。随后的 `sweepPage`
 * 会从滑杆停下的位置接着播，不会从平的页面重新开始。
 *
 * @example
 * ```ts
 * import { onBeforeUnmount, onMounted } from 'vue'
 * import { pullPage } from '@oiij/liquid-glass'
 *
 * let stop = () => {}
 * onMounted(() => {
 *   stop = pullPage(document.querySelector('[role="slider"]')!)
 * })
 * onBeforeUnmount(() => stop())
 *
 * // 确认时从滑杆停下的位置继续：
 * // sweepPage({ ...sweepFrom(slider), work: send(), change: () => router.push('/sent') })
 * ```
 *
 * @returns 停止监听的函数。
 */
export { pullPage } from './glass-sweep'
