# GlassSwap

## 功能描述

标签或图标变化时的入场动画：纯文本会逐字从模糊中浮出，其它内容（图标、节点）则作为一个整体从模糊中升起。

<demo vue="./glass-swap.vue" title="GlassSwap" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassButton } from '@oiij/liquid-glass'
import { ref } from 'vue'

const saved = ref(false)
</script>

<template>
  <GlassButton @click="saved = !saved">
    {{ saved ? '已保存' : '保存' }}
  </GlassButton>
</template>
```

`GlassButton` 内部已经用 `GlassSwap` 包裹了默认插槽与图标插槽，通常不需要手动包裹；只有在自定义宿主或需要单独控制时才直接使用 `GlassSwap`。

## Slots

| 插槽      | 说明                                                     |
| --------- | -------------------------------------------------------- |
| `default` | 要显示的内容。纯文本逐字动画，多个节点时每个节点独立切换 |

## 行为说明

- 内容没有变化时不会播放动画；多次渲染出相同的文字或节点不会重复触发。
- 内容变化时通过 `key` 重新播放动画。
- 多个子节点会各自维护自己的切换状态。
- 可通过宿主上的 `data-glass-tempo="quick"`（`GlassButton` 的 `tempo` 属性）缩短动画时长。
- 开启 `prefers-reduced-motion: reduce` 时，动画降级为淡入。

## 样式变量

| 变量                  | 默认值                     | 说明               |
| --------------------- | -------------------------- | ------------------ |
| `--glass-swap-time`   | `0.38s`                    | 整体入场的时长     |
| `--glass-swap-ease`   | `cubic-bezier(.2,.8,.2,1)` | 整体入场的缓动     |
| `--glass-letter-time` | `0.4s`                     | 单个字母的动画时长 |
| `--glass-letter-ease` | `ease-out`                 | 单个字母的缓动     |
