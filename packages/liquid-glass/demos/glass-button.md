# GlassButton

## 功能描述

会随指针膨胀的玻璃按钮。支持清透/着色两种外观、四种尺寸、图标插槽、按住拖动跟随，以及标签变化时的模糊切换动画。

<demo vue="./glass-button.vue" title="GlassButton" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassButton } from '@oiij/liquid-glass'
</script>

<template>
  <GlassButton>保存</GlassButton>
  <GlassButton material="tinted" class="bg-sky-500/60 text-white">
    着色玻璃
  </GlassButton>
</template>
```

`clear` 玻璃的底色和文字颜色由引擎根据背后背景自动调整；`tinted` 则从按钮自身的 CSS 背景取色，背景色的透明度同时决定玻璃的通透程度（如 `bg-sky-500/60`）。

## Props

| 属性           | 类型                              | 默认值   | 说明                                         |
| -------------- | --------------------------------- | -------- | -------------------------------------------- |
| `material`     | `'clear' \| 'tinted'`             | `clear`  | 玻璃外观。`tinted` 从宿主自身的 CSS 背景取色 |
| `size`         | `'sm' \| 'md' \| 'lg' \| 'xl'`    | `md`     | 按钮尺寸                                     |
| `iconPosition` | `'start' \| 'end'`                | `end`    | 图标插槽的位置                               |
| `tint`         | `number`                          | -        | 清透玻璃的底色覆盖程度（0–1）                |
| `pull`         | `boolean`                         | `true`   | 按住拖动时玻璃是否跟随指针并拉伸             |
| `tag`          | `string`                          | `button` | 渲染的标签名，可传 `a` 等                    |
| `type`         | `'button' \| 'submit' \| 'reset'` | `button` | 仅 `tag="button"` 时生效                     |
| `tempo`        | `'default' \| 'quick'`            | -        | `quick` 时标签/图标切换使用更快的时长        |

## Slots

| 插槽      | 说明                                 |
| --------- | ------------------------------------ |
| `default` | 按钮文字或内容                       |
| `icon`    | 图标内容，位置由 `iconPosition` 决定 |

## Events

原生事件（如 `click`）会透传到根元素：

```vue
<GlassButton @click="save">
保存
</GlassButton>
```

## 样式

按钮默认是胶囊形；传入任意 `rounded-*` 类会替换默认圆角：

```vue
<GlassButton class="rounded-xl">
方形按钮
</GlassButton>
```

`class` 与 `style` 都会合并到根元素，因此可以直接用工具类（如 UnoCSS）覆盖背景、文字颜色和外边距；组件自身样式已随包注入，不要求使用方安装 UnoCSS。
