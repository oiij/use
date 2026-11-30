import type { PolarSpectrumPoint, SpectrumPoint } from './_spectrum-math'
import type { ResolvedSpectrumConfig, SpectrumType } from './_spectrum-types'
import { createSpectrumFillStyle, getSpectrumBaseColor, getSpectrumColorKey } from './_spectrum-color'
import {
  easeInOutCubic,
  FULL_CIRCLE,
  getMeterCount,
  polarToCartesian,
  resampleInto,
  traceRoundedRect,
  traceSmoothCurve,
  traceSmoothRing,
} from './_spectrum-math'

/**
 * 单帧渲染上下文
 * @example
 * const frame: SpectrumFrame = { ctx, width: 300, height: 300 }
 */
export type SpectrumFrame = {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
}

/**
 * 渲染器可复用的缓冲，避免每帧重新分配
 * @example
 * const state = createSpectrumRendererState()
 * spectrumRenderers.bar(frame, values, config, state)
 */
export type SpectrumRendererState = {
  values: Float32Array
  points: SpectrumPoint[]
  polarPoints: PolarSpectrumPoint[]
  styles: Map<string, CanvasGradient | string>
}

/**
 * 频谱渲染器签名
 * @example
 * const renderer: SpectrumRenderer = spectrumRenderers.bar
 * renderer(frame, values, config, state)
 */
export type SpectrumRenderer = (
  frame: SpectrumFrame,
  values: Float32Array,
  config: ResolvedSpectrumConfig,
  state: SpectrumRendererState,
) => void

/** 阴影模糊半径 */
const SHADOW_BLUR = 10
/** 阴影纵向偏移 */
const SHADOW_OFFSET_Y = 5
/** 填充区域透明度 */
const FILL_ALPHA = 0.35
/** 基础圆环使用单色时的透明度 */
const BASE_RING_ALPHA = 0.67
/** 样式缓存上限，超过后整体清空 */
const STYLE_CACHE_LIMIT = 32

function withShadow(ctx: CanvasRenderingContext2D, enabled: boolean, draw: () => void): void {
  if (enabled) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.3)'
    ctx.shadowBlur = SHADOW_BLUR
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = SHADOW_OFFSET_Y
  }
  try {
    draw()
  }
  finally {
    ctx.shadowColor = 'transparent'
    ctx.shadowBlur = 0
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 0
  }
}

function getCachedStyle(
  state: SpectrumRendererState,
  key: string,
  factory: () => CanvasGradient | string,
): CanvasGradient | string {
  const cached = state.styles.get(key)
  if (cached) {
    return cached
  }
  if (state.styles.size >= STYLE_CACHE_LIMIT) {
    state.styles.clear()
  }
  const style = factory()
  state.styles.set(key, style)
  return style
}

function getValues(state: SpectrumRendererState, data: Float32Array, count: number): Float32Array {
  if (count === data.length) {
    return data
  }
  if (state.values.length !== count) {
    state.values = new Float32Array(count)
  }
  resampleInto(state.values, data)
  return state.values
}

function getPoints(state: SpectrumRendererState, count: number): SpectrumPoint[] {
  state.points.length = count
  return state.points
}

function getPolarPoints(state: SpectrumRendererState, count: number): PolarSpectrumPoint[] {
  state.polarPoints.length = count
  return state.polarPoints
}

function isFullCircle(startAngle: number, endAngle: number): boolean {
  return Math.abs(endAngle - startAngle) >= FULL_CIRCLE - 0.001
}

