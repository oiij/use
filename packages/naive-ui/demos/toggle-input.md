# ToggleInput 切换编辑

## 功能描述

**ToggleInput** 是一个功能强大的切换编辑组件，提供了完整的文本编辑切换能力，包括双击编辑、失焦保存等特性。它基于 Naive UI 的 Input 组件实现，为 Vue 应用提供了便捷的文本编辑解决方案。

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/naive-ui

# 使用 npm
npm install @oiij/naive-ui

# 使用 yarn
yarn add @oiij/naive-ui
```

## 依赖

- `vue`: ^3.5.0
- `naive-ui`: ^2.45.0

## 基本使用

<demo vue="./toggle-input.vue" title="ToggleInput" />

## API

### `<ToggleInput />`

切换编辑组件。

#### Props

| 属性         | 类型         | 说明         |
| ------------ | ------------ | ------------ |
| `value`      | `string`     | 文本输入的值 |
| `inputProps` | `InputProps` | 输入框配置   |
| `disabled`   | `boolean`    | 是否禁用。禁用时不可进入编辑态、不参与 Tab 序列、鼠标与键盘都无效 |

#### Events

| 事件           | 参数              | 说明                                 |
| -------------- | ----------------- | ------------------------------------ |
| `update:value` | `(value: string)` | 输入框值停止输入时触发               |
| `updateValue`  | `(value: string)` | 输入框值停止输入时触发（与上者同时） |

#### 键盘与无障碍

非编辑态渲染为一个可聚焦的按钮：

| 按键      | 行为                 |
| --------- | -------------------- |
| `Enter`   | 进入编辑态           |
| `Space`   | 进入编辑态（并阻止页面滚动） |
| `Escape`  | 退出编辑态，丢弃本次输入 |

同时下发 `role="button"`、`tabindex`（`disabled` 时为 `-1`）与 `aria-disabled`，屏幕阅读器可以正确识别。

## 类型定义

```ts
export type ToggleInputProps = {
  /**
   * 文本输入的值
   */
  'value': string
  /**
   * 输入框配置
   */
  'inputProps'?: InputProps
  /**
   * 输入框值更新时触发
   */
  'update:value'?: (value: string) => void
  /**
   * 输入框值更新时触发（与 update:value 同时）
   */
  'updateValue'?: (value: string) => void
}
```

## 使用示例

### 基础用法

```vue
<script setup>
import { ToggleInput } from '@oiij/naive-ui'
import { ref } from 'vue'

const value = ref('点击编辑我')
</script>

<template>
  <ToggleInput v-model:value="value" />
</template>
```

### 自定义输入框配置

```vue
<script setup>
import { ToggleInput } from '@oiij/naive-ui'
import { ref } from 'vue'

const value = ref('双击编辑')
</script>

<template>
  <ToggleInput
    v-model:value="value"
    :input-props="{ placeholder: '请输入内容', maxlength: 50 }"
  />
</template>
```
