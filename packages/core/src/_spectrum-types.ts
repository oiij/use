import { clamp, FULL_CIRCLE } from './_spectrum-math'

/**
 * 频谱颜色，支持单色或两段线性渐变
 * @example
 * const solid: SpectrumColor = '#00FFAA'
 * const gradient: SpectrumColor = ['#00FFAA', '#0088FF']
 */
export type SpectrumColor = string | readonly [string, string]

/**
 * 频谱类型
 * @example
 * const type: SpectrumType = 'circle-line'
 */
export type SpectrumType = 'bar' | 'line' | 'circle-bar' | 'circle-line'

/**
 * 柱状频谱选项
 * @example
 * const options: SpectrumBarOptions = { width: 8, spacing: 2, radius: 4 }
 */
export type SpectrumBarOptions = {
  /**
   * 柱形宽度
   * @default 8
   */
  width?: number
  /**
   * 柱形最小高度
   * @default 8
   */
  minHeight?: number
  /**
   * 柱形间距
   * @default 2
   */
  spacing?: number
  /**
   * 柱形圆角半径
   * @default 4
   */
  radius?: number
}

/**
 * 线性频谱选项
 * @example
 * const options: SpectrumLineOptions = { width: 2, smoothness: 0.6, fill: true }
 */
export type SpectrumLineOptions = {
  /**
   * 线条宽度
   * @default 1
   */
  width?: number
  /**
   * 采样点间距
   * @default 20
   */
  spacing?: number
  /**
   * 平滑度 0-1
   * @default 0.5
   */
  smoothness?: number
  /**
   * 是否填充线条下方区域
   * @default true
   */
  fill?: boolean
}

/**
 * 环形柱状频谱选项
 * @example
 * const options: SpectrumCircleBarOptions = { radius: 80, barRadius: 2 }
 */
export type SpectrumCircleBarOptions = {
  /**
   * 柱形宽度
   * @default 8
   */
  width?: number
  /**
   * 柱形最小高度
   * @default 8
   */
  minHeight?: number
  /**
   * 柱形间距
   * @default 2
   */
  spacing?: number
  /**
   * 基础圆环半径，默认为画布最小边的 30%
   */
  radius?: number
  /**
   * 柱形圆角半径
   * @default 4
   */
  barRadius?: number
  /**
   * 起始角度（弧度）
   * @default 0
   */
  startAngle?: number
  /**
   * 结束角度（弧度）
   * @default Math.PI * 2
   */
  endAngle?: number
}

/**
 * 环形线性频谱选项
 *
 * 起始角与结束角构成完整圆周时，波形首尾自动闭环，末尾一小段与开头做交叉淡化，接缝处半径连续。
 * @example
 * const options: SpectrumCircleLineOptions = { radius: 80, smoothness: 0.7, fill: true }
 */
export type SpectrumCircleLineOptions = {
  /**
   * 线条宽度
   * @default 1
   */
  width?: number
  /**
   * 采样点间距
   * @default 10
   */
  spacing?: number
  /**
   * 基础圆环半径，默认为画布最小边的 30%
   */
  radius?: number
  /**
   * 平滑度 0-1
   * @default 0.5
   */
  smoothness?: number
  /**
   * 是否填充线条与基础圆环之间的区域
   * @default true
   */
  fill?: boolean
  /**
   * 起始角度（弧度）
   * @default 0
   */
  startAngle?: number
  /**
   * 结束角度（弧度）
   * @default Math.PI * 2
   */
  endAngle?: number
}

/**
 * 频谱公共配置
 * @example
 * const common: SpectrumCommonOptions = { color: '#00FFAA', smoothing: 0.4 }
 */
export type SpectrumCommonOptions = {
  /**
   * 颜色，可以是单色字符串或渐变色数组
   * @default '#00FFAA'
   */
  color?: SpectrumColor
  /**
   * 是否绘制阴影
   * @default true
   */
  shadow?: boolean
  /**
   * 数据平滑系数 0-1，0 表示直接跟随原始数据，1 表示最强平滑（仍保留约 2% 的每帧跟随，不会完全静止）
   * @default 0.5
   */
  smoothing?: number
  /**
   * 柱高或线高上限占可用空间的比例
   * @default 0.8
   */
  maxHeightRatio?: number
  /**
   * 是否手动控制渲染，开启后不会自动启动 RAF 循环
   * @default false
   */
  manual?: boolean
}

/**
 * 频谱配置选项，`type` 决定可用的子配置
 * @example
 * const bar: SpectrumOptions = { type: 'bar', color: ['#00FFAA', '#0088FF'] }
 * const line: SpectrumOptions = { type: 'line', lineOptions: { smoothness: 0.7 } }
 */
export type SpectrumOptions = SpectrumCommonOptions & (
  | {
    type?: 'bar'
    barOptions?: SpectrumBarOptions
    lineOptions?: never
    circleBarOptions?: never
    circleLineOptions?: never
  }
  | {
    type: 'line'
    barOptions?: never
    lineOptions?: SpectrumLineOptions
    circleBarOptions?: never
    circleLineOptions?: never
  }
  | {
    type: 'circle-bar'
    barOptions?: never
    lineOptions?: never
    circleBarOptions?: SpectrumCircleBarOptions
    circleLineOptions?: never
  }
  | {
    type: 'circle-line'
    barOptions?: never
    lineOptions?: never
    circleBarOptions?: never
    circleLineOptions?: SpectrumCircleLineOptions
  }
)