function drawBarSpectrum(frame: SpectrumFrame, data: Float32Array, config: ResolvedSpectrumConfig, state: SpectrumRendererState): void {
  const { ctx, width, height } = frame
  const { width: barWidth, minHeight, spacing, radius } = config.bar
  const count = Math.min(data.length, getMeterCount(width, barWidth, spacing))
  if (count === 0) {
    return
  }
  const values = getValues(state, data, count)
  const key = `bar:${getSpectrumColorKey(config.color)}:${height}`
  const style = getCachedStyle(state, key, () => createSpectrumFillStyle(ctx, config.color, 0, height, 0, 0))

  withShadow(ctx, config.shadow, () => {
    ctx.fillStyle = style
    for (let i = 0; i < count; i++) {
      const value = values[i] ?? 0
      const barHeight = Math.max(minHeight, easeInOutCubic(value) * height * config.maxHeightRatio)
      ctx.beginPath()
      traceRoundedRect(ctx, i * (barWidth + spacing), height - barHeight, barWidth, barHeight, radius)
      ctx.fill()
    }
  })
}

function drawLineSpectrum(frame: SpectrumFrame, data: Float32Array, config: ResolvedSpectrumConfig, state: SpectrumRendererState): void {
  const { ctx, width, height } = frame
  const { width: lineWidth, spacing, smoothness, fill } = config.line
  const count = Math.min(data.length, getMeterCount(width, 0, spacing))
  if (count < 2) {
    return
  }
  const points = getPoints(state, count)
  const step = data.length / count
  for (let i = 0; i < count; i++) {
    const value = data[Math.floor(i * step)] ?? 0
    const y = height - easeInOutCubic(value) * height * config.maxHeightRatio
    const point = points[i]
    if (point) {
      point.x = i * spacing
      point.y = y
    }
    else {
      points[i] = { x: i * spacing, y }
    }
  }

  const strokePath = new Path2D()
  traceSmoothCurve(strokePath, points, smoothness)

  let fillPath: Path2D | null = null
  if (fill) {
    fillPath = new Path2D()
    traceSmoothCurve(fillPath, points, smoothness)
    const first = points[0]
    const last = points[count - 1]
    if (first && last) {
      fillPath.lineTo(last.x, height)
      fillPath.lineTo(first.x, height)
      fillPath.closePath()
    }
  }

  const key = `line:${getSpectrumColorKey(config.color)}:${height}`
  const style = getCachedStyle(state, key, () => createSpectrumFillStyle(ctx, config.color, 0, height, 0, 0))

  ctx.lineWidth = lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  withShadow(ctx, config.shadow, () => {
    if (fillPath) {
      ctx.save()
      ctx.globalAlpha = FILL_ALPHA
      ctx.fillStyle = style
      ctx.fill(fillPath)
      ctx.restore()
    }
    ctx.strokeStyle = style
    ctx.stroke(strokePath)
  })
}

function drawCircleBarSpectrum(frame: SpectrumFrame, data: Float32Array, config: ResolvedSpectrumConfig, state: SpectrumRendererState): void {
  const { ctx, width, height } = frame
  const { width: barWidth, minHeight, spacing, barRadius, startAngle, endAngle } = config.circleBar
  const baseRadius = config.circleBar.radius ?? Math.min(width, height) * 0.3
  const count = Math.min(data.length, getMeterCount(FULL_CIRCLE * baseRadius, barWidth, spacing))
  if (count === 0) {
    return
  }
  const values = getValues(state, data, count)
  const centerX = width / 2
  const centerY = height / 2
  const angleStep = (endAngle - startAngle) / count
  const key = `circle-bar:${getSpectrumColorKey(config.color)}:${centerX}:${centerY}:${baseRadius}`
  const style = getCachedStyle(state, key, () => createSpectrumFillStyle(ctx, config.color, centerX - baseRadius, centerY, centerX + baseRadius, centerY))

  withShadow(ctx, config.shadow, () => {
    ctx.fillStyle = style
    for (let i = 0; i < count; i++) {
      const value = values[i] ?? 0
      const barHeight = Math.max(minHeight, easeInOutCubic(value) * baseRadius * config.maxHeightRatio)
      const angle = startAngle + i * angleStep
      const x = centerX + baseRadius * Math.cos(angle)
      const y = centerY + baseRadius * Math.sin(angle)

      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle + Math.PI / 2)
      ctx.beginPath()
      traceRoundedRect(ctx, -barWidth / 2, -barHeight, barWidth, barHeight, barRadius)
      ctx.fill()
      ctx.restore()
    }
  })
}

