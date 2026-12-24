# GlassCard

## 功能描述

磨砂玻璃卡片。卡片背后的内容会被边缘弯曲，文字保持清晰；可以调节底色覆盖程度、磨砂强度和光学参数。

<demo vue="./glass-card.vue" title="GlassCard" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassCard } from '@oiij/liquid-glass'
</script>

<template>
  <GlassCard class="w-80 p-6">
    <h3>玻璃卡片</h3>
    <p>卡片内容</p>
  </GlassCard>
</template>
```

卡片根元素已经带有 `data-glass-host`，并设置为定位上下文；`class`、`style` 与原生事件都会透传到根元素。

## Props

| 属性       | 类型                  | 默认值  | 说明                                  |
| ---------- | --------------------- | ------- | ------------------------------------- |
| `material` | `'clear' \| 'tinted'` | `clear` | 玻璃外观                              |
| `tint`     | `number`              | `0.85`  | 清透玻璃的底色覆盖程度（0–1）         |
| `blur`     | `number`              | `3`     | 背景磨砂程度，单位 px；`0` 表示不磨砂 |
| `live`     | `boolean`             | `false` | 卡片后有内容移动时逐帧重绘背景        |
| `adaptive` | `boolean`             | `false` | 仅在 `material="clear"` 时生效：按背后画面的亮度与细节自动调实度与文字色 |
| `optics`   | `GlassOptics`         | -       | 微调玻璃：底色、描边、弯曲、光与阴影  |
| `surface` | `'frosted' \| 'hybrid' \| 'clear'` | - | 用哪套玻璃；不写是本引擎的清透玻璃（`liquid`） |

## Slots

| 插槽      | 说明     |
| --------- | -------- |
| `default` | 卡片内容 |

## 圆角

默认圆角为 `28px`；传入任意 `rounded-*` 类会替换默认值：

```vue
<GlassCard class="rounded-xl p-5">
…
</GlassCard>
```

## 暗色背景

玻璃会读取卡片背后最近的可见背景色来决定深浅。切换页面主题时，建议让卡片重新挂载（例如绑定 `:key`）或开启 `live`，让玻璃重新取样：

```vue
<GlassCard :key="theme" class="w-80 p-6">
…
</GlassCard>
```
