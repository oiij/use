# UseVCharts

## 功能描述

**UseVCharts** 是一个基于 VChart 的图表库 Vue 组合式函数，提供了丰富的图表类型和配置选项，支持响应式更新和主题切换，适用于各种数据可视化场景。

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

## 基本使用

<demo vue="./use-v-charts.vue" title="UseVCharts" />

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

注册 VChart 扩展组件。

#### 参数

| 参数    | 类型             | 说明                 |
| ------- | ---------------- | -------------------- |
| `comps` | `(() => void)[]` | 扩展组件注册函数数组 |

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

## 使用示例

### 基础饼图

```vue
<script setup>
import type { ISpec } from '@oiij/v-charts'
import { useVCharts } from '@oiij/v-charts'
import { useTemplateRef } from 'vue'

const chartOption: ISpec = {
  type: 'pie',
  data: [{
    values: [
      { type: 'oxygen', value: 46.6 },
      { type: 'silicon', value: 27.7 },
      { type: 'aluminum', value: 8.13 },
    ]
  }],
  valueField: 'value',
  categoryField: 'type'
}

const { onRendered } = useVCharts(useTemplateRef('chart'), { chartOption })
</script>

<template>
  <div ref="chart" style="width: 100%; height: 400px;" />
</template>
```

### 响应式数据

```vue
<script setup>
import type { ISpec } from '@oiij/v-charts'
import { useVCharts } from '@oiij/v-charts'
import { computed, ref, useTemplateRef } from 'vue'

const value = ref(20)

const chartOption = computed<ISpec>(() => ({
  type: 'pie',
  data: [{
    values: [
      { type: 'oxygen', value: value.value * 1.2 },
      { type: 'silicon', value: value.value * 2 },
    ]
  }],
  valueField: 'value',
  categoryField: 'type'
}))

const { onUpdated } = useVCharts(useTemplateRef('chart'), { chartOption })

onUpdated((option) => {
  console.log('配置更新', option)
})

function updateData() {
  value.value += 10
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
import { useVCharts } from '@oiij/v-charts'
import { ref, useTemplateRef } from 'vue'

const darkMode = ref(false)

const { onRendered } = useVCharts(useTemplateRef('chart'), {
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
import { register } from '@oiij/v-charts'
import { registerGaugeChart, registerRadarChart } from '@visactor/vchart'

// 注册额外的图表类型
register([registerRadarChart, registerGaugeChart])
```
