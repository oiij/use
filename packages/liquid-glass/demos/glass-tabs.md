# GlassTabs

## 功能描述

液体玻璃分段控件。选中项的高亮由 [GlassLens](./glass-lens.md) 接管，切换时镜片离开旧选项、膨胀成清透玻璃压过沿途选项，再落进新高亮。

语义上是「一组单选」（分段控件），不是「标签页」：它不控制面板，也不做路由。需要真正的标签页（`tablist` / `tab` / `tabpanel`）时用 [GlassTabBar](./glass-tab-bar.md)。

<demo vue="./glass-tabs.vue" title="GlassTabs" />

## 基本使用

```vue
<script setup lang="ts">
import type { GlassTabOption } from '@oiij/liquid-glass'
import { GlassTabs } from '@oiij/liquid-glass'
import { ref } from 'vue'

const options: GlassTabOption<'day' | 'week' | 'month'>[] = [
  { value: 'day', label: 'Day', icon: 'sun' },
  { value: 'week', label: 'Week', icon: 'bell' },
  { value: 'month', label: 'Month', icon: 'sparkle' },
]

const view = ref<'day' | 'week' | 'month'>('day')
</script>

<template>
  <GlassTabs v-model:value="view" :options="options" />
</template>
```

组件内部已经完成 GlassLens 的使用约定：容器是 `radiogroup`，镜片是第一个子元素，选中项内部包含 `data-glass-highlight`。使用者不再需要自己拼装这些结构。

## Props

| 属性             | 类型                           | 默认值         | 说明                                       |
| ---------------- | ------------------------------ | -------------- | ------------------------------------------ |
| `options`        | `readonly GlassTabOption<T>[]` | -              | 选项列表，`T` 会从 `value` 自动推断        |
| `value`          | `T`                            | -              | `v-model:value` 绑定值                     |
| `defaultValue`   | `T`                            | 第一个选项     | 非受控模式的初始值                         |
| `orientation`    | `'horizontal' \| 'vertical'`   | `'horizontal'` | 排列方向                                   |
| `name`           | `string`                       | -              | 选中值随表单提交的字段名                   |
| `size`           | `'sm' \| 'md' \| 'lg'`         | `'md'`         | 选项高度 28 / 32 / 40 px                   |
| `highlightClass` | `string`                       | -              | 追加到选中高亮的类名；高亮背景色即镜片颜色 |
| `surface`        | `GlassSurface`                 | `'hybrid'`     | 这套组件用哪种玻璃，见下节「表面」         |
| `backdrop`       | `boolean`                      | `true`         | 镜片是否折射页面背景                       |

### GlassTabOption

| 字段        | 类型       | 说明                     |
| ----------- | ---------- | ------------------------ |
| `value`     | `T`        | 选中后写入 `v-model`     |
| `label`     | `string`   | 文字标签，可省略         |
| `icon`      | `IconName` | 图标名，取自 `iconNames` |
| `ariaLabel` | `string`   | 仅图标时的无障碍名称     |

## 表面

`surface` 与上游同名同义，决定**轨道与镜片**是哪一套玻璃：

| 值         | 轨道                                      | 镜片                                                         |
| ---------- | ----------------------------------------- | ------------------------------------------------------------ |
| `liquid`   | 自己的 CSS 底色（`--lg-track`），不是玻璃 | 清透镜片：真折射 + 放大，移动时弯折沿途的页面                 |
| `frosted`  | 一块 `GlassLayer` 磨砂玻璃 + 70% 白底     | 也磨砂：长出自己的面，按 [GlassTabBar](./glass-tab-bar.md) 那块透镜的方式折（只放大标签，不弯轨道） |
| `hybrid`   | 同 `frosted`                              | 仍是清透镜片，弯折的是那块磨砂轨道                            |

- 默认 `hybrid`；外面套一层 `provideGlassSurface('frosted')` 时跟随它。
- **自己给了 `highlightClass`（或在 `class` 里带了 `bg-*`）时按 `liquid`**：那个颜色属于清透镜片，镜片颜色就是高亮背景色。
- `frosted` / `hybrid` 的轨道高亮默认是那层暗（`rgb(0 0 0 / .075)`，暗色页上 `.34`），不是清透镜片的纯白；标签一色到底，镜片移动时不再换成「未选中」色。
- 磨砂轨道的底色与高亮各有一个 token：`--lg-track-frosted`（默认 70% 白 / 暗色 70% 深灰）与 `--lg-track-highlight`。

```vue
<GlassTabs v-model:value="view" :options="options" surface="frosted" />
```

## Events

| 事件          | 参数 | 说明                              |
| ------------- | ---- | --------------------------------- |
| `change`      | `T`  | 选中值变化后                      |
| `updateValue` | `T`  | 选中值变化后（与 `v-model` 同步） |

## 行为说明

- **定位是分段控件，不是标签页**：`role="radiogroup"` + 每项 `role="radio"`，整组只有一个 Tab 停靠点。真正切换面板的标签页请用 [GlassTabBar](./glass-tab-bar.md)（`tablist` / `tab` / `tabpanel` + `aria-controls`）。两者键盘模型不同：这里是「方向键即选中」，标签页是「方向键即切面板」，混用会让屏幕阅读器读错。
- 横向用左右方向键，纵向用上下方向键循环移动，`Home` / `End` 跳到首尾；方向键移动会同步选中并转移焦点。
- 点击与方向键都会驱动镜片，键盘切换时镜片直接到位。
- 传入 `name` 时，每个选项渲染一个隐藏 radio，选中状态随表单提交——这也是它不能改成 `tablist` 的原因：标签页不参与表单提交。
- 默认样式全部包在 `:where()` 中，使用方传入的 `rounded-*`、`bg-*`、`class` 可以直接覆盖轨道与高亮。**例外**：磨砂 / hybrid 轨道的底色写在 `.lg-tabs--frosted` 上（要压过 `:where()` 的基色），要换请改 `--lg-track-frosted`，或改用 `surface="liquid"`。
- 轨道后面压着页面文字时，镜片会给轨道挂上 `data-glass-over-text`：清透轨道（`liquid`）多盖一点（`--lg-track-over-text`，默认 90% 的近白 / 深灰 + 3px 模糊），未选中的标签也压深一档（`--lg-fg-over-text`）。轨道本身是玻璃（`frosted` / `hybrid`）时不会挂：那块玻璃自己就挡住了。示例里最后一条「压着正文」就是这种情形。
- 深色模式跟随页面 `.dark`；镜片颜色来自选中高亮的背景色。
- 选项的 `label` 只支持字符串、`icon` 只支持内置图标名；需要任意节点时请直接使用 `GlassLens` 自建结构。
