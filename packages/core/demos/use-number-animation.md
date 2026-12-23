# UseNumberAnimation

## 功能描述

**UseNumberAnimation** 是一个用于数字平滑过渡动画的 Vue 组合式函数，支持从一个值平滑过渡到另一个值，提供了多种缓动函数、动画控制和事件钩子。它基于 RAF (Request Animation Frame) 实现，确保动画流畅且性能高效。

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

<demo vue="./use-number-animation.vue" title="UseNumberAnimation" />

## API

### `useNumberAnimation(to, options?)`

创建数字动画。目标值作为第一个参数传入（可传数字、ref 或 getter），变化后自动重新播放（`manual: true` 时不会）。

> **迁移提示**：`value` 现在返回**数值**，按 `precision` 归整后可直接参与计算；需要补零的展示文本请改用 `valueText`。从字符串直接渲染 `{{ value }}` 的代码，替换为 `{{ valueText }}` 即可。

#### 参数

| 参数      | 类型                     | 说明                                       |
| --------- | ------------------------ | ------------------------------------------ |
| `to`      | `MaybeRefOrGetter<number>` | 目标值，支持数字、ref 或 getter         |
| `options` | `NumberAnimationOptions` | 配置选项                                   |

#### NumberAnimationOptions

| 选项        | 类型             | 默认值     | 说明                        |
| ----------- | ---------------- | ---------- | --------------------------- |
| `from`      | `number`         | `0`        | 起始值                      |
| `manual`    | `boolean`        | `false`    | 是否手动控制（不自动播放）   |
| `duration`  | `number`         | `1000`     | 动画持续时间（毫秒）        |
| `precision` | `number`         | `2`        | 保留小数位数                |
| `easing`    | `EasingFunction` | `'linear'` | 缓动函数                    |

#### 返回值

| 属性                   | 类型                     | 说明                              |
| ---------------------- | ------------------------ | --------------------------------- |
| `value`                | `ComputedRef<number>`    | 当前动画值（数值，已按 precision 归整） |
| `valueText`            | `ComputedRef<string>`    | 当前动画值的文本形式（按 precision 补零） |
| `targetValue`          | `Ref<number>`            | 目标值                            |
| `isActive`             | `Readonly<Ref<boolean>>` | 动画是否正在进行                  |
| `run(value?)`          | `Function`               | 开始/重启动画，可临时覆盖目标值    |
| `stop()`               | `Function`               | 停止动画并直接跳到目标值          |
| `pause()`              | `Function`               | 暂停动画                          |
| `resume()`             | `Function`               | 恢复动画                          |
| `onStart(callback)`    | `Function`               | 动画开始事件，返回取消监听函数     |
| `onEnd(callback)`      | `Function`               | 动画结束事件，返回取消监听函数     |
| `onProgress(callback)` | `Function`               | 动画进度事件，返回取消监听函数     |

## 类型定义

```ts
type EasingName = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut'
export type EasingFunction = EasingName | ((t: number) => number)

export type NumberAnimationOptions = {
  from?: number
  manual?: boolean
  duration?: number
  precision?: number
  easing?: EasingFunction
}

export type UseNumberAnimationReturns = {
  /** 当前值（数值，已按 precision 归整） */
  value: ComputedRef<number>
  /** 当前值的文本形式（按 precision 保留小数位，适合直接渲染） */
  valueText: ComputedRef<string>
  targetValue: Ref<number>
  isActive: Readonly<Ref<boolean>>
  run: (value?: number) => void
  stop: () => void
  pause: () => void
  resume: () => void
  onStart: (fn: () => void) => () => void
  onEnd: (fn: () => void) => () => void
  onProgress: (fn: (value: number) => void) => () => void
}

export declare function useNumberAnimation(
  to: MaybeRefOrGetter<number>,
  options?: NumberAnimationOptions,
): UseNumberAnimationReturns
```

## 使用示例

### 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useNumberAnimation } from '@oiij/use'

const target = ref(1000)
const { value, valueText, isActive } = useNumberAnimation(target, { duration: 2000 })
</script>

<template>
  <p>{{ valueText }}</p>
  <p>进度：{{ value }}</p>
</template>
```

### 带缓动函数

```ts
import { useNumberAnimation } from '@oiij/use'

const { valueText } = useNumberAnimation(100, {
  from: 0,
  duration: 1000,
  easing: 'easeOut',
})
```

### 自定义缓动函数

```ts
import { useNumberAnimation } from '@oiij/use'

const { valueText } = useNumberAnimation(100, {
  from: 0,
  duration: 1000,
  easing: t => t * t // 二次方缓动
})
```

### 手动控制

```vue
<script setup lang="ts">
import { useNumberAnimation } from '@oiij/use'

const { value, valueText, run, stop, pause, resume, isActive } = useNumberAnimation(1000, {
  from: 0,
  duration: 2000,
  manual: true,
})
</script>

<template>
  <p>{{ valueText }}</p>
  <p>进度：{{ value }}（{{ isActive ? '播放中' : '已停止' }}）</p>
  <button @click="() => run()">
    开始
  </button>
  <button @click="pause">
    暂停
  </button>
  <button @click="resume">
    继续
  </button>
  <button @click="stop">
    停止
  </button>
</template>
```

### 监听事件

```ts
import { useNumberAnimation } from '@oiij/use'

const { onStart, onEnd, onProgress } = useNumberAnimation(1000, { from: 0, duration: 2000 })

onStart(() => {
  console.log('动画开始')
})

onEnd(() => {
  console.log('动画结束')
})

onProgress((value) => {
  console.log('当前值:', value)
})
```
