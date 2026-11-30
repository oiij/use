/**
 * 频谱采样点（直角坐标）
 * @example
 * const point: SpectrumPoint = { x: 10, y: 20 }
 */
export type SpectrumPoint = {
  x: number
  y: number
}

/**
 * 频谱采样点（极坐标，角度为弧度）
 * @example
 * const point: PolarSpectrumPoint = { angle: Math.PI / 2, radius: 80 }
 */
export type PolarSpectrumPoint = {
  angle: number
  radius: number
}

/**
 * 可写入路径的方法集合，CanvasRenderingContext2D 与 Path2D 均满足该结构
 * @example
 * const path: SpectrumPath = new Path2D()
 */
export type SpectrumPath = {
  moveTo: (x: number, y: number) => void
  lineTo: (x: number, y: number) => void
  quadraticCurveTo: (cpx: number, cpy: number, x: number, y: number) => void
  bezierCurveTo: (cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number) => void
  arc: (x: number, y: number, radius: number, startAngle: number, endAngle: number, counterclockwise?: boolean) => void
  closePath: () => void
}

/** 频率数据的最大值，用于归一化到 0-1 */
const FREQUENCY_MAX = 255

/** 一个完整的圆周角度 */
export const FULL_CIRCLE = Math.PI * 2

/**
 * 将数值限制在指定范围内
 * @param value 原始值
 * @param min 最小值
 * @param max 最大值
 * @returns 限制后的值
 * @example
 * clamp(1.5, 0, 1) // 1
 * clamp(-1, 0, 1) // 0
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * 三次缓入缓出曲线
 * @param t 归一化进度，取值 0-1
 * @returns 缓动后的进度
 * @example
 * easeInOutCubic(0) // 0
 * easeInOutCubic(1) // 1
 */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

/**
 * 将 0-255 的原始频率数据平滑并归一化到目标缓冲（0-1）
 * @param target 目标缓冲，长度需与原始数据一致
 * @param source 原始频率数据
 * @param smoothing 平滑系数 0-1，0 表示直接跟随原始数据，1 表示完全冻结
 * @example
 * const buffer = new Float32Array(frequencyData.length)
 * smoothInto(buffer, frequencyData, 0.5)
 */
export function smoothInto(target: Float32Array, source: ArrayLike<number>, smoothing: number): void {
  const factor = 1 - clamp(smoothing, 0, 1)
  for (let i = 0; i < target.length; i++) {
    const previous = target[i] ?? 0
    const current = (source[i] ?? 0) / FREQUENCY_MAX
    target[i] = previous + factor * (current - previous)
  }
}

/**
 * 按目标长度等距重采样数据，写入目标缓冲
 * @param target 目标缓冲
 * @param source 原始数据
 * @example
 * const target = new Float32Array(32)
 * resampleInto(target, values)
 */
export function resampleInto(target: Float32Array, source: Float32Array): void {
  const count = target.length
  if (count === 0) {
    return
  }
  const step = source.length / count
  for (let i = 0; i < count; i++) {
    target[i] = source[Math.floor(i * step)] ?? 0
  }
}

/**
 * 计算指定长度内可容纳的元素数量
 * @param availableLength 可用长度
 * @param meterSize 单个元素宽度
 * @param spacing 元素间距
 * @returns 可容纳的元素数量
 * @example
 * getMeterCount(100, 8, 2) // 10
 */
export function getMeterCount(availableLength: number, meterSize: number, spacing: number): number {
  const step = meterSize + spacing
  if (step <= 0 || availableLength <= 0) {
    return 0
  }
  return Math.floor(availableLength / step)
}

/**
 * 将极坐标转换为直角坐标
 * @param centerX 圆心 x
 * @param centerY 圆心 y
 * @param radius 半径
 * @param angle 角度（弧度）
 * @returns 直角坐标点
 * @example
 * polarToCartesian(0, 0, 10, 0) // { x: 10, y: 0 }
 */
export function polarToCartesian(centerX: number, centerY: number, radius: number, angle: number): SpectrumPoint {
  return {
    x: centerX + radius * Math.cos(angle),
    y: centerY + radius * Math.sin(angle),
  }
}

/**
 * 向路径写入圆角矩形，仅构建路径，不执行填充或描边
 * @param path 目标路径
 * @param x 左上角 x
 * @param y 左上角 y
 * @param width 宽度
 * @param height 高度
 * @param radius 圆角半径
 * @example
 * const path = new Path2D()
 * traceRoundedRect(path, 0, 0, 8, 40, 4)
 */
export function traceRoundedRect(path: SpectrumPath, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.min(radius, width / 2, height / 2)
  path.moveTo(x + r, y)
  path.lineTo(x + width - r, y)
  path.quadraticCurveTo(x + width, y, x + width, y + r)
  path.lineTo(x + width, y + height - r)
  path.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  path.lineTo(x + r, y + height)
  path.quadraticCurveTo(x, y + height, x, y + height - r)
  path.lineTo(x, y + r)
  path.quadraticCurveTo(x, y, x + r, y)
  path.closePath()
}

/**
 * 使用贝塞尔曲线连接全部采样点，包含首尾点
 * @param path 目标路径
 * @param points 采样点
 * @param smoothness 平滑度 0-1，0 时控制点贴合端点
 * @example
 * const path = new Path2D()
 * traceSmoothCurve(path, points, 0.5)
 */
export function traceSmoothCurve(path: SpectrumPath, points: readonly SpectrumPoint[], smoothness: number): void {
  const first = points[0]
  if (!first) {
    return
  }
  const ratio = clamp(smoothness, 0, 1)
  path.moveTo(first.x, first.y)
  for (let i = 0; i < points.length - 1; i++) {
    const current = points[i]
    const next = points[i + 1]
    if (!current || !next) {
      continue
    }
    const cp1x = current.x + (next.x - current.x) * ratio
    const cp1y = current.y
    const cp2x = next.x - (next.x - current.x) * ratio
    const cp2y = next.y
    path.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, next.x, next.y)
  }
}

/**
 * 在极坐标空间中使用贝塞尔曲线连接全部采样点，包含首尾点
 * @param path 目标路径
 * @param centerX 圆心 x
 * @param centerY 圆心 y
 * @param points 极坐标采样点
 * @param smoothness 平滑度 0-1
 * @example
 * const path = new Path2D()
 * traceSmoothRing(path, 100, 100, polarPoints, 0.5)
 */
export function traceSmoothRing(
  path: SpectrumPath,
  centerX: number,
  centerY: number,
  points: readonly PolarSpectrumPoint[],
  smoothness: number,
): void {
  const first = points[0]
  if (!first) {
    return
  }
  const ratio = clamp(smoothness, 0, 1)
  const start = polarToCartesian(centerX, centerY, first.radius, first.angle)
  path.moveTo(start.x, start.y)
  for (let i = 0; i < points.length - 1; i++) {
    const current = points[i]
    const next = points[i + 1]
    if (!current || !next) {
      continue
    }
    const cp1Angle = current.angle + (next.angle - current.angle) * ratio
    const cp1Radius = current.radius + (next.radius - current.radius) * ratio
    const cp1 = polarToCartesian(centerX, centerY, cp1Radius, cp1Angle)

    const cp2Angle = next.angle - (next.angle - current.angle) * ratio
    const cp2Radius = next.radius - (next.radius - current.radius) * ratio
    const cp2 = polarToCartesian(centerX, centerY, cp2Radius, cp2Angle)

    const end = polarToCartesian(centerX, centerY, next.radius, next.angle)
    path.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, end.x, end.y)
  }
}
