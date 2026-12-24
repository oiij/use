# GlassBadge

玻璃徽标。静止时文字在一层液态玻璃里循环滚动，指针停在徽标所在的卡片上时滚动暂停（满足 WCAG 2.2.2；系统开启「减少动态效果」时不滚动）；玻璃边缘会弯曲背后的页面内容。

<demo vue="./glass-badge.vue" title="GlassBadge" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassBadge } from '@oiij/liquid-glass'
</script>

<template>
  <GlassBadge>New</GlassBadge>
  <GlassBadge dot-color="#f43f5e">
    12 条新消息
  </GlassBadge>
</template>
```

## Props

| 属性       | 类型     | 默认值   | 说明                        |
| ---------- | -------- | -------- | --------------------------- |
| `dotColor` | `string` | 文字颜色 | 文字之间分隔点的颜色        |
| `speed`    | `number` | `0.4`    | 静止时文字滚动速度（圈/秒） |
| `tint`     | `number` | `0.82`   | 底色覆盖程度（0–1）         |

## 样式

宽度、高度、底色与文字颜色都用低优先级注入，可直接覆盖：

```vue
<GlassBadge class="h-7 w-44 bg-emerald-500/60 text-[13px]">
  经常同步
</GlassBadge>
```

## 降级

- 不支持 WebGL2 时显示一层可读的兜底文字
- `prefers-reduced-motion: reduce` 下停止滚动，改为静态文字
- 徽标本身不接收指针事件，适合叠在卡片或图片上