/**
 * 归一化后的柱状频谱配置
 * @example
 * const options: ResolvedSpectrumBarOptions = { width: 8, minHeight: 8, spacing: 2, radius: 4 }
 */
export type ResolvedSpectrumBarOptions = {
  width: number
  minHeight: number
  spacing: number
  radius: number
}

/**
 * 归一化后的线性频谱配置
 * @example
 * const options: ResolvedSpectrumLineOptions = { width: 1, spacing: 20, smoothness: 0.5, fill: true }
 */
export type ResolvedSpectrumLineOptions = {
  width: number
  spacing: number
  smoothness: number
  fill: boolean
}

/**
 * 归一化后的环形柱状频谱配置
 * @example
 * const options: ResolvedSpectrumCircleBarOptions = { width: 8, minHeight: 8, spacing: 2, barRadius: 4, startAngle: 0, endAngle: Math.PI * 2 }
 */
export type ResolvedSpectrumCircleBarOptions = {
  width: number
  minHeight: number
  spacing: number
  radius?: number
  barRadius: number
  startAngle: number
  endAngle: number
}

/**
 * 归一化后的环形线性频谱配置
 * @example
 * const options: ResolvedSpectrumCircleLineOptions = { width: 1, spacing: 10, smoothness: 0.5, fill: true, startAngle: 0, endAngle: Math.PI * 2 }
 */
export type ResolvedSpectrumCircleLineOptions = {
  width: number
  spacing: number
  radius?: number
  smoothness: number
  fill: boolean
  startAngle: number
  endAngle: number
}

/**
 * 归一化后的完整频谱配置，渲染器只接收该结构
 * @example
 * const config = resolveSpectrumOptions({ type: 'bar' })
 * config.bar.width // 8
 */
export type ResolvedSpectrumConfig = {
  type: SpectrumType
  color: SpectrumColor
  shadow: boolean
  smoothing: number
  maxHeightRatio: number
  manual: boolean
  bar: ResolvedSpectrumBarOptions
  line: ResolvedSpectrumLineOptions
  circleBar: ResolvedSpectrumCircleBarOptions
  circleLine: ResolvedSpectrumCircleLineOptions
}

const DEFAULT_COLOR = '#00FFAA'

function positiveOrUndefined(value?: number): number | undefined {
  return typeof value === 'number' && value > 0 ? value : undefined
}

/**
 * 合并默认值并校验配置，输出渲染器可直接使用的完整配置
 * @param options 用户配置
 * @returns 归一化后的配置
 * @example
 * const config = resolveSpectrumOptions({
 *   type: 'line',
 *   lineOptions: { spacing: 0 },
 * })
 * config.line.spacing // 1
 */
export function resolveSpectrumOptions(options?: SpectrumOptions): ResolvedSpectrumConfig {
  const opts: SpectrumOptions = options ?? {}
  const {
    type = 'bar',
    color = DEFAULT_COLOR,
    shadow = true,
    smoothing = 0.5,
    maxHeightRatio = 0.8,
    manual = false,
    barOptions,
    lineOptions,
    circleBarOptions,
    circleLineOptions,
  } = opts

  return {
    type,
    color,
    shadow,
    smoothing: clamp(smoothing, 0, 1),
    maxHeightRatio: clamp(maxHeightRatio, 0, 1),
    manual,
    bar: {
      width: Math.max(1, barOptions?.width ?? 8),
      minHeight: Math.max(0, barOptions?.minHeight ?? 8),
      spacing: Math.max(0, barOptions?.spacing ?? 2),
      radius: Math.max(0, barOptions?.radius ?? 4),
    },
    line: {
      width: Math.max(0.1, lineOptions?.width ?? 1),
      spacing: Math.max(1, lineOptions?.spacing ?? 20),
      smoothness: clamp(lineOptions?.smoothness ?? 0.5, 0, 1),
      fill: lineOptions?.fill ?? true,
    },
    circleBar: {
      width: Math.max(1, circleBarOptions?.width ?? 8),
      minHeight: Math.max(0, circleBarOptions?.minHeight ?? 8),
      spacing: Math.max(0, circleBarOptions?.spacing ?? 2),
      radius: positiveOrUndefined(circleBarOptions?.radius),
      barRadius: Math.max(0, circleBarOptions?.barRadius ?? 4),
      startAngle: circleBarOptions?.startAngle ?? 0,
      endAngle: circleBarOptions?.endAngle ?? FULL_CIRCLE,
    },
    circleLine: {
      width: Math.max(0.1, circleLineOptions?.width ?? 1),
      spacing: Math.max(1, circleLineOptions?.spacing ?? 10),
      radius: positiveOrUndefined(circleLineOptions?.radius),
      smoothness: clamp(circleLineOptions?.smoothness ?? 0.5, 0, 1),
      fill: circleLineOptions?.fill ?? true,
      startAngle: circleLineOptions?.startAngle ?? 0,
      endAngle: circleLineOptions?.endAngle ?? FULL_CIRCLE,
    },
  }
}
