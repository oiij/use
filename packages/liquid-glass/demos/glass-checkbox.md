# GlassCheckbox

## 功能描述

液体玻璃复选框：一块 100 单位的玻璃盖悬在凹陷盒子上，选中填充与对勾画在玻璃下方，透过镜片折射出来。静止时玻璃盖也保持一定弯曲，所以始终读作玻璃；按下时镜片会膨胀。

<demo vue="./glass-checkbox.vue" title="GlassCheckbox" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassCheckbox } from '@oiij/liquid-glass'
import { ref } from 'vue'

const remember = ref(true)
</script>

<template>
  <GlassCheckbox
    v-model:value="remember"
    label="Remember this device"
    description="下次打开时保持登录"
  />
</template>
```

内部使用原生 `<input type="checkbox">`：键盘空格、表单提交、读屏与 `disabled` 都由浏览器负责。传入 `name` 时，选中状态下随表单提交。

## Props

| 属性             | 类型                    | 默认值      | 说明                                      |
| ---------------- | ----------------------- | ----------- | ----------------------------------------- |
| `value`          | `boolean`               | -           | `v-model:value` 绑定值                    |
| `defaultChecked` | `boolean`               | `false`     | 非受控模式的初始选中状态                  |
| `label`          | `string`                | -           | 文字标签，也可用默认插槽                  |
| `description`    | `string`                | -           | 标签下方的说明，也可用 `description` 插槽 |
| `theme`          | `'light' \| 'dark'`     | -           | 局部明暗覆盖，不传时跟随页面              |
| `color`          | `string`                | -           | 选中填充色，需为具体颜色，不能是 CSS 变量 |
| `shape`          | `'rounded' \| 'circle'` | `'rounded'` | 30% 圆角或正圆                            |
| `size`           | `'sm' \| 'md' \| 'lg'`  | `'md'`      | 盒子 18 / 22 / 28 px                      |
| `disabled`       | `boolean`               | `false`     | 禁用                                      |
| `name`           | `string`                | -           | 选中时随表单提交的字段名                  |
| `swell`          | `number`                | `1.18`      | 按下时的镜片放大倍数                      |
| `backdrop`       | `boolean`               | `true`      | 镜片是否折射盒子周围的页面                |

## Events

| 事件          | 参数      | 说明                                |
| ------------- | --------- | ----------------------------------- |
| `change`      | `boolean` | 选中状态变化后                      |
| `updateValue` | `boolean` | 选中状态变化后（与 `v-model` 同步） |

## Slots

| 插槽          | 说明       |
| ------------- | ---------- |
| `default`     | 自定义标签 |
| `description` | 自定义说明 |

## 行为说明

- 玻璃由控件专用渲染器绘制：盒子、填充、对勾在玻璃之下，镜片单独一层。
- 选中填充是 `18 / 1` 弹簧，按下的镜片缩放是 `16 / 0.6` 弹簧，与上游一致。
- 焦点环通过 `:has(:focus-visible)` 画在 22px 的盒子外侧。
- `prefers-reduced-motion: reduce` 时直接跳到终态。
- `color` 由 canvas 直接使用，必须是 hex、`rgb()` 或颜色名；CSS 变量在 canvas 里无法解析。
- `backdrop` 默认开启，玻璃盖会折射盒子周围的页面（渐变、色块等）；关闭后只折射盒子与表面色。
- 暂不支持 `indeterminate`（上游也没有）。
