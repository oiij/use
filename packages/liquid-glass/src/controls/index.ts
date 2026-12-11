/**
 * 控件专用玻璃渲染器（内部基础设施，不从包入口导出）。
 *
 * `glass/` 下的 runtime / physics / draw / tokens 与上游 Lué Studio 逐行一致，
 * 已加入 ESLint ignore；shader 常量被压平过，改动会导致色阶偏差。
 * Vue 侧只需要通过 `useGlassCanvas` 注册 canvas。
 */
export { drawIcon, drawLabel, drawTrack, fontFamily, roundRect, scaleOptics } from './glass/draw'
export { HOVER_X, HOVER_Y, lerp, PRESS, pressedLens, saturate, sliderOptics, stepSpring } from './glass/physics'
export type { GlassOptics as ControlOptics, LensState } from './glass/physics'
export type { GlassViewHandle, GlassViewSpec, GlassViewStats } from './glass/runtime'
export { glassTokens, hexToRgb } from './glass/tokens'
export type { GlassThemeName, GlassTokens } from './glass/tokens'
export { useGlassCanvas } from './useGlassCanvas'
