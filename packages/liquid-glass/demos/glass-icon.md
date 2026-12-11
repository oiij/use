# GlassIcon

## 功能描述

`24 × 24` 描边图标集，供 `GlassReveal`、`GlassButtonGroupItem` 以及后续控件使用。图标继承 `currentColor`，默认对读屏隐藏。

<demo vue="./glass-icon.vue" title="GlassIcon" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassIcon } from '@oiij/liquid-glass'
</script>

<template>
  <GlassIcon name="bell" :size="18" />
  <GlassIcon name="check" :size="16" :stroke-width="2.5" />
</template>
```

## Props

| 属性          | 类型       | 默认值    | 说明       |
| ------------- | ---------- | --------- | ---------- |
| `name`        | `IconName` | `sparkle` | 图标名     |
| `size`        | `number`   | `15`      | 边长（px） |
| `strokeWidth` | `number`   | `2`       | 描边宽度   |

## 图标名

`sun`、`moon`、`plus`、`minus`、`check`、`close`、`search`、`arrow-right`、`chevron-down`、`settings`、`bell`、`volume`、`sparkle`。

`iconNames` 与 `iconShapes` 同时导出：DOM 图标与 canvas 绘制共用同一份路径数据，路径均为 `24 × 24` 坐标，圆用 `[cx, cy, r]` 表示。

```ts
import { iconShapes } from '@oiij/liquid-glass'

iconShapes.check.paths // ['m5 12.5 4.5 4.5L19 7.5']
```
