# GlassButton

## 功能描述

会随指针膨胀的玻璃按钮。支持清透/着色两种外观、四种尺寸、图标插槽、按住拖动跟随，标签变化时的模糊切换动画，以及 `onClick` 返回 Promise 时的悬挂态。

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

| 属性                  | 类型                              | 默认值   | 说明                                           |
| --------------------- | --------------------------------- | -------- | ---------------------------------------------- |
| `material`            | `'clear' \| 'tinted'`             | `clear`  | 玻璃外观。`tinted` 从宿主自身的 CSS 背景取色   |
| `size`                | `'sm' \| 'md' \| 'lg' \| 'xl'`    | `md`     | 按钮尺寸                                       |
| `iconPosition`        | `'start' \| 'end'`                | `end`    | 图标插槽的位置                                 |
| `tint`                | `number`                          | -        | 清透玻璃的底色覆盖程度（0–1）                  |
| `pull`                | `boolean`                         | `true`   | 按住拖动时玻璃是否跟随指针并拉伸               |
| `asChild`             | `boolean`                         | `false`  | 把玻璃挂到你自己的那一个子元素上，不另套按钮   |
| `tag`                 | `string`                          | `button` | 渲染的标签名，可传 `a` 等                      |
| `type`                | `'button' \| 'submit' \| 'reset'` | `button` | 仅 `tag="button"` 时生效                       |
| `tempo`               | `'default' \| 'quick'`            | -        | `quick` 时标签/图标切换使用更快的时长          |
| `pendingAnnouncement` | `string`                          | `处理中` | 悬挂期间播报给屏幕阅读器的那句话               |
| `surface` | `'frosted' \| 'hybrid' \| 'clear'` | - | 用哪套玻璃；不写是本引擎的清透玻璃（`liquid`） |

> `surface` 与上游的差别：上游在「没给 `tint`、页面也没设 `--glass-tint`」时默认走磨砂（`hybrid`），本包默认走清透（`liquid`），避免升级时整站按钮外观突变。要与上游完全对齐，显式写 `surface="hybrid"`。

## 悬挂态（onClick 返回 Promise）

`onClick` 返回 Promise 时按钮自动进入悬挂：打上 `data-glass-pending`、`aria-busy="true"`、`aria-disabled="true"`（不是 `disabled`，焦点不会丢），显示呼吸点，并通过 `aria-live` 播报 `pendingAnnouncement`。悬挂期间新的按压被忽略，Promise 落定后自动复位。

```vue
<GlassButton :on-click="save" pending-announcement="正在保存">
  {{ saved ? '已保存' : '保存' }}
</GlassButton>
```

## Slots

| 插槽      | 说明                                 |
| --------- | ------------------------------------ |
| `default` | 按钮文字或内容                       |
| `icon`    | 图标内容，位置由 `iconPosition` 决定 |

只有图标、没有 `default` 时必须给 `aria-label`，否则读屏只能念出一个空按钮；开发期会提示。

## Events

原生事件（如 `click`）会透传到根元素：

```vue
<GlassButton @click="save">
保存
</GlassButton>
```

## 把玻璃挂到你自己的元素上

`as-child` 之后 GlassButton 不再自己造按钮，而是把玻璃与事件注入你那唯一一个子元素，子元素自己的 `href`、`to` 等属性都保留：

```vue
<GlassButton as-child>
  <a href="#anchor">锚点链接</a>
</GlassButton>
```

子元素不是恰好一个时退回 `tag` 指定的标签，并在开发期提示。

## 样式

按钮默认是胶囊形；传入任意 `rounded-*` 类会替换默认圆角：

```vue
<GlassButton class="rounded-xl">
方形按钮
</GlassButton>
```

`class` 与 `style` 都会合并到根元素，因此可以直接用工具类（如 UnoCSS）覆盖背景、文字颜色和外边距；组件自身样式已随包注入，不要求使用方安装 UnoCSS。
