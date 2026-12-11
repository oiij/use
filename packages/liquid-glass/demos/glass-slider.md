# GlassSlider

## 功能描述

液体玻璃滑杆（单值）。轨道与拇指由控件渲染器绘制：静止时拇指是白色药丸，按住后膨胀成清透大镜片；拖动速度会带来轻微的挤压与拉伸，松手后回弹。

键盘、读屏与表单由内部的原生 `<input type="range">` 承担，指针拖动由玻璃自己处理。

<demo vue="./glass-slider.vue" title="GlassSlider" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassSlider } from '@oiij/liquid-glass'
import { ref } from 'vue'

const volume = ref(64)
</script>

<template>
  <GlassSlider
    v-model:value="volume"
    label="Volume"
    start-icon="volume"
    end-icon="bell"
  />
</template>
```

## Props

| 属性              | 类型                           | 默认值   | 说明                                         |
| ----------------- | ------------------------------ | -------- | -------------------------------------------- |
| `value`           | `number`                       | -        | `v-model:value` 绑定值                       |
| `defaultValue`    | `number`                       | `50`     | 非受控模式的初始值                           |
| `min`             | `number`                       | `0`      | 最小值                                       |
| `max`             | `number`                       | `100`    | 最大值                                       |
| `step`            | `number`                       | `1`      | 步长                                         |
| `label`           | `string`                       | -        | 标签文字                                     |
| `name`            | `string`                       | -        | 随表单提交的字段名                           |
| `theme`           | `'light' \| 'dark'`            | -        | 局部明暗覆盖                                 |
| `color`           | `string`                       | -        | 已填充轨道颜色，需为具体颜色                 |
| `size`            | `'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'`   | 轨道 8 / 12 / 18 / 26 px 高                  |
| `startIcon`       | `IconName \| 'none'`           | `'none'` | 起始图标                                     |
| `endIcon`         | `IconName \| 'none'`           | `'none'` | 结束图标                                     |
| `showValue`       | `boolean`                      | `true`   | 在标签右侧显示当前值                         |
| `restFrost`       | `number`                       | `1`      | 静止时的磨砂程度：1 = 白色药丸，0 = 清透玻璃 |
| `lensScale`       | `number`                       | `1`      | 按住时镜片比例，最小 `0.57`                  |
| `refraction`      | `number`                       | `37`     | 折射强度                                     |
| `dispersion`      | `number`                       | `0.12`   | 色散强度                                     |
| `rimIntensity`    | `number`                       | `0.55`   | 边缘高光强度                                 |
| `magnification`   | `number`                       | `0`      | 放大倍数                                     |
| `motionStretch`   | `number`                       | `3`      | 拖动速度带来的拉伸强度                       |
| `motionSmoothing` | `number`                       | `30`     | 跟随数值的弹簧平滑度                         |
| `pressSpeed`      | `number`                       | `16`     | 按下的弹簧速度                               |
| `pressBounce`     | `number`                       | `0.4`    | 按下的回弹量（0–1）                          |
| `disabled`        | `boolean`                      | `false`  | 禁用                                         |
| `backdrop`        | `boolean`                      | `true`   | 镜片是否折射轨道周围的页面                   |

## Events

| 事件          | 参数     | 说明                                |
| ------------- | -------- | ----------------------------------- |
| `change`      | `number` | 数值变化后触发                      |
| `updateValue` | `number` | 数值变化后触发（与 `v-model` 同步） |

## 行为说明

- 点击轨道会先跳到该位置，再相对它拖动；点击拇指附近则直接相对拖动。
- 松手按 `dragPos` 对应的数值提交；弹簧决定视觉跟随，不是数值本身。
- `pointercancel`（页面接管为垂直滚动）且尚未移动时，恢复按下前的值。
- 轨道使用 `touch-action: pan-y`，纵向滚动仍然可用。
- 原生 range 的 `pointer-events` 为 `none`，点击轨道时由组件主动聚焦，因此键盘方向键、PageUp/PageDown、Home/End 都可用。
- `prefers-reduced-motion: reduce` 时直接跳到终态，不做挤压拉伸。
- 该控件完全由 WebGL2 绘制，浏览器不支持 WebGL2 时不会显示轨道；`color` 必须是 hex、`rgb()` 或颜色名。
- `backdrop` 默认开启，按住膨胀的镜片能折射轨道上下方的页面；关闭后只折射轨道与表面色。
