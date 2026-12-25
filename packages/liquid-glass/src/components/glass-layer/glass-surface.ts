// Ported to Vue from liquid-glass by Bilal Abdullah Gürşen (MIT)
// https://github.com/bilalgursen/liquid-glass — the surfaces and their numbers are the original's
// (`glass-surface.tsx`), so the look stays exactly the same.
import type { GlassFace, GlassLens, Rgb } from '../../engine/engine'
import { inject, provide } from 'vue'
import { clamp, lerp } from '../../engine/engine'

/**
 * 一套组件由哪种玻璃构成。只关乎外观：动、键盘响应、用法在三种上都一样。
 *
 * - `liquid`：这套组件自己的玻璃——清透、边缘弯得深、光从侧面来（未指定时的默认，也是 `GlassLayer` 的默认）。
 * - `frosted`：柔和发白的磨砂玻璃——背后被糊掉、色调朝白偏（深色页上朝黑偏），光从正上方来。
 * - `hybrid`：`frosted` 加上边缘更亮的光，光随指针所在的一侧来；背后糊到最边上。深色页上更暗。
 *
 * 组件没说话时用 `hybrid`（`DEFAULT_SURFACE`）；一旦给了 `tint`、`blur` 或 `optics`，它就被当作 `liquid`——那些是那块玻璃自己的。
 */
export type GlassSurface = 'liquid' | 'frosted' | 'hybrid'

/** 磨砂的与清透的玻璃除表面之外怎么调（同 `GlassCard` 上的几个同名 props）。 */
export type GlassLook = {
  /** 磨砂程度，0（背后更透、更利）到 1（更糊、更平）。0.5 是这个材质本来的样子。 */
  amount?: number
  /** 带色的玻璃：任意 CSS 颜色，它的不透明度就是染色的强度。 */
  color?: string
  /** 它会应着背后的东西变（见 adapt），于是落在上面的东西读得清。 */
  adaptive?: boolean
}

/** 没说话时组件的材质。裸的 `GlassLayer` 则是 `liquid`。 */
export const DEFAULT_SURFACE: GlassSurface = 'hybrid'

const SURFACE_KEY = Symbol('lg-surface')

/**
 * 给它里面的每个组件定玻璃，自己说了的除外。
 *
 * @example
 * ```ts
 * provideGlassSurface('frosted')
 * ```
 */
export function provideGlassSurface(surface: GlassSurface): void {
  provide(SURFACE_KEY, surface)
}

/**
 * 最近一层 provider 定的表面；没有 provider 就是 `null`。
 *
 * 既要 provider 的值、又要在「没人说话」时自己挑一个（如 `GlassCard` 的 `frosted`／`liquid`）时用它。
 *
 * 必须在 `setup` 里调用（它依赖 `inject`）。
 *
 * @example
 * ```ts
 * const provided = injectGlassSurface()
 * const surface = props.surface ?? provided ?? 'frosted'
 * ```
 */
export function injectGlassSurface(): GlassSurface | null {
  return inject<GlassSurface | null>(SURFACE_KEY, null)
}

/**
 * 一个组件该用的表面：它自己的，最近一层 provider 的，或者 `otherwise`。
 *
 * 必须在 `setup` 里调用（它依赖 `inject`）。
 *
 * @example
 * ```ts
 * const surface = useGlassSurface(props.surface, 'hybrid')
 * ```
 */
export function useGlassSurface(own?: GlassSurface, otherwise: GlassSurface = 'liquid'): GlassSurface {
  return own ?? injectGlassSurface() ?? otherwise
}

/** 磨砂面从四周吸色的最大半径（CSS px），与引擎里的 `FACE_REACH` 同值：画布要留够这么多，晕才不会在边缘被切成硬边。 */
export const FACE_ROOM = 84

/** 长度都是 CSS px，其余是份额。`lift`、`gain`、`curve` 是面的色调。 */
export const FROSTED = {
  frost: 10,
  light: { gamma: 1.4, lift: 128 / 255, gain: 0.55, curve: 0.06, saturation: 1.2, shine: 0.198, sheen: 0.099, hairline: 0.38, hairlineCap: 0.3 },
  dark: { gamma: 0.8, lift: 30 / 255, gain: 0.83, curve: 0.405, saturation: 1.3, shine: 0.275, sheen: 0.0825, hairline: 0.46, hairlineCap: 0 },
  /** 投影：往下多远、多散、多浓——控件、面板、以及浮起来的玻璃各一套。 */
  shadow: {
    control: { y: 7, sigma: 2.2, alpha: 0.012 },
    panel: { y: 8, sigma: 12, alpha: 0.06 },
    floating: { y: 8, sigma: 24, alpha: 0.12 },
    floatingDark: { y: 8, sigma: 24, alpha: 0.18 },
  },
}

