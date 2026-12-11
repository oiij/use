import type { ComputedRef, ShallowRef } from 'vue'
import type { Spring } from './glass/physics'
import type { GlassTokens } from './glass/tokens'
import { computed } from 'vue'
import { roundRect, scaleOptics } from './glass/draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring } from './glass/physics'
import { useGlassCanvas } from './useGlassCanvas'

/** 玻璃盖与盒子统一按 100 单位设计 */
export const GLASS_CAP_BOX = 100
/** 画布在设计单位里的外扩：左右各 40，上方 40，下方 120 */
export const GLASS_CAP_MARGIN = { x: 40, top: 40, bottom: 120 }
/** 玻璃盖相对盒子的溢出倍数 */
export const GLASS_CAP_OVERHANG = 1.2
/** 静止时的弯曲程度，让玻璃始终读作玻璃 */
export const GLASS_CAP_REST_BEND = 0.55

/**
 * 一块玻璃盖在凹陷盒子上、标记画在玻璃下方的结构，Checkbox 与后续的 RadioGroup 共用。
 *
 * @example
 * ```ts
 * const { canvasRef, size, offset } = useGlassCap({
 *   box: () => 22,
 *   radius: () => 30,
 *   on: () => checked.value,
 *   pressed: () => pressed.value,
 *   swell: () => 1.18,
 *   color: () => undefined,
 *   drawMark(ctx, progress, cx, cy, box) { ... },
 * })
 * ```
 *
 * 传入盒子尺寸、圆角、选中/按下状态与标记绘制函数。
 *
 * **Returns** 画布引用、画布尺寸、相对盒子的偏移与主动重绘方法
 */
export function useGlassCap(options: {
  /** 盒子边长（px） */
  box: () => number
  /** 盒子圆角（设计单位，0–50） */
  radius: () => number
  /** 当前是否选中 */
  on: () => boolean
  /** 当前是否按下 */
  pressed: () => boolean
  /** 按下时的镜片放大倍数 */
  swell: () => number
  /** 选中填充色，未提供时使用主题 accent */
  color: () => string | undefined
  /** 是否把画布背后的页面画进折射层，默认开启 */
  backdrop?: () => boolean
  /** 在填充之上绘制对勾、圆点等标记 */
  drawMark: (ctx: CanvasRenderingContext2D, progress: number, cx: number, cy: number, box: number, tokens: GlassTokens) => void
}): {
  canvasRef: ShallowRef<HTMLCanvasElement | null>
  size: ComputedRef<{ width: number, height: number }>
  offset: ComputedRef<{ left: number, top: number }>
  invalidate: () => void
} {
  const unit = computed(() => options.box() / GLASS_CAP_BOX)
  const size = computed(() => ({
    width: (GLASS_CAP_BOX + GLASS_CAP_MARGIN.x * 2) * unit.value,
    height: (GLASS_CAP_BOX + GLASS_CAP_MARGIN.top + GLASS_CAP_MARGIN.bottom) * unit.value,
  }))
  const offset = computed(() => ({
    left: -GLASS_CAP_MARGIN.x * unit.value,
    top: -GLASS_CAP_MARGIN.top * unit.value,
  }))

  const sim: { fill: Spring, press: Spring } = {
    fill: { x: options.on() ? 1 : 0, v: 0 },
    press: { x: 0, v: 0 },
  }

  const { canvasRef, invalidate } = useGlassCanvas(() => ({
    width: size.value.width,
    height: size.value.height,
    unit: unit.value,
    cursorLight: true,
    step(dt, reduced) {
      if (reduced) {
        sim.fill = { x: options.on() ? 1 : 0, v: 0 }
        sim.press = { x: options.pressed() ? 1 : 0, v: 0 }
        return false
      }
      const a = stepSpring(sim.fill, options.on() ? 1 : 0, 18, 1, dt)
      const b = stepSpring(sim.press, options.pressed() ? 1 : 0, PRESS.omega, PRESS.zeta, dt)
      return a || b
    },
    draw(bg, _fg, tokens) {
      const u = unit.value
      const box = options.box()
      const radius = options.radius()
      const swell = options.swell()
      const x = GLASS_CAP_MARGIN.x * u
      const y = GLASS_CAP_MARGIN.top * u
      const r = (radius / GLASS_CAP_BOX) * box
      // 凹陷盒子、选中填充、标记，都画在玻璃下面
      roundRect(bg, x, y, box, box, r)
      bg.fillStyle = tokens.well
      bg.fill()
      const p = saturate(sim.fill.x)
      if (p > 0) {
        bg.save()
        bg.globalAlpha = p
        roundRect(bg, x, y, box, box, r)
        bg.fillStyle = options.color() ?? tokens.accent
        bg.fill()
        options.drawMark(bg, p, x + box / 2, y + box / 2, box, tokens)
        bg.restore()
      }
      const scaled = scaleOptics(sliderOptics, (GLASS_CAP_BOX * GLASS_CAP_OVERHANG * swell) / 120)
      const o = { ...scaled, restRefraction: scaled.refraction * GLASS_CAP_REST_BEND, cornerRadius: radius * GLASS_CAP_OVERHANG * swell }
      const lens = pressedLens(
        sim.press.x,
        { w: GLASS_CAP_BOX * GLASS_CAP_OVERHANG, h: GLASS_CAP_BOX * GLASS_CAP_OVERHANG },
        { w: GLASS_CAP_BOX * GLASS_CAP_OVERHANG * swell, h: GLASS_CAP_BOX * GLASS_CAP_OVERHANG * swell },
        0,
        o,
      )
      lens.radius = radius * (lens.hy / (GLASS_CAP_BOX / 2))
      return {
        ...lens,
        x: GLASS_CAP_MARGIN.x + GLASS_CAP_BOX / 2,
        y: GLASS_CAP_MARGIN.top + GLASS_CAP_BOX / 2,
        stretchX: 1,
        stretchY: 1,
        shiftX: 0,
      }
    },
  }), { backdrop: options.backdrop })

  return { canvasRef, size, offset, invalidate }
}
