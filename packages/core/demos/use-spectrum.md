# UseSpectrum

## 功能描述

**UseSpectrum** 是一个基于 Canvas 的音频频谱可视化 Vue 组合式函数，支持柱状、线性、环形柱状、环形线性四种频谱形态。它可以直接消费 Web Audio API 的频率数据，内置数据平滑、阴影、渐变、画布尺寸与设备像素比自适应，并支持响应式配置与手动渲染。

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/use

# 使用 npm
npm install @oiij/use

# 使用 yarn
yarn add @oiij/use
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0

## 基本使用

<demo vue="./use-spectrum.vue" title="UseSpectrum" />

## API

### `useSpectrum(canvas, frequencyData, options?)`

创建频谱可视化。

#### 参数

| 参数            | 类型                                                       | 说明                                    |
| --------------- | ---------------------------------------------------------- | --------------------------------------- |
| `canvas`        | `MaybeRefOrGetter<HTMLCanvasElement \| null \| undefined>` | Canvas 元素或其引用                     |
| `frequencyData` | `MaybeRefOrGetter<Uint8Array<ArrayBuffer> \| undefined>`   | 频率数据（0-255），或返回频率数据的函数 |
| `options`       | `MaybeRefOrGetter<SpectrumOptions>`                        | 配置选项                                |

#### SpectrumOptions

| 选项                | 类型                                               | 默认值      | 说明                                      |
| ------------------- | -------------------------------------------------- | ----------- | ----------------------------------------- |
| `type`              | `'bar' \| 'line' \| 'circle-bar' \| 'circle-line'` | `'bar'`     | 频谱类型                                  |
| `color`             | `string \| [string, string]`                       | `'#00FFAA'` | 单色或两段渐变色                          |
| `shadow`            | `boolean`                                          | `true`      | 是否绘制阴影                              |
| `smoothing`         | `number`                                           | `0.5`       | 数据平滑系数 0-1，0 直接跟随，1 为最强平滑    |
| `maxHeightRatio`    | `number`                                           | `0.8`       | 柱高或线高上限占可用空间的比例            |
| `manual`            | `boolean`                                          | `false`     | 是否手动渲染，开启后不会自动启动 RAF 循环 |
| `barOptions`        | `SpectrumBarOptions`                               | -           | `type: 'bar'` 时的配置                    |
| `lineOptions`       | `SpectrumLineOptions`                              | -           | `type: 'line'` 时的配置                   |
| `circleBarOptions`  | `SpectrumCircleBarOptions`                         | -           | `type: 'circle-bar'` 时的配置             |
| `circleLineOptions` | `SpectrumCircleLineOptions`                        | -           | `type: 'circle-line'` 时的配置            |

#### SpectrumBarOptions

| 选项        | 类型     | 默认值 | 说明         |
| ----------- | -------- | ------ | ------------ |
| `width`     | `number` | `8`    | 柱形宽度     |
| `minHeight` | `number` | `8`    | 柱形最小高度 |
| `spacing`   | `number` | `2`    | 柱形间距     |
| `radius`    | `number` | `4`    | 柱形圆角半径 |

#### SpectrumLineOptions

| 选项         | 类型      | 默认值 | 说明                 |
| ------------ | --------- | ------ | -------------------- |
| `width`      | `number`  | `1`    | 线条宽度             |
| `spacing`    | `number`  | `20`   | 采样点间距           |
| `smoothness` | `number`  | `0.5`  | 曲线平滑度 0-1       |
| `fill`       | `boolean` | `true` | 是否填充线条下方区域 |

#### SpectrumCircleBarOptions

| 选项         | 类型     | 默认值           | 说明             |
| ------------ | -------- | ---------------- | ---------------- |
| `width`      | `number` | `8`              | 柱形宽度         |
| `minHeight`  | `number` | `8`              | 柱形最小高度     |
| `spacing`    | `number` | `2`              | 柱形间距         |
| `radius`     | `number` | 画布最小边的 30% | 基础圆环半径     |
| `barRadius`  | `number` | `4`              | 柱形圆角半径     |
| `startAngle` | `number` | `0`              | 起始角度（弧度） |
| `endAngle`   | `number` | `Math.PI * 2`    | 结束角度（弧度） |

#### SpectrumCircleLineOptions

| 选项         | 类型      | 默认值           | 说明                                                         |
| ------------ | --------- | ---------------- | ------------------------------------------------------------ |
| `width`      | `number`  | `1`              | 线条宽度                                                     |
| `spacing`    | `number`  | `10`             | 采样点间距                                                   |
| `radius`     | `number`  | 画布最小边的 30% | 基础圆环半径                                                 |
| `smoothness` | `number`  | `0.5`            | 曲线平滑度 0-1                                               |
| `fill`       | `boolean` | `true`           | 是否填充频谱与圆环之间                                       |
| `startAngle` | `number`  | `0`              | 起始角度（弧度）                                             |
| `endAngle`   | `number`  | `Math.PI * 2`    | 结束角度（弧度）；与起始角构成整圆时首尾自动闭环并淡化接缝   |

