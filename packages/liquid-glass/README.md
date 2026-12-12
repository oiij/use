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
- **统一受控 API**：双向绑定统一用 `v-model:value`（浮层用 `v-model:open`），变更时同时触发 `update:value` 与 `updateValue`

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

## 受控用法

所有双向绑定组件统一使用 `v-model:value`（浮层类使用 `v-model:open`），值变化时同时触发 `update:value` 与 `updateValue`，两者参数一致，可任选其一监听：

```vue
<script setup lang="ts">
import { GlassInput, GlassSwitch } from '@oiij/liquid-glass'
import { ref } from 'vue'

const email = ref('')
const notify = ref(true)
</script>

<template>
  <GlassInput v-model:value="email" placeholder="Email" />
  <GlassSwitch v-model:value="notify" label="通知" @update:value="save" />

  <!-- 与 v-model:value 等价的展开写法 -->
  <GlassInput :value="email" @update:value="email = $event" />
</template>
```

非受控时用 `defaultValue` / `defaultChecked` / `defaultOpen` 提供初始值。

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

### GlassInput

玻璃输入框，带清透边框与清除液滴，校验失败时可横向抖动。

| 属性        | 类型                   | 默认值 | 说明                   |
| ----------- | ---------------------- | ------ | ---------------------- |
| `value`     | `string`               | -      | `v-model:value` 绑定值 |
| `size`      | `'sm' \| 'md' \| 'lg'` | `md`   | 高度 32 / 40 / 48 px   |
| `clearable` | `boolean`              | `true` | 有内容时显示清除按钮   |
| `shake`     | `boolean`              | `true` | 校验失败时横向抖动     |

值变化时触发 `update:value` 与 `updateValue`，点击清除额外触发 `clear`。

```vue
<GlassInput v-model:value="email" type="email" placeholder="Email" />
```

### GlassSelect

下拉选择器，选项在玻璃表面中展开，支持键盘导航与首字母跳转。

```vue
<GlassSelect v-model:value="value" label="配送方式" placeholder="选择一种" :options="options" />
```

`options` 为 `{ value, label }[]`；`value` 为 `string | null`。

### GlassSlider

可以用指针拖动、也可以点击轨道跳转的玻璃滑块。

```vue
<GlassSlider v-model:value="volume" label="音量" :min="0" :max="100" :step="1" />
```

值变化时触发 `update:value` / `updateValue` 与 `change`。

### GlassSwitch

带标签与说明的玻璃开关。

```vue
<GlassSwitch v-model:value="wifi" label="Wi-Fi" description="连接可用网络" />
```

`value` 为 `boolean`，非受控时用 `default-checked` 设置初始状态。

### GlassCheckbox

玻璃复选框，选中时对勾沿填充进度描绘。

```vue
<GlassCheckbox v-model:value="remember" label="记住我" />
```

### GlassTabs

带滑动玻璃镜片的标签栏，支持横向 / 纵向排列与三种尺寸。

```vue
<GlassTabs v-model:value="view" :options="views" />
```

`options` 为 `{ value, label, icon? }[]`，`T` 从 `value` 自动推断；切换时触发 `update:value` / `updateValue` 与 `change`。

### GlassPopup

浮层底座：内容 `Teleport` 到 `body`，用 `position: fixed` 贴着触发器，不会被父级 `overflow: hidden` 裁掉。出场方式有 `stretch`（默认）、`morph`（触发器自己变成表面，配合 `over`）与 `grow`。

```vue
<GlassPopup v-model:open="open" opening="morph" over="center">
  <template #trigger="{ attrs }">
    <button v-bind="attrs">提醒我</button>
  </template>

  <template #content="{ close }">
    <div data-glass-list class="lg-popup__list">
      <button role="menuitem" :style="{ '--glass-i': 0 }" @click="close">
        一小时后
      </button>
    </div>
  </template>
</GlassPopup>
```

内容容器加 `data-glass-list`（或 `role="listbox"` / `role="menu"`），每一项加 `role="menuitem"` / `role="option"` 并用 `--glass-i` 标明出场顺序，内容才会跟着玻璃一起入场。

### GlassPopover

气泡卡片，结构与 `GlassPopup` 一致，内容整体跟随玻璃淡入并缩放。

```vue
<GlassPopover v-model:open="open">
  <template #trigger="{ attrs }">
    <button v-bind="attrs">详情</button>
  </template>

  气泡内容
</GlassPopover>
```

### GlassMenu / GlassDropdownMenu

