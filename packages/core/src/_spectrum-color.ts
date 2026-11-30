import type { SpectrumColor } from './_spectrum-types'

/**
 * 创建频谱填充样式，渐变色会按给定坐标生成线性渐变
 * @param ctx 画布上下文
 * @param color 单色或渐变色
 * @param x0 渐变起点 x
 * @param y0 渐变起点 y
 * @param x1 渐变终点 x
 * @param y1 渐变终点 y
 * @returns 可直接赋给 fillStyle 或 strokeStyle 的样式
 * @example
 * ctx.fillStyle = createSpectrumFillStyle(ctx, '#00FFAA', 0, 100, 0, 0)
 * ctx.fillStyle = createSpectrumFillStyle(ctx, ['#00FFAA', '#0088FF'], 0, 100, 0, 0)
 */
export function createSpectrumFillStyle(
  ctx: CanvasRenderingContext2D,
  color: SpectrumColor,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): CanvasGradient | string {
  if (typeof color === 'string') {
    return color
  }
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1)
  gradient.addColorStop(0, color[0])
  gradient.addColorStop(1, color[1])
  return gradient
}

/**
 * 获取颜色缓存键
 * @param color 单色或渐变色
 * @returns 用于缓存的字符串键
 * @example
 * getSpectrumColorKey(['#00FFAA', '#0088FF']) // '#00FFAA|#0088FF'
 */
export function getSpectrumColorKey(color: SpectrumColor): string {
  return typeof color === 'string' ? color : color.join('|')
}

/**
 * 获取基础色，渐变色取第一个色标
 * @param color 单色或渐变色
 * @returns 单色字符串
 * @example
 * getSpectrumBaseColor(['#00FFAA', '#0088FF']) // '#00FFAA'
 */
export function getSpectrumBaseColor(color: SpectrumColor): string {
  return typeof color === 'string' ? color : color[0]
}
