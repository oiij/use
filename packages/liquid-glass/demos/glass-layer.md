# GlassLayer

## 功能描述

玻璃渲染层：把一块 canvas 放在任意定位宿主元素的第一个子节点，由全局 WebGL2 引擎绘制玻璃。`GlassButton`、`GlassCard` 内部已经使用它；需要自定义元素时直接使用。

<demo vue="./glass-layer.vue" title="GlassLayer" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassLayer } from '@oiij/liquid-glass'
</script>

<template>
  <div
    data-glass-host
    class="relative inline-flex h-12 items-center rounded-full border border-black/10 bg-white/60 px-6"
  >
    <GlassLayer material="clear" />
    内容
  </div>
</template>
```

## 宿主契约

- 宿主必须带有 `data-glass-host` 属性。
- 宿主需要处于定位上下文（`relative`、`absolute` 等）。
- `GlassLayer` 必须是宿主的**第一个子节点**。
- 玻璃样式由 `ensureGlassStyles()` 在运行时注入一次，无需额外引入 CSS。
- 首帧绘制前或浏览器不支持 WebGL2 时，宿主保留自己的 CSS 外观，不会出现空白块。

## Props

| 属性         | 类型                                                         | 默认值  | 说明                                       |
| ------------ | ------------------------------------------------------------ | ------- | ------------------------------------------ |
| `material`   | `'clear' \| 'tinted'`                                        | `clear` | 玻璃外观                                   |
| `droplet`    | `'none' \| 'apart' \| 'merged'`                              | `none`  | 宿主的 `data-glass-drop` 子元素作为液滴    |
| `tint`       | `number`                                                     | `0.6`   | 清透玻璃的底色覆盖程度                     |
| `blur`       | `number`                                                     | `0`     | 清透玻璃的磨砂程度，单位 px                |
| `backdrop`   | `string`                                                     | -       | 参与折射的祖先选择器，默认整个页面         |
| `live`       | `boolean`                                                    | `false` | 每帧重绘背景，适合背后有动画的场景         |
| `slack`      | `number \| { x?: number; y?: number; fixedWidth?: boolean }` | `0`     | 画面额外预留的空间，用于会移动或生长的玻璃 |
| `except`     | `string`                                                     | -       | 不参与折射的元素选择器                     |
| `trigger`    | `string`                                                     | -       | 用该祖先监听 hover/press，而不是宿主自身   |
| `disabled`   | `boolean`                                                    | `false` | 关闭玻璃，保留宿主原本的 CSS 外观          |
| `swell`      | `boolean`                                                    | `true`  | hover 时是否膨胀                           |
| `pulse`      | `unknown`                                                    | -       | 值变化时玻璃脉动一次                       |
| `pulseHold`  | `number`                                                     | `0.16`  | 脉动保持时间，单位秒                       |
| `pull`       | `boolean`                                                    | `true`  | 按住拖动时玻璃是否跟随指针                 |
| `restHeight` | `number`                                                     | -       | 按指定高度计算明暗，用于会生长的玻璃       |
| `optics`     | `GlassOptics`                                                | -       | 微调玻璃；其中 `frame`（没有面时把边勾成一条线）与 `overText`（背后有字时自动加实到 `tint: 0.85`、`blur: 3`）默认都关 |
| `surface`    | `'liquid' \| 'frosted' \| 'hybrid' \| 'clear'`               | `liquid` | 用哪套玻璃，只在 `material: 'clear'` 时生效 |
| `darkSurface`| `'liquid' \| 'frosted' \| 'hybrid' \| 'clear'`               | 同 `surface` | 深色页上换成这套                      |
| `look`       | `GlassLook`                                                  | -       | `frosted` 与 `clear` 的磨砂程度与染色      |
| `floating`   | `boolean`                                                    | `false` | 浮在页面之上（标签栏）：投影更深           |
| `flash`      | `number`                                                     | -       | 0–1，玻璃闪一下：标签栏切页时用            |

## 命令式工具

```ts
import { lightGlass } from '@oiij/liquid-glass'

lightGlass(hostElement)
```

让指定宿主中心的玻璃闪一下光，不需要模拟指针事件。
