# @oiij/liquid-glass

[![NPM version](https://img.shields.io/npm/v/@oiij/liquid-glass)](https://www.npmjs.com/package/@oiij/liquid-glass)
[![MIT-license](https://img.shields.io/npm/l/@oiij/liquid-glass)](https://github.com/oiij/use/blob/main/packages/liquid-glass/LICENSE)

## 简介

基于单个 WebGL2 引擎绘制的 Vue 3 液态玻璃组件。玻璃会折射、弯曲并放大背后的页面内容，跟随指针膨胀，按住拖动时像凝胶一样拉伸。

样式由 `@oiij/css-render` 随包注入，使用方无需安装 UnoCSS 或 Tailwind。

## 特点

- **真实折射**：玻璃边缘弯曲背后的页面，而不是叠加半透明背景
- **两种外观**：`clear` 清透玻璃自动适配明暗；`tinted` 取宿主自身的 CSS 背景色
- **交互反馈**：悬停膨胀、按下放大、按住拖动跟随并回弹
- **文字切换**：标签变化时逐字从模糊中浮出，图标整体升起
- **优雅降级**：不支持 WebGL2 时保留宿主 CSS 外观；尊重 `prefers-reduced-motion`
- **样式自包含**：组件样式通过 `useStyle` 注入，`class` / `style` 仍可自由透传

## 安装

```bash
pnpm add @oiij/liquid-glass @oiij/css-render
```

## 依赖

- `vue`: ^3.5.42
- `@oiij/css-render`: ^0.0.16

## 快速开始

```vue
<script setup lang="ts">
import { GlassButton, GlassCard } from '@oiij/liquid-glass'
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <GlassButton>保存</GlassButton>
    <GlassButton material="tinted" class="bg-sky-500/60 text-white">
      着色玻璃
    </GlassButton>
  </div>

  <GlassCard>
    <h3>磨砂玻璃卡片</h3>
    <p>卡片背后的内容会被边缘弯曲，文字保持清晰。</p>
  </GlassCard>
</template>
```

## 组件

### GlassButton

会随指针膨胀的玻璃按钮，支持图标插槽与标签切换动画。

| 属性           | 类型                              | 默认值   | 说明                                   |
| -------------- | --------------------------------- | -------- | -------------------------------------- |
| `material`     | `'clear' \| 'tinted'`             | `clear`  | 玻璃外观。`tinted` 从宿主 CSS 背景取色 |
| `size`         | `'sm' \| 'md' \| 'lg' \| 'xl'`    | `md`     | 高度 32 / 40 / 48 / 64 px              |
| `iconPosition` | `'start' \| 'end'`                | `end`    | 图标插槽的位置                         |
| `tint`         | `number`                          | `0.6`    | 清透玻璃的底色覆盖程度（0–1）          |
| `pull`         | `boolean`                         | `true`   | 按住拖动时是否跟随指针并拉伸           |
| `tag`          | `string`                          | `button` | 渲染的标签名，可传 `a` 等              |
| `type`         | `'button' \| 'submit' \| 'reset'` | `button` | 仅 `tag="button"` 时生效               |
| `tempo`        | `'default' \| 'quick'`            | -        | `quick` 时标签/图标切换使用更快的时长  |

| 插槽      | 说明                                 |
| --------- | ------------------------------------ |
| `default` | 按钮文字或内容                       |
| `icon`    | 图标内容，位置由 `iconPosition` 决定 |

```vue
<GlassButton size="lg" @click="save">
  保存
</GlassButton>

<GlassButton material="tinted" class="bg-emerald-600 text-white" @click="publish">
  <template #icon>
    <span aria-hidden="true">★</span>
  </template>
  发布
</GlassButton>
```

着色玻璃的通透程度由背景色自身的透明度决定，例如 `bg-sky-500/60`。

### GlassCard

背景内容被边缘弯曲的磨砂卡片。

| 属性       | 类型                  | 默认值  | 说明                           |
| ---------- | --------------------- | ------- | ------------------------------ |
| `material` | `'clear' \| 'tinted'` | `clear` | 玻璃外观                       |
| `tint`     | `number`              | `0.85`  | 底色覆盖程度（0–1）            |
| `blur`     | `number`              | `3`     | 背景磨砂程度，单位 px          |
| `live`     | `boolean`             | `false` | 卡片后有内容移动时逐帧重绘背景 |
| `optics`   | `GlassOptics`         | -       | 微调底色、描边、弯曲、光与阴影 |

```vue
<GlassCard class="w-80 p-6">
  卡片内容
</GlassCard>
```

### GlassBadge

玻璃徽标，静止时文字在玻璃里循环滚动，悬停加速。

| 属性       | 类型     | 默认值   | 说明                 |
| ---------- | -------- | -------- | -------------------- |
| `dotColor` | `string` | 文字颜色 | 文字之间分隔点的颜色 |
| `speed`    | `number` | `0.4`    | 静止时文字滚动速度   |
| `tint`     | `number` | `0.82`   | 底色覆盖程度（0–1）  |

```vue
<GlassBadge>
New
</GlassBadge>

<GlassBadge dot-color="#f43f5e">
12 条新消息
</GlassBadge>
```

### GlassButtonGroup

把几个动作放进同一块玻璃；整个组只占一个 Tab 停靠点，方向键在元素间移动。

| 属性          | 类型                         | 默认值       | 说明                     |
| ------------- | ---------------------------- | ------------ | ------------------------ |
| `orientation` | `'horizontal' \| 'vertical'` | `horizontal` | 排列方向                 |
| `size`        | `'sm' \| 'md' \| 'lg'`       | `md`         | 组内元素高度             |
| `material`    | `'clear' \| 'tinted'`        | `tinted`     | 玻璃外观                 |
| `tint`        | `number`                     | -            | 着色玻璃的底色覆盖程度   |
| `disabled`    | `boolean`                    | `false`      | 禁用组内全部元素         |
| `loop`        | `boolean`                    | `true`       | 方向键到头是否循环       |
| `tempo`       | `'default' \| 'quick'`       | -            | 切换动画时长             |
| `bare`        | `boolean`                    | `false`      | 不绘制玻璃，仅作外层容器 |

```vue
<GlassButtonGroup>
  <GlassButtonGroupItem reveal="归档">📦</GlassButtonGroupItem>
  <GlassButtonGroupSeparator />
  <GlassButtonGroupItem reveal="报告">📊</GlassButtonGroupItem>
</GlassButtonGroup>
```

配合 `GlassButtonGroupItem`、`GlassButtonGroupSeparator`、`GlassButtonGroupText` 使用；组中组时给外层加 `bare`。

### GlassLayer

框架无关的玻璃层，放在任意宿主元素中即可获得玻璃效果。

| 属性        | 类型                  | 默认值  | 说明                                 |
| ----------- | --------------------- | ------- | ------------------------------------ |
| `material`  | `'clear' \| 'tinted'` | `clear` | 玻璃外观                             |
| `tint`      | `number`              | `0.6`   | 清透玻璃的底色覆盖程度（0–1）        |
| `blur`      | `number`              | `0`     | 清透玻璃的背景磨砂，单位 px          |
| `live`      | `boolean`             | `false` | 逐帧重绘背景，用于有动画的背景       |
| `disabled`  | `boolean`             | `false` | 关闭玻璃，保留宿主原本的 CSS 外观    |
| `swell`     | `boolean`             | `true`  | 悬停膨胀、按下放大                   |
| `pull`      | `boolean`             | `true`  | 按住拖动跟随；`swell=false` 时不生效 |
| `pulse`     | `unknown`             | -       | 传入变化的计数器，玻璃应答一次“轻点” |
| `pulseHold` | `number`              | `0.16`  | 轻点停留时长，单位秒                 |
| `optics`    | `GlassOptics`         | -       | 光学微调                             |

```vue
<template>
  <div data-glass-host class="relative rounded-2xl p-6">
    <GlassLayer :tint="0.4" :blur="4" />
    <p>任意宿主内容</p>
  </div>
</template>
```

使用约定：

- `GlassLayer` 必须是宿主的**第一个子节点**
- 宿主需要 `data-glass-host`，并自行提供定位上下文
- 玻璃绘制完成后宿主会带上 `data-glass-ready`，并自动设置 `data-glass-tone="light|dark"`

### GlassSwap

标签或内容变化时的入场动画：纯文本逐字从模糊中浮出，其它内容整体升起。

```vue
<GlassSwap>
  {{ saved ? '已保存' : '保存' }}
</GlassSwap>
```

## 明暗与色调

玻璃绘制完成后，宿主会自动获得：

- `data-glass-ready`：玻璃已接管外观
- 清透玻璃还会获得 `data-glass-tone="light"` / `"dark"`：玻璃自身色调，可用于选择可读的文字颜色

```css
[data-glass-host][data-glass-tone='dark'] {
  color: #fff;
}
```

暗色页面无需额外配置，引擎会按背景亮度自动判断；`GlassCard` 在暗色背景下的明暗切换需要重新挂载以重新取样。

## 样式覆盖

组件基础样式由 `@oiij/css-render` 注入，并尽量降低了优先级，因此仍可直接用工具类覆盖：

```vue
<GlassButton class="rounded-xl bg-white/30 text-neutral-900">
  自定义
</GlassButton>

<GlassCard class="rounded-3xl">
  自定义圆角
</GlassCard>
```

## 浏览器支持

- 需要 WebGL2；不可用时自动回退到宿主自身的 CSS 外观
- 尊重 `prefers-reduced-motion`
- 同一页面上的玻璃共享一个 WebGL2 引擎

## 文档

- [概览](https://oiij-use.vercel.app/liquid-glass/liquid-glass)
- [GlassButton](https://oiij-use.vercel.app/liquid-glass/glass-button)
- [GlassCard](https://oiij-use.vercel.app/liquid-glass/glass-card)
- [GlassBadge](https://oiij-use.vercel.app/liquid-glass/glass-badge)
- [GlassButtonGroup](https://oiij-use.vercel.app/liquid-glass/glass-button-group)
- [GlassLayer](https://oiij-use.vercel.app/liquid-glass/glass-layer)
- [GlassSwap](https://oiij-use.vercel.app/liquid-glass/glass-swap)

## 许可

[MIT](https://github.com/oiij/use/blob/main/packages/liquid-glass/LICENSE)

WebGL2 引擎与玻璃渲染逻辑移植自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（Copyright © 2026 Bilal Abdullah Gürşen，MIT），Vue 组件层由 oiij 重写。
