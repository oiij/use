# @oiij/tabs

[![NPM version](https://img.shields.io/npm/v/@oiij/tabs)](https://www.npmjs.com/package/@oiij/tabs)
[![MIT-license](https://img.shields.io/npm/l/@oiij/tabs)](https://github.com/oiij/use/blob/main/packages/tabs/LICENSE)

## 简介

`@oiij/tabs` 是一个使用 `options` 驱动的 Vue 3 标签页组件，选中背景由 `motion-v` 提供弹簧动画，并内置 `light` / `dark` / `auto` 主题与自定义主题能力。

## 特点

- `options` 驱动，支持 `key`、`label`、`icon`、`closable`
- `theme="auto"` 自动跟随页面暗色模式
- 支持直接传入自定义主题对象
- `motion-v` 滑动指示器，自动处理尺寸与滚动变化
- 标签溢出时显示左右滚动按钮与边缘渐隐
- `prefers-reduced-motion` 自动降级
- 键盘导航与 ARIA 语义
- 样式通过 `@oiij/css-render` 自动注入

## 安装

```bash
pnpm add @oiij/tabs motion-v @vueuse/core @oiij/css-render
```

## 快速开始

```vue
<script setup lang="ts">
import type { TabsOption } from '@oiij/tabs'
import { Tabs } from '@oiij/tabs'
import { ref } from 'vue'

const options: TabsOption[] = [
  { key: 'overview', label: '概览', icon: 'i-simple-icons-vuedotjs' },
  { key: 'members', label: '成员' },
  { key: 'settings', label: '设置', closable: true },
]

const value = ref('overview')

function handleClose(key: string) {
  options.splice(options.findIndex(option => option.key === key), 1)
  if (value.value === key)
    value.value = options[0]?.key ?? ''
}
</script>

<template>
  <Tabs
    v-model:value="value"
    :options="options"
    @close="handleClose"
  />
</template>
```

## 组件

- `Tabs`：根组件，options 驱动、主题与滑动指示器
- `TabsTrigger`：单个标签，负责选中态、图标与关闭按钮
- `TabsTriggerIcon`：图标渲染，支持 CSS class 与 VNode

`TabsTrigger` / `TabsTriggerIcon` 由 `Tabs` 内部使用，也可导出用于二次封装，但必须处于 `Tabs` 子树中。

## Props

| 属性          | 类型                                             | 默认值     | 说明                     |
| ------------- | ------------------------------------------------ | ---------- | ------------------------ |
| `options`     | `TabsOption[]`                                   | -          | 标签项列表               |
| `value`       | `string`                                         | -          | 当前选中项的 `key`       |
| `theme`       | `TabsThemeMode \| TabsTheme`                     | `auto`     | 主题模式或自定义主题对象 |
| `variant`     | `'pill' \| 'underline' \| 'segment' \| 'chrome'` | `pill`     | 标签样式变体             |
| `icons`       | `'always' \| 'selected'`                         | `selected` | 图标显示模式             |
| `beforeClose` | `(key, option) => boolean \| void`               | -          | 返回 `false` 拦截关闭    |

## Events

| 事件           | 参数                                | 说明                                                        |
| -------------- | ----------------------------------- | ----------------------------------------------------------- |
| `update:value` | `(value: string)`                   | 选中项变化                                                  |
| `close`        | `(key: string, option: TabsOption)` | 点击关闭按钮；可用 `beforeClose` 拦截，组件不会自行移除选项 |

## 主题

- `light`：亮色主题
- `dark`：暗色主题
- `auto`：读取页面根元素的 `data-theme` / `data-color-mode` / `dark` class，回退到系统偏好
- 传入对象：支持覆盖 `background`、`foreground`、`activeBackground`、`activeForeground`、`border`、`hoverBackground`、`closeColor`、`shadow`

```vue
<Tabs
  v-model:value="value"
  :options="options"
  :theme="{
    mode: 'dark',
    background: '#1e1b4b',
    activeBackground: '#6366f1',
    activeForeground: '#ffffff',
  }"
/>
```

## 类型

```ts
type TabsThemeMode = 'light' | 'dark' | 'auto'

type TabsOption = {
  key: string
  label: string | VNodeChild
  icon?: string | VNodeChild
  closable?: boolean | ((option: TabsOption) => boolean)
  disabled?: boolean | ((option: TabsOption) => boolean)
  props?: Record<string, unknown>
  loading?: boolean | ((option: TabsOption) => boolean)
}

type TabsVariant = 'pill' | 'underline' | 'segment' | 'chrome'
type TabsIconMode = 'always' | 'selected'
```

## 样式

组件样式通过 `@oiij/css-render` 自动注入，无需额外引入 CSS 文件。需要手动控制注入时机时：

```ts
import { useTabsStyle } from '@oiij/tabs'

useTabsStyle()
```

## 许可证

[MIT](https://github.com/oiij/use/blob/main/packages/tabs/LICENSE)
