# GlassInput

## 功能描述

液体玻璃输入框。有内容时，末端会分离出一个玻璃液滴作为清除按钮；清空后液滴重新融化回主体。起点与终点可以放置图标或固定文字，不参与取值。

<demo vue="./glass-input.vue" title="GlassInput" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassIcon, GlassInput } from '@oiij/liquid-glass'
import { ref } from 'vue'

const email = ref('')
</script>

<template>
  <GlassInput v-model:value="email" type="email" placeholder="Email" aria-label="Email">
    <template #start>
      <GlassIcon name="search" />
    </template>
  </GlassInput>
</template>
```

原生属性（`type`、`name`、`placeholder`、`required`、`pattern`、`autocomplete`、`aria-*` 等）会直接透传给内部的 `<input>`；`class` / `style` 作用于玻璃宿主，`input-class` 作用于输入框本身。

```vue
<GlassInput
  v-model:value="site"
  placeholder="域名"
  aria-label="Website"
>
  <template #start>
    <span>https://</span>
  </template>
  <template #end>
    <span>.com</span>
  </template>
</GlassInput>
```

## Props

| 属性           | 类型                   | 默认值    | 说明                          |
| -------------- | ---------------------- | --------- | ----------------------------- |
| `size`         | `'sm' \| 'md' \| 'lg'` | `'md'`    | 32 / 40 / 48 px 高            |
| `value`        | `string`               | -         | `v-model:value` 绑定值        |
| `defaultValue` | `string`               | `''`      | 非受控模式的初始值            |
| `clearable`    | `boolean`              | `true`    | 有内容时显示分离的清除液滴    |
| `clearLabel`   | `string`               | `'Clear'` | 清除按钮的无障碍名称          |
| `shake`        | `boolean`              | `true`    | 校验失败时横向抖动            |
| `material`     | `'clear' \| 'tinted'`  | `'clear'` | 玻璃外观                      |
| `tint`         | `number`               | `0.74`    | 清透玻璃的底色覆盖程度（0–1） |
| `blur`         | `number`               | `3.5`     | 清透玻璃的磨砂程度（px）      |
| `optics`       | `GlassOptics`          | -         | 微调玻璃                      |
| `disabled`     | `boolean`              | `false`   | 禁用                          |
| `readonly`     | `boolean`              | `false`   | 只读                          |
| `inputClass`   | `string`               | -         | 传给内部 `<input>` 的类名     |
| `match`        | `string \| boolean`    | -         | 校验提示挂到哪条原生约束上：约束名（如 `'valueMissing'`）或 `true`（任何不合法）；不传则没有气泡，写了就自动接上 `aria-describedby` |
| `hideAfter`    | `number`               | `2000`    | 气泡浮起后停留多久自动飞走（ms）；`0` 表示一直留着 |
| `surface` | `'frosted' \| 'hybrid' \| 'clear'` | - | 用哪套玻璃；不写是本引擎的清透玻璃（`liquid`） |

未传入 `w-*` 或 `max-w-full` 时，宽度默认 `18rem`，并限制 `max-width: 100%`。

## Events

| 事件           | 参数     | 说明                       |
| -------------- | -------- | -------------------------- |
| `update:value` | `string` | 输入或清除后触发           |
| `updateValue`  | `string` | 与 `update:value` 同时触发 |
| `clear`        | -        | 点击清除按钮后触发         |

原生 `input`、`change`、`focus`、`blur` 等监听会透传到内部 `<input>`。

## Slots

| 插槽    | 说明                                              |
| ------- | ------------------------------------------------- |
| `start` | 玻璃内部、文字之前的内容，例如图标或 `https://`   |
| `end`   | 玻璃内部、文字之后（液滴之前）的内容，例如 `.com` |

## Expose

| 方法 / 属性 | 类型                       | 说明               |
| ----------- | -------------------------- | ------------------ |
| `focus()`   | `() => void`               | 聚焦输入框         |
| `blur()`    | `() => void`               | 让输入框失焦       |
| `clear()`   | `() => void`               | 清空内容并重新聚焦 |
| `input`     | `HTMLInputElement \| null` | 原生 input 元素    |

## 行为说明

- 有内容且未禁用、未只读时，宿主末端的清除液滴会分离出来；清空后融化回主体。
- 校验失败（表单提交触发原生 `invalid`，或外部把 `aria-invalid` 置为 `true`）时抖动；把输入框包在 `data-glass-field` 元素里时，抖动的是整个字段容器。
- 开启 `prefers-reduced-motion: reduce` 时抖动与液滴过渡关闭。
- 手机尺寸下字号保持 `16px`，避免 iOS 聚焦时放大页面。
- 上游的 `GlassInputError` 依赖 UI SDK 的 Field 层，暂未移植。
