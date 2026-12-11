# GlassReveal

## 功能描述

图标与词之间的一种切换方式：按钮按内容生长或收缩，边缘裁切词，内容本身不滑动。

- `keep` 模式：图标保持原位，词在右侧展开，图标与词的间距随词一起出现。
- 默认模式：词与图标占同一格，叠化互换，容器的宽度跟随测量结果过渡。

<demo vue="./glass-reveal.vue" title="GlassReveal" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassIcon, GlassReveal } from '@oiij/liquid-glass'
import { ref } from 'vue'

const open = ref(false)
</script>

<template>
  <button
    type="button"
    @pointerenter="open = true"
    @pointerleave="open = false"
    @focus="open = true"
    @blur="open = false"
  >
    <GlassReveal :shown="open" keep>
      <GlassIcon name="bell" :size="18" />
      <template #word>
        通知
      </template>
    </GlassReveal>
  </button>
</template>
```

`GlassButtonGroupItem` 的 `reveal` 内部已经使用 `keep` 模式，通常不需要手动组合：

```vue
<GlassButtonGroup>
  <GlassButtonGroupItem reveal="归档">
    <GlassIcon name="plus" />
  </GlassButtonGroupItem>
</GlassButtonGroup>
```

## Props

| 属性    | 类型      | 默认值  | 说明                                                        |
| ------- | --------- | ------- | ----------------------------------------------------------- |
| `shown` | `boolean` | -       | 是否展开词                                                  |
| `keep`  | `boolean` | `false` | `true` 时图标保持、词在右侧展开；`false` 时词与图标叠化互换 |

## Slots

| 插槽      | 说明               |
| --------- | ------------------ |
| `default` | 图标或标记         |
| `word`    | 展开的词或其它内容 |

## 行为说明

- 通过 `ResizeObserver` 测量词与图标的宽度，测量前按内容自然宽度渲染，不会先闪一下。
- 任意祖先设置 `--glass-open: 1` 可强制展开，虚线断点场景可直接用 `class="sm:[--glass-open:1]"`。
- 图标与词的间距使用 `--glass-gap`，默认 `0.5em`，只在 `keep` 模式生效。
- 过渡固定为 `320ms`、`cubic-bezier(.4,0,.6,1)`，两端同样轻；需要让内边距等属性同步变化时，可复用导出的 `GLASS_REVEAL`。
- 开启 `prefers-reduced-motion: reduce` 时过渡关闭。

## 样式变量

| 变量           | 默认值  | 说明                        |
| -------------- | ------- | --------------------------- |
| `--glass-open` | `0`     | 设为 `1` 时强制展开词       |
| `--glass-gap`  | `0.5em` | `keep` 模式下图标与词的间距 |
