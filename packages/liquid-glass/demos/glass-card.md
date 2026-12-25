# GlassCard

## 功能描述

一块玻璃做的卡片：内容放在上面，玻璃把背后滑过去的东西糊掉或在边缘折一下，并应着背后的明暗调自己，字始终读得清。

- **默认是磨砂的**（`frosted`）：背后被糊掉、色调朝白偏，深色页上朝黑偏。
- `surface="clear"` 完全不磨砂：背后是清晰的，只在边缘弯一下、在那里分出颜色。
- 两者都跟着背后走：磨砂玻璃压在字上会变平、投影变深；清透玻璃压在亮或杂的内容上会略暗略糊，卡片文字也随之变浅或变深（`data-glass-tone`）。`adaptive={false}` 关掉它。
- 卡片在指针下不动：它托住内容，不像按钮那样鼓起来。

<demo vue="./glass-card.vue" title="GlassCard" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassCard } from '@oiij/liquid-glass'
</script>

<template>
  <GlassCard class="w-64 p-5">
    <p class="font-semibold">星期三</p>
    <p class="text-sm opacity-60">设计评审 · 10:00</p>
  </GlassCard>

  <!-- 背后有东西在动：每一帧都重画它折的那一片 -->
  <GlassCard live class="size-44 p-4">…</GlassCard>

  <!-- 清透的玻璃：清晰，只在边缘弯 -->
  <GlassCard surface="clear" class="w-64 p-5">…</GlassCard>

  <!-- 更雾、并且染色。颜色的不透明度就是强度 -->
  <GlassCard tint-amount="tinted" tint-color="#0088ff40" class="w-64 p-5">…</GlassCard>
</template>
```

卡片根元素已经带有 `data-glass-host` 与 `data-glass-card`；`class`、`style` 与原生事件都会透传到根元素。

## 用哪套玻璃

`surface` 不写时按这个顺序定：

1. 最近一层 `provideGlassSurface()` 说的；
2. 再没有就是 `frosted`；
3. 例外：给了 `tint`、`blur` 或 `optics` 时是 `liquid`——那三个是这块玻璃自己的旋钮。

```vue
<!-- 磨砂的卡片（默认） -->
<GlassCard class="w-64 p-5">…</GlassCard>

<!-- 这颗引擎本来的清透玻璃 -->
<GlassCard surface="liquid" :tint="0.5" :blur="6" class="w-64 p-5">…</GlassCard>
```

`surface="hybrid"` 是磨砂加一层随指针走的边光；深色页上它换成 `liquid`（`darkSurface`），投影也跟着换。

## 不透明的卡片

`surface="frosted"` / `"clear"` 画的是玻璃。要一块实底卡片，用 `material="tinted"` + 一个 `bg-*` 类：那时不画玻璃，投影仍由卡片自己给。

```vue
<GlassCard material="tinted" class="bg-sky-500 p-5 text-white">
  …
</GlassCard>
```

## Props

| 属性         | 类型                                      | 默认值                          | 说明                                                                                                       |
| ------------ | ----------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `material`   | `'clear' \| 'tinted'`                     | `clear`                         | `clear` 折背后；`tinted` 用卡片自己的底色                                                                   |
| `surface`    | `'frosted' \| 'clear' \| 'liquid' \| 'hybrid'` | 见上                    | 用哪套玻璃                                                                                                 |
| `tintAmount` | `'clear' \| 'default' \| 'tinted' \| number` | `'default'`（0.5）            | 只对 `frosted`：材料的多少，0（`clear`，更透）到 1（`tinted`，更糊更平）                                    |
| `tintColor`  | `string`                                  | -                               | `frosted` 与 `clear`：给玻璃上色，任意 CSS 颜色，它的不透明度就是强度（`#0088ff40` 淡，`#0088ffb3` 浓）       |
| `adaptive`   | `boolean`                                 | `true`                          | `frosted` 与 `clear`：玻璃应着背后的明暗与杂度调自己，字保持可读                                             |
| `tint`       | `number`                                  | `0.85` / `0.62`                 | 只对 `liquid`：底色覆盖背后的程度（浅色页 0.85 的白，深色页 0.62 的深灰；给了就两边都用）                   |
| `blur`       | `number`                                  | `3`                             | 只对 `liquid`：背后磨砂的 px，像 CSS `blur()`；`0` 是清晰的                                                 |
| `live`       | `boolean`                                 | `false`                         | 卡片背后有内容移动时逐帧重画                                                                               |
| `optics`     | `GlassOptics`                             | -                               | 微调玻璃：底色、描边、磨砂、弯曲、光与阴影；深色分支自带白线 45% 与 0.17 的黑描边                            |

其余属性与事件透传到根 `<div>`（`role`、`aria-label`、`onClick`…）。

## Slots

| 插槽      | 说明     |
| --------- | -------- |
| `default` | 卡片内容 |

## 尺寸与圆角

尺寸和内边距由 `class` 给。玻璃跟着卡片的圆角走：默认 `28px`，写任意 `rounded-*` 就替换掉默认值（不写时那个类不会被加上，避免样式表顺序决定谁赢）。

```vue
<GlassCard class="rounded-xl w-80 p-5">…</GlassCard>
```

## 投影

磨砂与清透的「面」自己带投影，卡片不再叠一层；`liquid` / `hybrid` 的卡片由卡片给（`0 16.5px 36px rgb(0 0 0 / 8%)`、`0 26.4px 55.9px rgb(0 0 0 / 8%)`）。`hybrid` 在浅色页用的是磨砂的面，深色页换成 `liquid`，所以那一支按玻璃实测的色调显隐。

## 暗色背景

玻璃会读取卡片背后最近的可见背景色来决定深浅。切换页面主题时，建议让卡片重新挂载（例如绑定 `:key`）或开 `live`，让玻璃重新取样：

```vue
<GlassCard :key="theme" class="w-80 p-6">…</GlassCard>
```

## 无障碍

- 它是一个普通 `<div>`：卡片代表一件事时给它名字（`role="group"` + `aria-label`）。
- 玻璃画布是 `aria-hidden` 的，只读你的内容。
- 背后会动的内容要照顾「减少动态效果」：本页两条色带在 `prefers-reduced-motion` 下停住。
