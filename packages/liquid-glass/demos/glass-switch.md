# GlassSwitch

## 功能描述

液体玻璃开关。轨道与白色磨砂旋钮都由控件渲染器绘制：开启时轨道填充蓝色，旋钮横穿轨道时会膨胀成清透镜片，落位后回缩；按下时镜片同样会膨胀。

除了点击，还可以直接拖动旋钮，或者快速甩动（最近 80ms 内速度超过 `0.11 px/ms` 时按甩动方向切换）。

<demo vue="./glass-switch.vue" title="GlassSwitch" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassSwitch } from '@oiij/liquid-glass'
import { ref } from 'vue'

const notifications = ref(true)
</script>

<template>
  <GlassSwitch
    v-model:value="notifications"
    label="Notifications"
    description="旋钮可拖动，也可以快速甩动"
  />
</template>
```

控件是一个原生 `<button role="switch">`：空格 / 回车切换，读屏能读到开启状态；传入 `name` 时，开启状态下随表单提交。

## Props

| 属性             | 类型                   | 默认值    | 说明                                      |
| ---------------- | ---------------------- | --------- | ----------------------------------------- |
| `value`          | `boolean`              | -         | `v-model:value` 绑定值                    |
| `defaultChecked` | `boolean`              | `false`   | 非受控模式的初始状态                      |
| `label`          | `string`               | -         | 文字标签，也可用默认插槽                  |
| `description`    | `string`               | -         | 标签下方的说明，也可用 `description` 插槽 |
| `theme`          | `'light' \| 'dark'`    | -         | 局部明暗覆盖，不传时跟随页面              |
| `color`          | `string`               | -         | 开启时轨道填充色，需为具体颜色            |
| `size`           | `'sm' \| 'md' \| 'lg'` | `'md'`    | 轨道 22 / 28 / 36 px 高                   |
| `labelSide`      | `'left' \| 'right'`    | `'right'` | 标签位置                                  |
| `disabled`       | `boolean`              | `false`   | 禁用                                      |
| `name`           | `string`               | -         | 开启时随表单提交的字段名                  |
| `lensScale`      | `number`               | `1.55`    | 按下时镜片相对静止旋钮的放大倍数          |
| `refraction`     | `number`               | `26`      | 旋钮折射强度                              |
| `knobBounce`     | `number`               | `0.3`     | 落位回弹量（0–1）                         |
| `backdrop`       | `boolean`              | `true`    | 镜片是否折射轨道周围的页面                |

## Events

| 事件          | 参数      | 说明                              |
| ------------- | --------- | --------------------------------- |
| `change`      | `boolean` | 状态变化之后                      |
| `updateValue` | `boolean` | 状态变化之后（与 `v-model` 同步） |

## Slots

| 插槽          | 说明       |
| ------------- | ---------- |
| `default`     | 自定义标签 |
| `description` | 自定义说明 |

## 行为说明

- 指针按下后拖动会直接驱动旋钮位置（临界阻尼，跟手）；松手时按 `dragPos > 0.5` 决定开或关。
- 甩动判定只保留最近 80ms 的轨迹，速度超过 `0.11 px/ms` 时优先看方向。
- `pointercancel`（滚动、系统手势接管）会放弃本次切换。
- 指针事件已经切换后，浏览器补发的 `click` 会被忽略；键盘与标签点击走同一条 `click` 路径。
- 开启/关闭的弹簧为 `15 / (1 - knobBounce)`，拖动时是 `40 / 1`。
- `prefers-reduced-motion: reduce` 时直接跳到终态。
- `color` 由 canvas 直接使用，必须是 hex、`rgb()` 或颜色名。
- `backdrop` 默认开启，旋钮膨胀时能折射轨道周围的页面；关闭后只折射轨道与表面色。
