# UseBoolean

## 功能描述

**UseBoolean** 管理一个布尔状态，并提供 `setValue` / `setTrue` / `setFalse` / `toggle` 四个便捷方法，常用于弹窗开关、展开收起、加载中标记等场景。

内部基于 VueUse 的 `useToggle`，但 `toggle` 会**忽略传入参数**：直接 `@click="toggle"` 时 Vue 会把 `MouseEvent` 作为第一个参数传进来，`useToggle` 会把它当作目标值写进状态（`value` 变成一个事件对象），这里已规避。需要自定义真/假值或数组解构请直接使用 `useToggle`。

## 安装

```bash
pnpm add @oiij/use
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0

## 基本使用

<demo vue="./use-boolean.vue" title="UseBoolean" />

## API

### `useBoolean(initValue = false)`

#### 参数

| 参数        | 类型      | 默认值  | 说明     |
| ----------- | --------- | ------- | -------- |
| `initValue` | `boolean` | `false` | 初始值   |

#### 返回值

| 属性             | 类型                       | 说明             |
| ---------------- | -------------------------- | ---------------- |
| `value`          | `Ref<boolean>`             | 当前布尔状态     |
| `setValue(v)`    | `(v: boolean) => void`     | 设置为指定值     |
| `setTrue()`      | `() => void`               | 设置为 `true`    |
| `setFalse()`     | `() => void`               | 设置为 `false`   |
| `toggle()`       | `() => void`               | 在 true/false 间切换 |

## 使用示例

### 弹窗开关

```vue
<script setup lang="ts">
import { useBoolean } from '@oiij/use'

const { value: visible, setTrue: open, setFalse: close, toggle } = useBoolean()
</script>

<template>
  <button @click="open">
    打开弹窗
  </button>
  <button @click="toggle">
    切换
  </button>

  <div v-if="visible">
    <p>弹窗内容</p>
    <button @click="close">
      关闭
    </button>
  </div>
</template>
```

### 初始值为 true

```ts
import { useBoolean } from '@oiij/use'

const { value: loading, setValue } = useBoolean(true)

setValue(false) // 加载完成
```

## 类型定义

```ts
export type UseBooleanReturns = {
  value: Ref<boolean>
  setValue: (v: boolean) => void
  setTrue: () => void
  setFalse: () => void
  toggle: () => void
}

export declare function useBoolean(initValue?: boolean): UseBooleanReturns
```
