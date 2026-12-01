import { registerAllMarks, registerAnimate, registerAreaChart, registerBarChart, registerBrush, registerCartesianBandAxis, registerCartesianCrossHair, registerCartesianLinearAxis, registerCartesianLogAxis, registerCartesianTimeAxis, registerContinuousLegend, registerCustomMark, registerDataZoom, registerDiscreteLegend, registerDomTooltipHandler, registerLineChart, registerMarkArea, registerMarkLine, registerMarkPoint, registerPieChart, registerPolarBandAxis, registerPolarCrossHair, registerPolarLinearAxis, registerScrollBar, registerTitle, registerTooltip, VChart } from '@visactor/vchart'

/**
 * 基础注册组件（标题、图例、tooltip 等）
 */
export const REGISTER_BASE = [
  registerDiscreteLegend,
  registerContinuousLegend,
  registerCustomMark,
  registerAllMarks,
  registerTitle,
  registerTooltip,
  registerDomTooltipHandler,
]

/**
 * 极坐标系注册组件
 */
export const REGISTER_POLAR = [
  registerPolarLinearAxis,
  registerPolarBandAxis,
  registerPolarCrossHair,
  registerBrush,
  registerDataZoom,
  ...REGISTER_BASE,
]

/**
 * 笛卡尔坐标系注册组件
 */
export const REGISTER_CARTESIAN = [
  registerCartesianLinearAxis,
  registerCartesianBandAxis,
  registerCartesianTimeAxis,
  registerCartesianLogAxis,
  registerCartesianCrossHair,
  registerBrush,
  registerDataZoom,
  registerMarkArea,
  registerMarkLine,
  registerMarkPoint,
  registerScrollBar,
  ...REGISTER_BASE,
]

/**
 * 基础图表
 */
export const BASE_CHARTS = [
  registerLineChart,
  registerAreaChart,
  registerBarChart,
  registerPieChart,
]

/**
 * 注册 VChart 组件
 *
 * @param comps - 组件注册函数数组
 *
 * @example
 * ```ts
 * import { register } from '@oiij/v-charts'
 * import { registerRadarChart } from '@visactor/vchart'
 *
 * register([registerRadarChart])
 * ```
 */
export function register(comps: (() => void)[]): void {
  VChart.useRegisters(comps)
}

/**
 * 安装默认基础模块（笛卡尔坐标系 + 基础图表 + 动画）
 *
 * 默认注册：Line / Area / Bar / Pie + 笛卡尔轴系 + Legend / Title / Tooltip + Animate
 */
export function installDefaults(): void {
  VChart.useRegisters([...REGISTER_CARTESIAN, ...BASE_CHARTS, registerAnimate])
}

// 模块初始化时自动安装默认基础模块
installDefaults()
