# @oiij/e-charts

[![NPM version](https://img.shields.io/npm/v/@oiij/e-charts)](https://www.npmjs.com/package/@oiij/e-charts)
[![MIT-license](https://img.shields.io/npm/l/@oiij/e-charts)](https://github.com/oiij/use/blob/main/packages/e-charts/LICENSE)

## 简介

Use ECharts 是基于 Apache ECharts 的 Vue 3 组合式函数封装，提供便捷的图表渲染功能，帮助开发者快速构建数据可视化应用。

## 特点

### 📊 图表丰富

- 📈 内置柱状图、折线图、饼图
- 🔌 支持扩展注册更多图表类型
- ⚙️ 提供丰富的配置选项

### 🔄 响应式设计

- 📐 自动响应容器尺寸变化
- ⏱️ 支持防抖 resize
- 📱 自适应屏幕尺寸

### 🌙 暗黑模式

- 🌓 支持暗黑模式切换
- 🔄 自动重建图表应用主题
- 🎨 支持自定义主题名（`theme` 选项）

### 🔒 类型安全

- 📝 完整的 TypeScript 类型定义
- 💡 提供准确的类型推断和代码提示
- ⚡ 支持 Vue 3 的 Composition API 类型系统

### 🎛️ 灵活控制

- 🧩 `MaybeRefOrGetter` 参数，支持 ref / getter / 普通值
- 🔧 手动模式（`manual`）下可完全掌控生命周期
- 🎯 暴露 `init` / `setOption` / `resize` / `dispose` / `on` / `off`

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/e-charts

# 使用 npm
npm install @oiij/e-charts

# 使用 yarn
yarn add @oiij/e-charts
```

## 依赖

- `vue`: ^3.5.42
- `@vueuse/core`: ^14.4.0
- `echarts`: ^6.1.0

## 示例

### 基础使用

```vue
<script setup>
import { useECharts } from '@oiij/e-charts'
import { useTemplateRef } from 'vue'

useECharts(useTemplateRef('chart'), {
  chartOption: {
    title: { text: '销售数据' },
    xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: [120, 200, 150, 80, 70] }]
  }
})
</script>

<template>
  <div ref="chart" style="width: 100%; height: 400px;" />
</template>
```

### 响应式配置

```vue
<script setup>
import { useECharts } from '@oiij/e-charts'
import { computed, ref, useTemplateRef } from 'vue'

const salesData = ref([120, 200, 150, 80, 70])

const chartOption = computed(() => ({
  title: { text: '销售数据' },
  xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
  yAxis: { type: 'value' },
  series: [{ type: 'bar', data: salesData.value }]
}))

const { onRendered, onUpdated } = useECharts(useTemplateRef('chart'), {
  chartOption
})

onRendered((instance) => {
  console.log('图表渲染完成', instance)
})

onUpdated((option) => {
  console.log('配置更新', option)
})
</script>

<template>
  <div ref="chart" style="width: 100%; height: 400px;" />
</template>
```

### 暗黑模式

```vue
<script setup>
import { useECharts } from '@oiij/e-charts'
import { ref, useTemplateRef } from 'vue'

const darkMode = ref(false)

useECharts(useTemplateRef('chart'), {
  chartOption: { /* ... */ },
  darkMode
})
</script>

<template>
  <button @click="darkMode = !darkMode">
    切换主题
  </button>
  <div ref="chart" style="width: 100%; height: 400px;" />
</template>
```

### 手动模式

```vue
<script setup>
import { useECharts } from '@oiij/e-charts'
import { useTemplateRef } from 'vue'

const { init, setOption, dispose, resize, onRendered, onUpdated } = useECharts(
  useTemplateRef('chart'),
  { manual: true }
)

onRendered((instance) => {
  console.log('图表渲染完成', instance)
})

onMounted(() => {
  init()
  setOption({
    series: [{ type: 'line', data: [1, 2, 3] }]
  })
})

// 组件卸载时自动 dispose，也可以手动调用
</script>

<template>
  <div ref="chart" style="width: 100%; height: 400px;" />
</template>
```

### 注册扩展图表

```ts
import { register } from '@oiij/e-charts'
import { RadarChart, ScatterChart } from 'echarts/charts'

// 注册额外的图表类型
register([RadarChart, ScatterChart])
```

## API

### `useECharts(templateRef, options?)`

使用 ECharts 创建图表。

#### 参数

| 参数          | 类型                                                 | 说明                              |
| ------------- | ---------------------------------------------------- | --------------------------------- |
| `templateRef` | `MaybeRefOrGetter<HTMLElement \| null \| undefined>` | 图表容器，支持 ref / getter / DOM |
| `options`     | `UseEChartsOptions`                                  | 图表配置选项                      |

#### UseEChartsOptions

| 选项          | 类型                                 | 默认值  | 说明                                                      |
| ------------- | ------------------------------------ | ------- | --------------------------------------------------------- |
| `chartOption` | `MaybeRefOrGetter<EChartsOption>`    | -       | ECharts 配置                                              |
| `darkMode`    | `MaybeRefOrGetter<boolean>`          | `false` | 是否开启暗黑模式（`theme` 存在时失效）                    |
| `initOptions` | `EChartsInitOpts`                    | -       | ECharts 初始化选项，透传给 `echarts.init()`               |
| `theme`       | `MaybeRefOrGetter<string \| object>` | -       | 图表主题，透传给 `echarts.init()` 第二个参数              |
| `manual`      | `boolean`                            | `false` | 手动模式，需自行调用 `init()` / `dispose()`               |
| `notMerge`    | `boolean`                            | `false` | `setOption` 时是否替换而非合并                            |
| `lazyUpdate`  | `boolean`                            | `false` | `setOption` 时是否懒更新（仅 `notMerge` 为 false 时生效） |

#### 返回值

| 属性                   | 类型                                                 | 说明                      |
| ---------------------- | ---------------------------------------------------- | ------------------------- |
| `templateRef`          | `MaybeRefOrGetter<HTMLElement \| null \| undefined>` | 图表容器引用（原样返回）  |
| `instanceRef`          | `ShallowRef<ECharts \| null>`                        | ECharts 实例              |
| `init()`               | `() => void`                                         | 初始化图表实例            |
| `setOption(option?)`   | `(option?: EChartsOption) => void`                   | 设置 / 更新图表配置       |
| `resize()`             | `() => void`                                         | 调整图表尺寸              |
| `dispose()`            | `() => void`                                         | 销毁图表实例              |
| `on(event, handler)`   | `ECharts['on']`                                      | 注册 ECharts 原生事件     |
| `off(event, handler?)` | `ECharts['off']`                                     | 取消注册 ECharts 原生事件 |
| `onRendered(callback)` | `(instance: ECharts) => void`                        | 图表渲染完成事件          |
| `onUpdated(callback)`  | `(option: EChartsOption) => void`                    | 配置更新事件              |
| `onResized(callback)`  | `({ width, height }) => void`                        | 容器尺寸变化事件          |
| `onDisposed(callback)` | `() => void`                                         | 图表销毁事件              |

### `register(ext)`

注册 ECharts 扩展组件。模块初始化时会自动安装默认基础模块（`BASE_CHARTS` + `BASE_COMPONENTS` + `BASE_FEATURES` + `BASE_RENDERERS`）。

#### 参数

| 参数  | 类型                        | 说明         |
| ----- | --------------------------- | ------------ |
| `ext` | `Parameters<typeof use>[0]` | 扩展组件数组 |

### `installDefaults()`

重新安装默认基础模块（通常不需要手动调用，模块加载时会自动执行）。

### 常量

| 常量              | 说明                                                                      |
| ----------------- | ------------------------------------------------------------------------- |
| `BASE_CHARTS`     | 基础图表：`BarChart` / `LineChart` / `PieChart`                           |
| `BASE_COMPONENTS` | 基础组件：Title / Legend / Tooltip / Grid / Dataset / Transform / Toolbox |
| `BASE_FEATURES`   | 基础特性：`LabelLayout` / `UniversalTransition`                           |
| `BASE_RENDERERS`  | 基础渲染器：`CanvasRenderer`                                              |

## 类型定义

```ts
import type { ComposeOption, ECharts, EChartsInitOpts } from 'echarts/core'
import type { MaybeRefOrGetter } from 'vue'

export type EChartsOption = ComposeOption<
  | import('echarts/charts').BarSeriesOption
  | import('echarts/charts').LineSeriesOption
  | import('echarts/charts').PieSeriesOption
  | import('echarts/components').TitleComponentOption
  | import('echarts/components').LegendComponentOption
  | import('echarts/components').TooltipComponentOption
  | import('echarts/components').GridComponentOption
  | import('echarts/components').ToolboxComponentOption
  | import('echarts/components').DatasetComponentOption
>

export type UseEChartsOptions = {
  chartOption?: MaybeRefOrGetter<EChartsOption>
  darkMode?: MaybeRefOrGetter<boolean>
  initOptions?: EChartsInitOpts
  theme?: MaybeRefOrGetter<string | object>
  manual?: boolean
  notMerge?: boolean
  lazyUpdate?: boolean
}

export type UseEChartsReturns = {
  templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>
  instanceRef: ShallowRef<ECharts | null>
  init: () => void
  setOption: (option?: EChartsOption) => void
  dispose: () => void
  resize: () => void
  on: ECharts['on']
  off: ECharts['off']
  onRendered: (handler: (instance: ECharts) => void) => void
  onUpdated: (handler: (option: EChartsOption) => void) => void
  onResized: (handler: (payload: { width: number, height: number }) => void) => void
  onDisposed: (handler: () => void) => void
}

export declare function useECharts(
  templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: UseEChartsOptions,
): UseEChartsReturns

export declare function register(ext: Parameters<typeof use>[0]): void
export declare function installDefaults(): void
```

## 在线文档

[在线文档](https://oiij-use.vercel.app/e-charts/e-charts)
