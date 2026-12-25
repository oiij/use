import type { GlassOptics, GlassSurface } from '../glass-layer/glass-layer-core'

/** 一条 tab bar 上的一个标签页。 */
export type GlassTabBarItem = {
  /** 这一项的值，与 `v-model` 比对 */
  value: string
  /** 文字，图标下面那一行 */
  label: string
  /** 图标字符或 emoji；要用 SVG 就走 `#icon` 插槽 */
  icon?: string
  /** 置灰且不可选，方向键也会跳过它 */
  disabled?: boolean
}

/** `GlassTabBar` 的形状参数。 */
export type GlassTabBarProps = {
  /** 标签页，顺序即排列顺序 */
  items: GlassTabBarItem[]
  /** 选中的项；不传时组件自己记（用 `defaultValue` 定初值） */
  modelValue?: string
  /** 非受控时的初值，默认第一项 */
  defaultValue?: string
  /**
   * 条本身是什么玻璃：`tinted`（默认，按宿主的 CSS 底色画，带光与影）或 `clear`
   * （清透，折射身后的页面）。透镜的玻璃默认随它：`tinted` → `frosted`，`clear` → `liquid`
   */
  material?: 'clear' | 'tinted'
  /** 单独指定抬起的那块透镜：`frosted`（乳白，顶光，细边）或 `liquid`（清透，亮边） */
  lens?: 'frosted' | 'liquid'
  /** 条本身用哪套玻璃：`frosted`（默认，磨砂，同上游的条）/ `hybrid` / `clear`（即 `liquid`） */
  surface?: GlassSurface | 'clear'
  /** 条浮在页面之上（默认 `true`）：投影更深 */
  floating?: boolean
  /** 玻璃自身的颜色盖住背后多少，0–1，默认 0.7（对应上游那条 `bg-white/70`） */
  tint?: number
  /** 把背后的画面糊开多少 px，像 CSS `blur()`，默认 12（对应上游那条 `backdrop-blur-md`） */
  blur?: number
  /** 微调玻璃的外观（见 `GlassOptics`） */
  optics?: GlassOptics
  /** 条后面有东西自己会动时设上：玻璃每帧重读页面 */
  live?: boolean
  /** 整排的可访问名称，渲染成 `aria-label`。图标多于文字时尤其要有 */
  label: string
}
