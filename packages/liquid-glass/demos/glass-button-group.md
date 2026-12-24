# GlassButtonGroup

把几个动作放进同一块液态玻璃。一组只有一个玻璃宿主，组内元素共享折射、高光与阴影，方向键在组内移动焦点。

<demo vue="./glass-button-group.vue" title="GlassButtonGroup" />

## 基本使用

```vue
<script setup lang="ts">
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from '@oiij/liquid-glass'
</script>

<template>
  <GlassButtonGroup>
    <GlassButtonGroupItem reveal="归档">
      <span aria-hidden="true">📦</span>
    </GlassButtonGroupItem>
    <GlassButtonGroupSeparator />
    <GlassButtonGroupItem reveal="报告">
      <span aria-hidden="true">📊</span>
    </GlassButtonGroupItem>
  </GlassButtonGroup>
</template>
```

## GlassButtonGroup

| 属性          | 类型                         | 默认值       | 说明                          |
| ------------- | ---------------------------- | ------------ | ----------------------------- |
| `orientation` | `'horizontal' \| 'vertical'` | `horizontal` | 排列方向                      |
| `size`        | `'sm' \| 'md' \| 'lg'`       | `md`         | 组内元素高度 28 / 32 / 40 px  |
| `material`    | `'clear' \| 'tinted'`        | `tinted`     | 玻璃外观                      |
| `surface`     | `'frosted' \| 'hybrid' \| 'clear'` | -      | 用哪套玻璃；不写是本引擎的清透玻璃（`liquid`） |
| `tint`        | `number`                     | -            | 着色玻璃的底色覆盖程度（0–1） |
| `disabled`    | `boolean`                    | `false`      | 禁用组内全部元素              |
| `loop`        | `boolean`                    | `true`       | 方向键到头时是否循环          |
| `tempo`       | `'default' \| 'quick'`       | -            | 图标与文字切换使用更快的时长  |
| `bare`        | `boolean`                    | `false`      | 不绘制玻璃，仅作为外层容器    |

| 插槽      | 说明                      |
| --------- | ------------------------- |
| `default` | `GlassButtonGroupItem` 等 |

## GlassButtonGroupItem

| 属性       | 类型                              | 默认值   | 说明                         |
| ---------- | --------------------------------- | -------- | ---------------------------- |
| `reveal`   | `string`                          | -        | 图标旁的词，悬停或聚焦时展开 |
| `tag`      | `string`                          | `button` | 渲染的标签名，可传 `a` 等    |
| `disabled` | `boolean`                         | `false`  | 禁用该项                     |
| `type`     | `'button' \| 'submit' \| 'reset'` | `button` | 仅 `tag="button"` 时生效     |

| 插槽      | 说明           |
| --------- | -------------- |
| `default` | 图标或文字内容 |

没有 `reveal` 时，内容变化会经过 `GlassSwap` 的模糊入场动画；有 `reveal` 时，内部使用 `GlassReveal`（`keep` 模式），图标保持不动，词从右侧展开。在祖先上设置 `--glass-open: 1` 可强制展开，例如 `class="sm:[--glass-open:1]"` 在宽屏常显文字、窄屏只显示图标。

## GlassButtonGroupSeparator

分隔线，跟随组的排列方向自动决定横竖。

## GlassButtonGroupText

组内的纯文字单元，不参与交互，用于给一组动作加前缀说明。

```vue
<GlassButtonGroup size="sm" material="clear">
  <GlassButtonGroupText>对齐</GlassButtonGroupText>
  <GlassButtonGroupItem>左</GlassButtonGroupItem>
  <GlassButtonGroupItem>中</GlassButtonGroupItem>
</GlassButtonGroup>
```

## 键盘操作

- 整个组只占一个 Tab 停靠点，方向键在元素间移动焦点
- `Home` / `End` 跳到第一个 / 最后一个元素
- `loop` 为 `true` 时，到头会绕回另一端
- 禁用的元素会被方向键跳过

## 组中组

外层用 `bare` 去掉自己的玻璃，内层组各自持有一块玻璃：

```vue
<GlassButtonGroup bare>
  <GlassButtonGroup>
    <GlassButtonGroupItem>加粗</GlassButtonGroupItem>
    <GlassButtonGroupItem>斜体</GlassButtonGroupItem>
  </GlassButtonGroup>

  <GlassButtonGroup material="clear">
    <GlassButtonGroupItem>左对齐</GlassButtonGroupItem>
  </GlassButtonGroup>
</GlassButtonGroup>
```

## 样式

组的圆角、底色与文字颜色都以低优先级注入，可直接覆盖：

```vue
<GlassButtonGroup class="rounded-2xl bg-white/40">
  <GlassButtonGroupItem>...</GlassButtonGroupItem>
</GlassButtonGroup>
```