function drawCircleLineSpectrum(frame: SpectrumFrame, data: Float32Array, config: ResolvedSpectrumConfig, state: SpectrumRendererState): void {
  const { ctx, width, height } = frame
  const { width: lineWidth, spacing, smoothness, fill, startAngle, endAngle } = config.circleLine
  const baseRadius = config.circleLine.radius ?? Math.min(width, height) * 0.3
  const count = Math.min(data.length, getMeterCount(FULL_CIRCLE * baseRadius, 0, spacing))
  if (count < 2) {
    return
  }
  const centerX = width / 2
  const centerY = height / 2
  const angleStep = (endAngle - startAngle) / count
  const points = getPolarPoints(state, count)
  const step = data.length / count
  for (let i = 0; i < count; i++) {
    const value = data[Math.floor(i * step)] ?? 0
    const radius = baseRadius + easeInOutCubic(value) * baseRadius * config.maxHeightRatio
    const angle = startAngle + i * angleStep
    const point = points[i]
    if (point) {
      point.angle = angle
      point.radius = radius
    }
    else {
      points[i] = { angle, radius }
    }
  }

  const strokePath = new Path2D()
  traceSmoothRing(strokePath, centerX, centerY, points, smoothness)

  let fillPath: Path2D | null = null
  if (fill) {
    fillPath = new Path2D()
    traceSmoothRing(fillPath, centerX, centerY, points, smoothness)
    const lastAngle = startAngle + (count - 1) * angleStep
    if (isFullCircle(startAngle, endAngle)) {
      fillPath.arc(centerX, centerY, baseRadius, lastAngle, startAngle, true)
    }
    else {
      const startPoint = polarToCartesian(centerX, centerY, baseRadius, startAngle)
      fillPath.lineTo(startPoint.x, startPoint.y)
    }
    fillPath.closePath()
  }

  const key = `circle-line:${getSpectrumColorKey(config.color)}:${centerX}:${centerY}:${baseRadius}`
  const style = getCachedStyle(state, key, () => createSpectrumFillStyle(ctx, config.color, centerX - baseRadius, centerY, centerX + baseRadius, centerY))

  ctx.lineWidth = lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  withShadow(ctx, config.shadow, () => {
    if (fillPath) {
      ctx.save()
      ctx.globalAlpha = FILL_ALPHA
      ctx.fillStyle = style
      ctx.fill(fillPath)
      ctx.restore()
    }
    ctx.strokeStyle = style
    ctx.stroke(strokePath)
  })

  ctx.save()
  ctx.globalAlpha = typeof config.color === 'string' ? BASE_RING_ALPHA : 1
  ctx.strokeStyle = getSpectrumBaseColor(config.color)
  ctx.lineWidth = lineWidth
  ctx.beginPath()
  ctx.arc(centerX, centerY, baseRadius, startAngle, endAngle)
  ctx.stroke()
  ctx.restore()
}

/**
 * 创建渲染器可复用的缓冲
 * @returns 渲染状态
 * @example
 * const state = createSpectrumRendererState()
 */
export function createSpectrumRendererState(): SpectrumRendererState {
  return {
    values: new Float32Array(0),
    points: [],
    polarPoints: [],
    styles: new Map(),
  }
}

/**
 * 按频谱类型索引的渲染器集合
 * @example
 * const render = spectrumRenderers['bar']
 * render(frame, values, config, state)
 */
export const spectrumRenderers: Record<SpectrumType, SpectrumRenderer> = {
  'bar': drawBarSpectrum,
  'line': drawLineSpectrum,
  'circle-bar': drawCircleBarSpectrum,
  'circle-line': drawCircleLineSpectrum,
}