#### 返回值

| 属性       | 类型                            | 说明                              |
| ---------- | ------------------------------- | --------------------------------- |
| `render()` | `Function`                      | 手动渲染一帧，`manual` 模式下使用 |
| `pause()`  | `Function`                      | 暂停渲染循环                      |
| `resume()` | `Function`                      | 恢复渲染循环                      |
| `isActive` | `Readonly<ShallowRef<boolean>>` | 渲染循环是否运行中                |

## 类型定义

```ts
export type SpectrumColor = string | readonly [string, string]

export type SpectrumType = 'bar' | 'line' | 'circle-bar' | 'circle-line'

export type SpectrumCommonOptions = {
  /**
   * 颜色，单色或两段渐变色
   * @default '#00FFAA'
   */
  color?: SpectrumColor
  /**
   * 是否绘制阴影
   * @default true
   */
  shadow?: boolean
  /**
   * 数据平滑系数 0-1，0 直接跟随原始数据，1 为最强平滑（仍保留约 2% 的每帧跟随）
   * @default 0.5
   */
  smoothing?: number
  /**
   * 柱高或线高上限占可用空间的比例
   * @default 0.8
   */
  maxHeightRatio?: number
  /**
   * 是否手动渲染
   * @default false
   */
  manual?: boolean
}

export type SpectrumOptions = SpectrumCommonOptions & (
  | { type?: 'bar', barOptions?: SpectrumBarOptions }
  | { type: 'line', lineOptions?: SpectrumLineOptions }
  | { type: 'circle-bar', circleBarOptions?: SpectrumCircleBarOptions }
  | { type: 'circle-line', circleLineOptions?: SpectrumCircleLineOptions }
)

export type UseSpectrumReturns = {
  render: () => void
  pause: () => void
  resume: () => void
  isActive: Readonly<ShallowRef<boolean>>
}

export declare function useSpectrum(
  canvas: MaybeRefOrGetter<HTMLCanvasElement | null | undefined>,
  frequencyData: MaybeRefOrGetter<Uint8Array<ArrayBuffer> | undefined>,
  options?: MaybeRefOrGetter<SpectrumOptions>,
): UseSpectrumReturns
```

## 使用示例

### 配合音频上下文

```vue
<script setup lang="ts">
import { useAudioContext, useSpectrum } from '@oiij/use'
import { useTemplateRef } from 'vue'

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas-ref')
const { getFrequencyData } = useAudioContext()

const { pause, resume } = useSpectrum(canvasRef, getFrequencyData, {
  type: 'bar',
  color: ['#f43f5e', '#ffe4e6'],
  smoothing: 0.3
})
</script>

<template>
  <canvas ref="canvas-ref" style="width: 100%; height: 300px;" />
  <button @click="resume">
    开启频谱
  </button>
  <button @click="pause">
    关闭频谱
  </button>
</template>
```

### 响应式切换类型

`options` 支持传入 `ref` 或 `computed`，修改后无需重新创建实例。

```ts
import type { SpectrumOptions } from '@oiij/use'
import { useSpectrum } from '@oiij/use'
import { computed, ref } from 'vue'

const type = ref<'bar' | 'line' | 'circle-bar' | 'circle-line'>('bar')

const options = computed<SpectrumOptions>(() => {
  if (type.value === 'line') {
    return { type: 'line', color: '#00FFAA', smoothing: 0.4 }
  }
  if (type.value === 'circle-line') {
    return { type: 'circle-line', color: ['#00FFAA', '#0088FF'], smoothing: 0.4 }
  }
  return { type: 'bar', color: '#00FFAA', smoothing: 0.4 }
})

const { isActive } = useSpectrum(canvasRef, getFrequencyData, options)
```

### 手动渲染

适合由外部动画循环或音轨帧回调驱动渲染的场景。

```ts
import { useSpectrum } from '@oiij/use'

const { render } = useSpectrum(canvasRef, getFrequencyData, {
  manual: true,
  type: 'line'
})

render()
```

### 环形频谱局部角度

```ts
import { useSpectrum } from '@oiij/use'

useSpectrum(canvasRef, getFrequencyData, {
  type: 'circle-line',
  circleLineOptions: {
    radius: 80,
    spacing: 6,
    smoothness: 0.7,
    startAngle: -Math.PI / 2,
    endAngle: Math.PI / 2
  }
})
```