/** `clear` 不是 `frosted` 时的那些：弯多宽（短边的份额）、最多拉多远、颜色分开多少，以及它的光。 */
export const CLEAR = { bezel: 0.36, pull: 1.3, split: 0.22, light: { shine: 0.165, sheen: 0.099, hairline: 0.34, hairlineCap: 0.3 }, dark: { shine: 0.22, sheen: 0.0825, hairline: 0.34, hairlineCap: 0 } }

/**
 * 一个浓颜色要求的字色，不管背后是什么：深色或鲜艳的色上给浅字，浅色上给深字；淡色或两者之间的给 null。
 *
 * @example
 * ```ts
 * labelsOn([0.1, 0.1, 0.12], 1) // 'light'
 * ```
 */
export function labelsOn(color: Rgb, alpha: number): 'light' | 'dark' | null {
  if (alpha < 0.45)
    return null
  const luma = 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2]
  return luma < 0.52 ? 'light' : luma > 0.78 ? 'dark' : null
}

/**
 * 磨砂卡片的外框，给自带外观的玻璃用（Dialog、Select 展开的那种列表）：边上的光与外面那条线。
 *
 * @example
 * ```ts
 * frameOf(true)
 * ```
 */
export function frameOf(dark: boolean, body = 1): NonNullable<GlassLens['frame']> {
  const { shine, sheen, hairline, hairlineCap } = dark ? FROSTED.dark : FROSTED.light
  return { shine, sheen, hairline, hairlineCap, body }
}

/** `hybrid` 在 `frosted` 之上：光跟指针走多少，亮多少。深色页上它的主体在鲜艳颜色上更暗，好让白字读得出（4.5:1）。 */
export const HYBRID = { follow: 1, shine: 1.5, dark: { gain: 0.62, curve: 0.34 } }

/** 长出「面」的三种表面：`liquid` 用的是引擎自己的玻璃，不算面。 */
export type GlassFaceKind = Exclude<GlassSurface, 'liquid'> | 'clear'

/**
 * 这么大一块玻璃的“面”。`amount` 是 `GlassLook.amount`，只对 `frosted` 有效；
 * `floating` 表示它离开页面浮着（标签栏），投影更深。
 *
 * @example
 * ```ts
 * faceOf('frosted', 320, 44, false)
 * faceOf('hybrid', 320, 44, true, true)
 * ```
 */
export function faceOf(surface: GlassFaceKind, width: number, height: number, dark: boolean, floating = false, amount = 0.5): GlassFace {
  const tone = dark ? FROSTED.dark : FROSTED.light
  const shorter = Math.max(1, Math.min(width, height))
  const panel = clamp((shorter - 64) / 96)
  const { control, panel: wide, floating: high, floatingDark } = FROSTED.shadow
  const hybrid = surface === 'hybrid'
  const bare = surface === 'clear'
  // 比它本来的材质更多或更少：磨砂、浅色页上的提亮、它的范围与饱和度。
  const more = surface === 'frosted' ? clamp(amount) - 0.5 : 0
  const range = 1 - (dark ? 0.3 : 0.5) * more
  const made = !more ? tone : { ...tone, lift: dark ? tone.lift : clamp(tone.lift * (1 + 0.5 * more)), gain: tone.gain * range, curve: tone.curve * range, saturation: tone.saturation * (1 - 0.4 * more) }
  return {
    ...made,
    ...(more ? { frost: FROSTED.frost * (1 + 0.8 * more) } : undefined),
    ...(bare ? { frost: 0, lift: 0, gain: 1, curve: 0, saturation: 1, split: CLEAR.split } : undefined),
    ...(hybrid && dark ? HYBRID.dark : undefined),
    shine: tone.shine * (hybrid ? HYBRID.shine : 1),
    ...(bare ? (dark ? CLEAR.dark : CLEAR.light) : undefined),
    dark,
    follow: hybrid && !dark ? HYBRID.follow : undefined,
    // 暗色页上，光交给 kit 自己画（同 `liquid` 的那套代码），face 也不在自己周围画线。
    ...(hybrid && dark ? { kitLight: 0.6, hairline: 0 } : undefined),
    bezel: Math.min(20, shorter * (bare ? CLEAR.bezel : 0.25)),
    pull: Math.min(bare ? CLEAR.pull : 1, 120 / shorter),
    shadow: floating
      ? dark
        ? floatingDark
        : high
      : { y: lerp(control.y, wide.y, panel), sigma: lerp(control.sigma, wide.sigma, panel), alpha: lerp(control.alpha, wide.alpha, panel) },
  }
}