带玻璃菜单表面的菜单与下拉菜单，`v-model:open` 控制展开。配合 `GlassMenuItem`、`GlassMenuCheckboxItem`、`GlassMenuRadioGroup` + `GlassMenuRadioItem`、`GlassMenuLabel`、`GlassMenuGroup`、`GlassMenuSeparator`、`GlassMenuShortcut`、`GlassMenuSub` 使用。

```vue
<GlassMenu v-model:open="open">
  <template #trigger="{ attrs }">
    <button v-bind="attrs">视图</button>
  </template>

  <GlassMenuGroup>
    <GlassMenuLabel>显示</GlassMenuLabel>
    <GlassMenuCheckboxItem v-model:value="sidebar" :index="0">
      侧边栏
    </GlassMenuCheckboxItem>
  </GlassMenuGroup>

  <GlassMenuSeparator :index="1" />

  <GlassMenuRadioGroup v-model:value="sort">
    <GlassMenuRadioItem value="name" :index="2">
      名称
    </GlassMenuRadioItem>
  </GlassMenuRadioGroup>
</GlassMenu>
```

### GlassLens

把标签栏的选中高亮变成一块会移动、膨胀、折射的玻璃镜片。镜片必须作为容器的**第一个子元素**，容器处在定位上下文中：

```vue
<div role="radiogroup" data-glass-host class="bar">
  <GlassLens :value="value" />
  <button v-for="option in options" :key="option.value" role="radio" :aria-checked="value === option.value" @click="value = option.value">
    <span v-if="value === option.value" data-glass-highlight class="highlight" />
    <span class="label">{{ option.label }}</span>
  </button>
</div>
```

### GlassReveal

图标与词之间的展开/叠化切换，按钮按内容生长，边缘裁切词。

```vue
<GlassReveal :shown="open" keep>
  <GlassIcon name="bell" :size="18" />
  <template #word>
    通知
  </template>
</GlassReveal>
```

`GlassButtonGroupItem` 的 `reveal` 内部已经使用 `keep` 模式，通常无需手动组合。

### GlassIcon

随玻璃色调自动配色的图标。

```vue
<GlassIcon name="bell" :size="18" />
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

组件自身的配色（文字、轨道、浮层兜底底色等）按下面的顺序取明暗：

1. 最近的 `data-theme="light"` / `data-theme="dark"`（局部覆盖）
2. 页面上的 `.dark` / `.light` 类（Tailwind、shadcn、VitePress 等约定）
3. 页面声明的 `color-scheme`：`dark` 用暗色，`light dark` 跟随系统偏好，未声明时用亮色

```vue
<!-- 跟随页面或系统 -->
<GlassTabs :options="options" />

<!-- 局部强制深色，页面其余部分不受影响 -->
<div data-theme="dark">
  <GlassTabs :options="options" />
</div>
```

不做任何配置时，`.dark` 类的切换（文档站明暗开关）会立即生效；希望跟随系统偏好，在根节点声明一次 `color-scheme: light dark` 即可。需要局部固定时用 `.light` / `.dark` 或 `data-theme` 包一层。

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
- [GlassInput](https://oiij-use.vercel.app/liquid-glass/glass-input)
- [GlassSelect](https://oiij-use.vercel.app/liquid-glass/glass-select)
- [GlassSlider](https://oiij-use.vercel.app/liquid-glass/glass-slider)
- [GlassSwitch](https://oiij-use.vercel.app/liquid-glass/glass-switch)
- [GlassCheckbox](https://oiij-use.vercel.app/liquid-glass/glass-checkbox)
- [GlassTabs](https://oiij-use.vercel.app/liquid-glass/glass-tabs)
- [GlassPopup](https://oiij-use.vercel.app/liquid-glass/glass-popup)
- [GlassPopover](https://oiij-use.vercel.app/liquid-glass/glass-popover)
- [GlassMenu](https://oiij-use.vercel.app/liquid-glass/glass-menu)
- [GlassDropdownMenu](https://oiij-use.vercel.app/liquid-glass/glass-dropdown-menu)
- [GlassLens](https://oiij-use.vercel.app/liquid-glass/glass-lens)
- [GlassReveal](https://oiij-use.vercel.app/liquid-glass/glass-reveal)
- [GlassIcon](https://oiij-use.vercel.app/liquid-glass/glass-icon)

## 许可

[MIT](https://github.com/oiij/use/blob/main/packages/liquid-glass/LICENSE)

WebGL2 引擎与玻璃渲染逻辑移植自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（Copyright © 2026 Bilal Abdullah Gürşen，MIT），Vue 组件层由 oiij 重写。
