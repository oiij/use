# @oiij/viselect

[![NPM version](https://img.shields.io/npm/v/@oiij/viselect)](https://www.npmjs.com/package/@oiij/viselect)
[![MIT-license](https://img.shields.io/npm/l/@oiij/viselect)](https://github.com/oiij/use/blob/main/packages/viselect/LICENSE)

## 简介

**Viselect** 是基于 [`@viselect/vanilla`](https://github.com/simonwep/viselect) 的 Vue 3 组合式函数封装，提供在浏览器中通过鼠标 / 触摸拖拽进行区域选择的能力。只需传入一个框选边界容器，即可获得响应式选中集合、全流程事件订阅，以及编程式选中能力。

## 特点

### 🖱️ 框选交互

- 📦 基于 `@viselect/vanilla`，无额外运行时依赖
- 🎯 支持鼠标、触摸拖拽框选
- ⚙️ 支持单选 / 多选 / 范围选 / 跨容器选

### 🎨 默认样式与定制

- 💉 默认注入选区样式，可通过 `injectStyle` 关闭
- 🎨 支持 `style` 自定义样式、`selectionAreaClass` 自定义选区外观

### 🔌 Vue 3 友好

- 🪝 提供 `onInit`、`onBeforeStart`、`onBeforeDrag`、`onStart`、`onMove`、`onStop` 事件钩子
- 🔄 实例生命周期跟随容器元素，容器替换或卸载时自动重建 / 销毁
- 📝 通过 `instanceRef` 访问底层 `SelectionArea` 实例
- 🟢 维护响应式 `selected`（key 数组）与 `selectedElements`（元素数组）
- 🛠️ 提供 `select`、`deselect`、`clearSelection` 编程式操作

### 🔒 类型安全

- 📝 完整的 TypeScript 类型定义
- 💡 提供准确的类型推断和代码提示

## 约定

- 默认读取元素的 `data-key` 作为选中项 key，可通过 `keyAttribute` 或 `getKey` 自定义
- 框选开始时若未按住 `Ctrl`（Windows）/ `Meta`（macOS），默认清空已有选中；可通过 `clearOnStart: false` 关闭
- 事件回调均为**同步**执行
- `onBeforeStart` / `onBeforeDrag` 回调返回 `false` 可取消本次操作
- `onStart` 收到的 `event.store` 是清空前的快照，实时选中请读取 `selected` / `selectedElements`

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/viselect

# 使用 npm
npm install @oiij/viselect

# 使用 yarn
yarn add @oiij/viselect
```

## 依赖

- `@viselect/vanilla`: ^3.10.1
- `vue`: ^3.5.42

## 示例

### 基础使用

```ts
import { useViselect } from '@oiij/viselect'
import { useTemplateRef, watch } from 'vue'

const containerRef = useTemplateRef<HTMLDivElement>('container-ref')

const { selected, onInit, onStop } = useViselect(containerRef, {
  selectables: '.selectable',
})

onInit((instance) => {
  console.log('viselect 已初始化', instance)
})

// 监听响应式选中集合（元素需提供 key）
watch(selected, (keys) => {
  console.log('当前选中：', keys)
})

onStop(() => {
  console.log('框选结束')
})
```

### 在模板中使用

元素必须提供 key（默认 `data-key`），`selected` 才能返回对应的 key 数组：

```vue
<script setup lang="ts">
import { useViselect } from '@oiij/viselect'
import { useTemplateRef } from 'vue'

const containerRef = useTemplateRef<HTMLDivElement>('container-ref')

const { selected, onStop } = useViselect(containerRef, {
  selectables: '.item',
  behaviour: {
    overlap: 'keep',
    intersect: 'touch',
  },
})

onStop(() => {
  console.log('选中数量：', selected.value.length)
})
</script>

<template>
  <div ref="container-ref" class="container">
    <div
      v-for="i in 20"
      :key="i"
      class="item"
      :data-key="`item-${i}`"
    >
      {{ i }}
    </div>
  </div>
  <div>当前选中：{{ selected.join(', ') }}</div>
</template>

<style scoped>
.container {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  user-select: none;
  padding: 12px;
  border: 1px dashed #ccc;
}

.item {
  padding: 16px;
  text-align: center;
  background: #f5f5f5;
  border-radius: 4px;
}
</style>
```

### 自定义 key

```ts
import { useViselect } from '@oiij/viselect'
import { useTemplateRef } from 'vue'

const containerRef = useTemplateRef<HTMLDivElement>('container-ref')

// 方式一：使用属性名
const { selected } = useViselect(containerRef, {
  selectables: '.card',
  keyAttribute: 'data-id',
})

// 方式二：完全自定义
const { selected: selectedByUid } = useViselect(containerRef, {
  selectables: '.card',
  getKey: el => el.getAttribute('data-uid'),
})
```

### 累加框选（按住 Ctrl / Meta）

```ts
import { useViselect } from '@oiij/viselect'
import { useTemplateRef } from 'vue'

const containerRef = useTemplateRef<HTMLDivElement>('container-ref')

const { selected } = useViselect(containerRef, {
  selectables: '.item',
})

// 默认行为：未按 Ctrl/Meta 时自动清空已有选中，按住时累加
// 如需始终保留已有选中，可设置 clearOnStart: false
```

### 在 `onBeforeStart` 中阻止框选

```ts
import { useViselect } from '@oiij/viselect'
import { useTemplateRef } from 'vue'

const containerRef = useTemplateRef<HTMLDivElement>('container-ref')

const { onBeforeStart } = useViselect(containerRef, {
  selectables: '.item',
})

// 仅在按住 Alt 键时才允许框选
onBeforeStart(({ event }) => {
  if (!event || !(event as MouseEvent).altKey) {
    return false
  }
})
```

### 编程式操作

```ts
import { useViselect } from '@oiij/viselect'
import { useTemplateRef } from 'vue'

const containerRef = useTemplateRef<HTMLDivElement>('container-ref')

const { select, deselect, clearSelection, selected } = useViselect(containerRef, {
  selectables: '.item',
})

// 选中所有元素
select('.item')

// 取消选中部分元素
deselect('[data-key="item-1"]')

// 清空选中
clearSelection()

console.log(selected.value)
```

## API

### `useViselect(target, options?)`

创建并管理一个 `SelectionArea` 实例，同时维护响应式选中集合。

#### 参数

| 参数      | 类型                                                 | 默认值 | 说明                                      |
| --------- | ---------------------------------------------------- | ------ | ----------------------------------------- |
| `target`  | `MaybeRefOrGetter<HTMLElement \| null \| undefined>` | -      | 作为框选边界容器的元素、ref 或 getter     |
| `options` | `UseViselectOptions`                                 | `{}`   | 配置项，透传给 `SelectionArea` 并扩展能力 |

#### 配置项

除 `@viselect/vanilla` 的 `PartialSelectionOptions`（不含 `boundaries`）外，新增：

| 属性           | 类型                              | 默认值       | 说明                              |
| -------------- | --------------------------------- | ------------ | --------------------------------- |
| `getKey`       | `(el: Element) => string \| null` | -            | 自定义 key 提取，优先级最高       |
| `keyAttribute` | `string`                          | `'data-key'` | 未提供 `getKey` 时的 key 属性名   |
| `clearOnStart` | `boolean`                         | `true`       | 未按 Ctrl/Meta 时是否清空已有选中 |
| `injectStyle`  | `boolean`                         | `true`       | 是否注入默认选区样式              |
| `style`        | `string`                          | -            | 自定义选区样式，覆盖默认样式      |

#### 返回值

| 属性               | 类型                                       | 说明                                       |
| ------------------ | ------------------------------------------ | ------------------------------------------ |
| `instanceRef`      | `ShallowRef<SelectionArea \| undefined>`   | 底层 `SelectionArea` 实例的浅层引用        |
| `selected`         | `ComputedRef<string[]>`                    | 当前选中元素的 key 数组                    |
| `selectedElements` | `ComputedRef<Element[]>`                   | 当前选中元素数组                           |
| `onInit`           | `EventHookOn<SelectionArea>`               | 实例创建完成时触发，订阅时立即回调已有实例 |
| `onBeforeStart`    | `EventHookOn<SelectionEvent>`              | 框选开始前触发，返回 `false` 可取消        |
| `onBeforeDrag`     | `EventHookOn<SelectionEvent>`              | 拖拽开始前触发，返回 `false` 可取消        |
| `onStart`          | `EventHookOn<SelectionEvent>`              | 框选开始时触发                             |
| `onMove`           | `EventHookOn<SelectionEvent>`              | 框选移动过程中触发                         |
| `onStop`           | `EventHookOn<SelectionEvent>`              | 框选结束时触发                             |
| `select`           | `(query: ViselectSelectable) => Element[]` | 选中匹配元素，返回新增元素                 |
| `deselect`         | `(query: ViselectSelectable) => void`      | 取消选中匹配元素                           |
| `clearSelection`   | `(includeStored?: boolean) => void`        | 清空选中，`includeStored` 默认 `true`      |

`EventHookOn<T>` 的订阅方法返回 `{ off }`，调用 `off()` 取消订阅。

## SelectionEvent

事件参数结构继承自 `@viselect/vanilla`：

```ts
export type SelectionEvent = {
  event: MouseEvent | TouchEvent | null
  store: SelectionStore
  selection: SelectionArea
}

export type SelectionStore = {
  touched: Element[] // 当前触摸过的元素
  stored: Element[] // 已保存的元素
  selected: Element[] // 当前选中元素
  changed: ChangedElements
}

export type ChangedElements = {
  added: Element[] // 新增的元素
  removed: Element[] // 移除的元素
}
```

## 类型定义

```ts
import type { PartialSelectionOptions, SelectionEvent } from '@viselect/vanilla'
import type { ComputedRef, MaybeRefOrGetter, ShallowRef } from 'vue'

export type ViselectSelectable = string | string[] | Element | Element[]

export type EventHookOff = () => void

export type EventHookOn<T> = (fn: (payload: T) => boolean | void) => { off: EventHookOff }

export type UseViselectOptions = Omit<PartialSelectionOptions, 'boundaries'> & {
  getKey?: (el: Element) => string | null
  keyAttribute?: string
  clearOnStart?: boolean
  injectStyle?: boolean
  style?: string
}

export type UseViselectReturns = {
  instanceRef: ShallowRef<SelectionArea | undefined>
  selected: ComputedRef<string[]>
  selectedElements: ComputedRef<Element[]>
  onInit: EventHookOn<SelectionArea>
  onBeforeStart: EventHookOn<SelectionEvent>
  onBeforeDrag: EventHookOn<SelectionEvent>
  onStart: EventHookOn<SelectionEvent>
  onMove: EventHookOn<SelectionEvent>
  onStop: EventHookOn<SelectionEvent>
  select: (query: ViselectSelectable) => Element[]
  deselect: (query: ViselectSelectable) => void
  clearSelection: (includeStored?: boolean) => void
}

export declare function useViselect(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: UseViselectOptions,
): UseViselectReturns
```

## 在线文档

[在线文档](https://oiij-use.vercel.app/viselect/viselect)
