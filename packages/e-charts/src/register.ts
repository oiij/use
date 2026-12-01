import { BarChart, LineChart, PieChart } from 'echarts/charts'
import { DatasetComponent, GridComponent, LegendComponent, TitleComponent, ToolboxComponent, TooltipComponent, TransformComponent } from 'echarts/components'
import { use } from 'echarts/core'
import { LabelLayout, UniversalTransition } from 'echarts/features'
import { CanvasRenderer } from 'echarts/renderers'

/**
 * 基础图表
 */
export const BASE_CHARTS = [
  BarChart,
  LineChart,
  PieChart,
]

/**
 * 基础组件
 */
export const BASE_COMPONENTS = [
  TitleComponent,
  LegendComponent,
  TooltipComponent,
  GridComponent,
  DatasetComponent,
  TransformComponent,
  ToolboxComponent,
]

/**
 * 基础特性
 */
export const BASE_FEATURES = [
  LabelLayout,
  UniversalTransition,
]

/**
 * 基础渲染器
 */
export const BASE_RENDERERS = [
  CanvasRenderer,
]

/**
 * 注册 ECharts 扩展（图表、组件、特性、渲染器）
 *
 * @param ext - 扩展数组，支持 `echarts/core` 的 `use()` 接受的任何模块
 *
 * @example
 * ```ts
 * import { register } from '@oiij/e-charts'
 * import { RadarChart } from 'echarts/charts'
 * import { SVGRenderer } from 'echarts/renderers'
 *
 * register([RadarChart, SVGRenderer])
 * ```
 */
export function register(ext: Parameters<typeof use>[0]): void {
  use(ext)
}

/**
 * 安装默认基础模块（图表 + 组件 + 特性 + 渲染器）
 *
 * 默认注册：Bar / Line / Pie + Title / Legend / Tooltip / Grid / Dataset / Transform / Toolbox + LabelLayout / UniversalTransition + CanvasRenderer
 */
export function installDefaults(): void {
  use([
    ...BASE_COMPONENTS,
    ...BASE_FEATURES,
    ...BASE_RENDERERS,
    ...BASE_CHARTS,
  ])
}

// 模块初始化时自动安装默认基础模块
installDefaults()
