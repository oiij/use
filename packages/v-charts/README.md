# @oiij/v-charts

[![NPM version](https://img.shields.io/npm/v/@oiij/v-charts)](https://www.npmjs.com/package/@oiij/v-charts)
[![MIT-license](https://img.shields.io/npm/l/@oiij/v-charts)](https://github.com/oiij/use/blob/main/packages/v-charts/LICENSE)

## 简介

Use VCharts 是基于 VisActor VChart 的 Vue 3 组合式函数封装，提供便捷的图表渲染功能，帮助开发者快速构建数据可视化应用。

## 特点

### 📊 图表丰富

- 📈 内置折线图、面积图、柱状图、饼图
- 🔌 支持扩展注册更多图表类型
- ⚙️ 提供丰富的配置选项

### 🔄 响应式设计

- 📐 自动响应容器尺寸变化
- ⏱️ 支持防抖 resize
- 📱 自适应屏幕尺寸

### 🌙 暗黑模式

- 🌓 支持暗黑模式切换
- 🔄 自动重建图表应用主题
- 🎨 支持任意 `theme` 名称或自定义 `ITheme` 对象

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
pnpm add @oiij/v-charts

# 使用 npm
npm install @oiij/v-charts

# 使用 yarn
yarn add @oiij/v-charts
```

## 依赖

- `vue`: ^3.5.42
- `@vueuse/core`: ^14.4.0
- `@visactor/vchart`: ^2.1.6

## 示例

### 基础使用

```vue
<script setup>
import { useVCharts } from '@oiij/v-charts'
import { useTemplateRef } from 'vue'

useVCharts(useTemplateRef('chart'), {
  chartOption: {
    type: 'bar',
    data: [
      { month: 'Jan', value: 120 },
      { month: 'Feb', value: 200 },
      { month: 'Mar', value: 150 },
    ],
    xField: 'month',
    yField: 'value'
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
import { useVCharts } from '@oiij/v-charts'
import { computed, ref, useTemplateRef } from 'vue'

const salesData = ref([
  { month: 'Jan', value: 120 },
  { month: 'Feb', value: 200 },
])

const chartOption = computed(() => ({
  type: 'bar',
  data: [{ id: 'data', values: salesData.value }],
  xField: 'month',
  yField: 'value'
}))

const { onUpdated } = useVCharts(useTemplateRef('chart'), { chartOption })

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
import { useVCharts } from '@oiij/v-charts'
import { ref, useTemplateRef } from 'vue'

const darkMode = ref(false)

useVCharts(useTemplateRef('chart'), {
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
import { useVCharts } from '@oiij/v-charts'
import { onMounted, useTemplateRef } from 'vue'

const { init, setOption, dispose, resize, onRendered, onUpdated } = useVCharts(
  useTemplateRef('chart'),
  { manual: true }
)

onRendered((instance) => {
  console.log('图表渲染完成', instance)
})

onMounted(() => {
  init()
  setOption({
    type: 'line',
    data: [
      {
        id: 'data',
        values: [
          { x: 'A', y: 10 },
          { x: 'B', y: 20 },
        ],
      },
    ],
    xField: 'x',
    yField: 'y',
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
import { register } from '@oiij/v-charts'
import { registerGaugeChart, registerRadarChart } from '@visactor/vchart'

// 注册额外的图表类型
register([registerRadarChart, registerGaugeChart])
```

## API

### `useVCharts(templateRef, options?)`

使用 VChart 创建图表。

#### 参数

| 参数          | 类型                                                 | 说明                              |
| ------------- | ---------------------------------------------------- | --------------------------------- |
| `templateRef` | `MaybeRefOrGetter<HTMLElement \| null \| undefined>` | 图表容器，支持 ref / getter / DOM |
| `options`     | `UseVChartsOptions`                                  | 图表配置选项                      |

#### UseVChartsOptions

| 选项          | 类型                                 | 默认值  | 说明                                        |
| ------------- | ------------------------------------ | ------- | ------------------------------------------- |
| `chartOption` | `MaybeRefOrGetter<ISpec>`            | -       | VChart Spec                                 |
| `darkMode`    | `MaybeRefOrGetter<boolean>`          | `false` | 是否开启暗黑模式（`theme` 存在时失效）      |
| `initOptions` | `IInitOption`                        | -       | VChart 初始化选项，透传给 `new VChart()`    |
| `theme`       | `MaybeRefOrGetter<string \| object>` | -       | 图表主题（内置名称或自定义 `ITheme`）       |
| `manual`      | `boolean`                            | `false` | 手动模式，需自行调用 `init()` / `dispose()` |
| `forceMerge`  | `boolean`                            | `false` | `updateSpecSync` 时是否强制合并而非替换     |

#### 返回值

| 属性                   | 类型                                                 | 说明                                    |
| ---------------------- | ---------------------------------------------------- | --------------------------------------- |
| `templateRef`          | `MaybeRefOrGetter<HTMLElement \| null \| undefined>` | 图表容器引用（原样返回）                |
| `instanceRef`          | `ShallowRef<VChart \| null>`                         | VChart 实例                             |
| `init()`               | `() => void`                                         | 初始化图表实例                          |
| `setOption(option?)`   | `(option?: ISpec) => void`                           | 设置 / 更新图表 Spec                    |
| `resize()`             | `() => void`                                         | 调整图表尺寸                            |
| `dispose()`            | `() => void`                                         | 销毁图表实例                            |
| `on(event, handler?)`  | `VChart['on']`                                       | 注册 VChart 原生事件（支持 query 形式） |
| `off(event, handler?)` | `VChart['off']`                                      | 取消注册 VChart 原生事件                |
| `onRendered(callback)` | `(instance: VChart) => void`                         | 图表渲染完成事件                        |
| `onUpdated(callback)`  | `(option: ISpec) => void`                            | 配置更新事件                            |
| `onResized(callback)`  | `({ width, height }) => void`                        | 容器尺寸变化事件                        |
| `onDisposed(callback)` | `() => void`                                         | 图表销毁事件                            |

### `register(comps)`

注册 VChart 扩展组件。模块初始化时会自动安装默认基础模块（笛卡尔坐标系 + 基础图表 + 动画）。

#### 参数

| 参数    | 类型             | 说明                 |
| ------- | ---------------- | -------------------- |
| `comps` | `(() => void)[]` | 扩展组件注册函数数组 |

### `installDefaults()`

重新安装默认基础模块（通常不需要手动调用，模块加载时会自动执行）。

### 常量

| 常量                 | 说明                                                                  |
| -------------------- | --------------------------------------------------------------------- |
| `BASE_CHARTS`        | 基础图表：Line / Area / Bar / Pie                                     |
| `REGISTER_BASE`      | 基础组件：Legend / Title / Tooltip / CustomMark                       |
| `REGISTER_CARTESIAN` | 笛卡尔坐标系：Cartesian 轴系 + Brush + DataZoom + MarkArea/Line/Point |
| `REGISTER_POLAR`     | 极坐标系：Polar 轴系 + Brush + DataZoom                               |

## 类型定义

```ts
import type { IInitOption, ISpec, VChart } from '@visactor/vchart'
import type { MaybeRefOrGetter } from 'vue'

export type UseVChartsOptions = {
  chartOption?: MaybeRefOrGetter<ISpec>
  darkMode?: MaybeRefOrGetter<boolean>
  initOptions?: IInitOption
  theme?: MaybeRefOrGetter<string | object>
  manual?: boolean
  forceMerge?: boolean
}

export type UseVChartsReturns = {
  templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>
  instanceRef: ShallowRef<VChart | null>
  init: () => void
  setOption: (option?: ISpec) => void
  dispose: () => void
  resize: () => void
  on: VChart['on']
  off: VChart['off']
  onRendered: (handler: (instance: VChart) => void) => void
  onUpdated: (handler: (option: ISpec) => void) => void
  onResized: (handler: (payload: { width: number, height: number }) => void) => void
  onDisposed: (handler: () => void) => void
}

export declare function useVCharts(
  templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: UseVChartsOptions,
): UseVChartsReturns

export declare function register(comps: (() => void)[]): void
export declare function installDefaults(): void
```

## 在线文档

[在线文档](https://oiij-use.vercel.app/v-charts/v-charts)
