# UseECharts

## 功能描述

**UseECharts** 是一个用于集成 ECharts 的 Vue 组合式函数，支持图表配置、暗黑模式切换、响应式调整和事件监听，可用于创建交互式数据可视化图表。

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

## 基本使用

<demo vue="./use-e-charts.vue" title="UseECharts" />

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

注册 ECharts 扩展组件。

#### 参数

| 参数  | 类型                        | 说明         |
| ----- | --------------------------- | ------------ |
| `ext` | `Parameters<typeof use>[0]` | 扩展组件数组 |

## 类型定义

```ts
import type { ECharts, EChartsInitOpts } from 'echarts/core'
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

## 使用示例

### 基础柱状图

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

### 饼图

```vue
<script setup>
import { useECharts } from '@oiij/e-charts'
import { useTemplateRef } from 'vue'

useECharts(useTemplateRef('chart'), {
  chartOption: {
    tooltip: { trigger: 'item' },
    legend: { top: '5%', left: 'center' },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      data: [
        { value: 1048, name: '搜索引擎' },
        { value: 735, name: '直接访问' },
        { value: 580, name: '邮件营销' },
        { value: 484, name: '联盟广告' },
        { value: 300, name: '视频广告' }
      ]
    }]
  }
})
</script>

<template>
  <div ref="chart" style="width: 100%; height: 400px;" />
</template>
```

### 响应式数据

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

const { onUpdated } = useECharts(useTemplateRef('chart'), { chartOption })

onUpdated((option) => {
  console.log('配置更新', option)
})

// 更新数据会自动触发图表更新
function updateData() {
  salesData.value = salesData.value.map(v => v + Math.random() * 100)
}
</script>

<template>
  <button @click="updateData">
    更新数据
  </button>
  <div ref="chart" style="width: 100%; height: 400px;" />
</template>
```

### 暗黑模式

```vue
<script setup>
import { useECharts } from '@oiij/e-charts'
import { ref, useTemplateRef } from 'vue'

const darkMode = ref(false)

const { onRendered } = useECharts(useTemplateRef('chart'), {
  chartOption: { /* ... */ },
  darkMode
})

onRendered((instance) => {
  console.log('图表渲染完成', instance)
})
</script>

<template>
  <button @click="darkMode = !darkMode">
    切换主题
  </button>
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

```vue
<script setup>
import { useECharts } from '@oiij/e-charts'
import { useTemplateRef } from 'vue'

useECharts(useTemplateRef('chart'), {
  chartOption: {
    radar: {
      indicator: [
        { name: '销售', max: 100 },
        { name: '管理', max: 100 },
        { name: '技术', max: 100 },
        { name: '客服', max: 100 },
        { name: '研发', max: 100 }
      ]
    },
    series: [{
      type: 'radar',
      data: [{ value: [80, 90, 70, 85, 95] }]
    }]
  }
})
</script>

<template>
  <div ref="chart" style="width: 100%; height: 400px;" />
</template>
```
