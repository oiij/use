# GlassLens

## 功能描述

分段控件 / 标签栏的滑动玻璃镜片。组件本身不提供选项与键盘行为，只负责把选中项的扁平高亮变成一块会移动、膨胀、折射的玻璃。

选中变化时，镜片离开旧高亮，膨胀成清透玻璃，压过沿途的选项，再落进新高亮；按住会从按下的位置长出玻璃，拖动松手即可选中。

<demo vue="./glass-lens.vue" title="GlassLens" />

## 使用约定

镜片必须作为容器的**第一个子元素**，容器处在定位上下文中（`data-glass-host` 会补上 `position: relative; isolation: isolate`）：

```vue
<script setup lang="ts">
import { GlassLens } from '@oiij/liquid-glass'
import { ref } from 'vue'

const value = ref('day')
const options = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
]
</script>

<template>
  <div role="radiogroup" data-glass-host class="bar">
    <GlassLens :value="value" />
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="value === option.value"
      @click="value = option.value"
    >
      <span v-if="value === option.value" data-glass-highlight class="highlight" />
      <span class="label">{{ option.label }}</span>
    </button>
  </div>
</template>
```

- 选项需要 `role="radio"` 或 `role="tab"`，选中项内部包含 `data-glass-highlight`。
- 高亮的背景色就是镜片颜色，高亮的圆角就是镜片圆角：`rounded-full` 会作为药丸移动，`rounded-lg` 会作为圆角矩形移动，圆角随镜片膨胀。
- 镜片可见期间容器会带上两个属性，可按需接管：
  - `data-glass-moving`：镜片已经画出第一帧，应隐藏扁平高亮。
  - `data-glass-traveling`：镜片处于清透移动状态，应把选中标签按未选中颜色绘制。

## Props

| 属性          | 类型                         | 默认值  | 说明                                               |
| ------------- | ---------------------------- | ------- | -------------------------------------------------- |
| `value`       | `string \| number \| null`   | -       | 当前选中的值；变化时镜片滑动，`null` 表示无选中项  |
| `orientation` | `'horizontal' \| 'vertical'` | -       | 拖动轴；不传时跟随容器的 `aria-orientation` / 布局 |
| `disabled`    | `boolean`                    | `false` | 禁用镜片，回退到扁平高亮                           |
| `backdrop`    | `boolean`                    | `true`  | 把镜片视口内的页面画进折射层；关闭后只折射容器内容 |

## 行为说明

- 快速点击另一个选项：镜片直接滑过去。
- 按住（100ms）或拖动：玻璃从按下的位置长出，选中高亮淡出；松手后随后的点击完成选中，没有点击则在 80ms 后收回。
- 拖动路径跟随选项中心，只在选中项的轴向上移动。
- 键盘改变选中时镜片立刻到位，不做滑动（方向键通常会连续按）。
- 选项被拖回选中项上方时，玻璃直接落位。
- 不支持 WebGL2 或 `prefers-reduced-motion: reduce` 时，只有扁平高亮切换，镜片不出现。
- 镜片会重绘容器的背景、边框、文本与 SVG 图标；容器内应避免放置无法被 2D canvas 表达的内容（阴影、`mask`、旋转等）。
- `backdrop` 开启时，镜片视口内的页面（渐变、色块、其他元素）会先被画进折射层，因此能折射真实的页面背景；关闭后退回上游行为，只折射容器内容与祖先背景色。
