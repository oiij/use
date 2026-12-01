# @oiij/chrome-tabs

[![NPM version](https://img.shields.io/npm/v/@oiij/chrome-tabs)](https://www.npmjs.com/package/@oiij/chrome-tabs)
[![MIT-license](https://img.shields.io/npm/l/@oiij/chrome-tabs)](https://github.com/oiij/use/blob/main/packages/chrome-tabs/LICENSE)

## 简介

Use Chrome-Tabs 是一个仿 Chrome 风格的标签页组件，为 Vue 3 应用提供流畅的标签页管理体验，帮助开发者构建具有类似浏览器标签页功能的应用。

## 特点

- 🎨 还原 Chrome 浏览器标签页外观
- 🌗 内置浅色 / 深色主题，支持自定义调色板
- ✨ 流畅的进入、离开与排序过渡动画
- 🖱️ 支持图标、加载态、禁用、可关闭等标签状态
- ⌨️ 支持方向键、Home/End、Enter/Space、Delete 键盘操作
- ♿ 完整的 `tablist` / `tab` ARIA 语义
- 🪶 无额外运行时依赖，仅依赖 `vue` 与 workspace 内的 `@oiij/css-render`、`@oiij/use`
- 📉 支持 Tree Shaking

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/chrome-tabs

# 使用 npm
npm install @oiij/chrome-tabs

# 使用 yarn
yarn add @oiij/chrome-tabs
```

## 依赖

- `vue`: ^3.5.0
- `@oiij/css-render`: workspace:\*
- `@oiij/use`: workspace:\*

## 示例

### 基础使用

```vue
<script setup>
import { ChromeTabs } from '@oiij/chrome-tabs'
import { ref } from 'vue'

const value = ref('tab1')
const options = [
  { key: 'tab1', label: '标签1' },
  { key: 'tab2', label: '标签2' },
  { key: 'tab3', label: '标签3' },
]
</script>

<template>
  <ChromeTabs v-model:value="value" :options="options" />
</template>
```

### 深色主题与自定义颜色

```vue
<script setup>
import { ChromeTabs } from '@oiij/chrome-tabs'
import { ref } from 'vue'

const theme = ref('dark')
const value = ref('tab1')
const options = [
  { key: 'tab1', label: '标签1' },
  { key: 'tab2', label: '标签2' },
]
const colors = {
  background: '#E8F5E9',
  active: '#C8E6C9',
  primary: '#4CAF50',
  text: '#1B5E20',
}
const darkColors = {
  background: '#202124',
  active: '#35363A',
  primary: 'rgba(255, 255, 255, 0.12)',
  text: '#F1F1F1',
}
</script>

<template>
  <ChromeTabs
    v-model:value="value"
    :options="options"
    :theme="theme"
    :colors="colors"
    :dark-colors="darkColors"
  />
</template>
```

### 可关闭与可添加

```vue
<script setup>
import { ChromeTabs } from '@oiij/chrome-tabs'
import { reactive, ref } from 'vue'

const value = ref('tab1')
const options = reactive([
  { key: 'tab1', label: '标签1', closable: true },
])

function handleAdd() {
  const key = `tab${options.length + 1}`
  options.push({ key, label: key, closable: true })
  value.value = key
}

function handleClose(key) {
  const index = options.findIndex(item => item.key === key)
  if (index < 0)
    return
  options.splice(index, 1)
  if (value.value === key)
    value.value = options[Math.min(index, options.length - 1)]?.key ?? null
}
</script>

<template>
  <ChromeTabs
    v-model:value="value"
    :options="options"
    addable
    @add="handleAdd"
    @close="handleClose"
  />
</template>
```

### 图标与加载态

```vue
<script setup>
import { ChromeTabs } from '@oiij/chrome-tabs'
import { h, ref } from 'vue'
import HomeIcon from './icons/HomeIcon.vue'

const value = ref('home')
const options = [
  { key: 'home', label: '首页', icon: () => h(HomeIcon), closable: true },
  { key: 'loading', label: '加载中', loading: true },
  { key: 'disabled', label: '禁用', disabled: true },
]
</script>

<template>
  <ChromeTabs v-model:value="value" :options="options" />
</template>
```

## API

### `<ChromeTabs />`

Chrome 标签页组件。

#### Props

| 属性                | 类型                      | 默认值            | 说明                                                      |
| ------------------- | ------------------------- | ----------------- | --------------------------------------------------------- |
| `value`             | `TabItemKey \| null`      | `null`            | 当前激活的标签页键，支持 `v-model:value`                  |
| `options`           | `TabsOption[]`            | `[]`              | 标签页选项                                                |
| `colors`            | `TabsColors`              | -                 | 浅色主题颜色配置                                          |
| `darkColors`        | `TabsColors`              | -                 | 深色主题颜色配置，未提供时使用内置深色调色板              |
| `theme`             | `'light' \| 'dark'`       | `'light'`         | 主题                                                      |
| `dropdown`          | `boolean`                 | `false`           | 是否显示下拉按钮，点击触发 `dropdown` 事件                |
| `dropdownAriaLabel` | `string`                  | `'Show all tabs'` | 下拉按钮的无障碍标签                                      |
| `addable`           | `boolean`                 | `false`           | 是否显示添加按钮                                          |
| `addAriaLabel`      | `string`                  | `'Add tab'`       | 添加按钮的无障碍标签                                      |
| `loadingValue`      | `TabItemKey`              | -                 | 外部指定的加载中标签页键，与选项内的 `loading` 为“或”关系 |
| `iconSize`          | `number`                  | `20`              | 图标尺寸（px）                                            |
| `contentClass`      | `string`                  | -                 | 滚动内容区域类名                                          |
| `contentStyle`      | `CSSProperties \| string` | -                 | 滚动内容区域样式                                          |

#### Events

| 事件           | 参数                                               | 说明                           |
| -------------- | -------------------------------------------------- | ------------------------------ |
| `update:value` | `(value: TabItemKey \| null)`                      | 激活标签页变化时触发           |
| `click`        | `(key: TabItemKey, index: number, ev: MouseEvent)` | 点击标签页时触发               |
| `contextmenu`  | `(key: TabItemKey, index: number, ev: MouseEvent)` | 右键标签页时触发               |
| `close`        | `(key: TabItemKey, index: number, ev: Event)`      | 关闭标签页时触发（含键盘删除） |
| `add`          | -                                                  | 点击添加按钮时触发             |
| `dropdown`     | `(ev: MouseEvent)`                                 | 点击下拉按钮时触发             |

#### Slots

| 插槽     | 说明           |
| -------- | -------------- |
| `prefix` | 标签栏前缀内容 |
| `suffix` | 标签栏后缀内容 |

#### Expose

| 名称           | 类型                  | 说明                            |
| -------------- | --------------------- | ------------------------------- |
| `activeIndex`  | `number`              | 当前激活索引，无激活项时为 `-1` |
| `scrollToView` | `() => Promise<void>` | 滚动到当前激活标签              |

#### 键盘操作

| 按键                       | 行为                              |
| -------------------------- | --------------------------------- |
| `ArrowLeft` / `ArrowRight` | 切换到上一个 / 下一个可用标签     |
| `Home` / `End`             | 切换到首个 / 最后一个可用标签     |
| `Enter` / `Space`          | 激活当前聚焦标签                  |
| `Delete` / `Backspace`     | 关闭当前聚焦标签（需 `closable`） |

### `<ChromeTabItem />`

Chrome 标签页项组件，通常由 `ChromeTabs` 内部使用。

#### Props

| 属性        | 类型         | 默认值 | 说明                  |
| ----------- | ------------ | ------ | --------------------- |
| `option`    | `TabsOption` | -      | 标签页选项            |
| `itemKey`   | `TabItemKey` | -      | 标签页键              |
| `itemIndex` | `number`     | -      | 标签页索引            |
| `active`    | `boolean`    | -      | 是否为当前激活项      |
| `showLine`  | `boolean`    | -      | 是否展示右侧分隔线    |
| `loading`   | `boolean`    | -      | 是否处于加载态        |
| `focusable` | `boolean`    | -      | 是否可通过 Tab 键聚焦 |
| `iconSize`  | `number`     | `20`   | 图标尺寸（px）        |

#### Events

| 事件          | 参数               | 说明             |
| ------------- | ------------------ | ---------------- |
| `select`      | `(ev: MouseEvent)` | 点击标签页时触发 |
| `contextmenu` | `(ev: MouseEvent)` | 右键标签页时触发 |
| `close`       | `(ev: MouseEvent)` | 关闭标签页时触发 |

## 类型定义

```ts
import type { CSSProperties, VNodeChild } from 'vue'

type TabItemKey = string | number
type TabsTheme = 'light' | 'dark'

type TabsColors = {
  background?: string
  active?: string
  primary?: string
  text?: string
}

type TabsOption = {
  key: TabItemKey
  label: VNodeChild | ((key: TabItemKey, index: number) => VNodeChild)
  icon?: VNodeChild | ((key: TabItemKey, index: number) => VNodeChild)
  closable?: boolean | ((key: TabItemKey, index: number) => boolean)
  disabled?: boolean | ((key: TabItemKey, index: number) => boolean)
  loading?: boolean | ((key: TabItemKey, index: number) => boolean)
  loadingIcon?: VNodeChild | ((key: TabItemKey, index: number) => VNodeChild)
  onClick?: (key: TabItemKey, index: number, ev: MouseEvent) => void
  onContextMenu?: (key: TabItemKey, index: number, ev: MouseEvent) => void
  onClose?: (key: TabItemKey, index: number, ev: Event) => void
  class?: string
  style?: CSSProperties | string
}

type TabsProps = {
  value?: TabItemKey | null
  options?: TabsOption[]
  colors?: TabsColors
  darkColors?: TabsColors
  theme?: TabsTheme
  dropdown?: boolean
  dropdownAriaLabel?: string
  addable?: boolean
  addAriaLabel?: string
  loadingValue?: TabItemKey
  iconSize?: number
  contentClass?: string
  contentStyle?: CSSProperties | string
}
```

## 在线文档

[在线文档](https://oiij-use.vercel.app/chrome-tabs/chrome-tabs)
