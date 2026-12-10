# Tabs

## 功能描述

`Tabs` 使用 `options` 驱动渲染，内置滑动指示器动画（由 `motion-v` 提供），并支持 `light` / `dark` / `auto` 三种主题模式或完全自定义主题。

`auto` 模式会优先读取页面根元素上的 `data-theme`、`data-color-mode` 或 `dark` / `light` class，未检测到页面主题时回退到系统偏好，因此可以直接跟随 VitePress、Naive UI 等站点的暗色模式。

## 基本使用

<demo vue="./tabs.vue" title="Tabs" />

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

## 组件拆解

组件按职责拆分为三个部分：

- `Tabs`：根组件，负责 `options`、选中值、主题、滑动指示器与键盘导航
- `TabsTrigger`：单个标签，负责选中态、图标、文本与关闭按钮
- `TabsTriggerIcon`：标签图标，字符串按 CSS class 渲染，组件类型直接渲染

`TabsTrigger` 与 `TabsTriggerIcon` 由 `Tabs` 内部渲染，也可导出用于二次封装，但必须处于 `Tabs` 子树中。

### TabsTrigger

| 属性     | 类型         | 默认值 | 说明               |
| -------- | ------------ | ------ | ------------------ |
| `option` | `TabsOption` | -      | 标签项配置         |
| `index`  | `number`     | -      | 索引，用于键盘导航 |

### TabsTriggerIcon

| 属性   | 类型                   | 默认值 | 说明                |
| ------ | ---------------------- | ------ | ------------------- |
| `icon` | `string \| VNodeChild` | -      | 图标 class 或 VNode |

## Props

| 属性          | 类型                                                   | 默认值     | 说明                                       |
| ------------- | ------------------------------------------------------ | ---------- | ------------------------------------------ |
| `options`     | `TabsOption[]`                                         | -          | 标签项列表                                 |
| `value`       | `string`                                               | -          | 当前选中项的 `key`                         |
| `theme`       | `TabsThemeMode \| TabsTheme`                           | `auto`     | 主题模式，或直接传入自定义主题对象         |
| `variant`     | `'pill' \| 'underline' \| 'segment' \| 'chrome'`       | `pill`     | 标签样式变体                               |
| `icons`       | `'always' \| 'selected'`                               | `selected` | 图标显示模式                               |
| `beforeClose` | `(key: string, option: TabsOption) => boolean \| void` | -          | 关闭前拦截，返回 `false` 取消 `close` 事件 |

## Events

| 事件           | 参数                                | 说明                                                                  |
| -------------- | ----------------------------------- | --------------------------------------------------------------------- |
| `update:value` | `(value: string)`                   | 选中项变化，配合 `v-model:value` 使用                                 |
| `close`        | `(key: string, option: TabsOption)` | 点击可关闭项的关闭按钮；组件不会自行移除该项，可用 `beforeClose` 拦截 |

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

type TabsTheme = {
  mode?: TabsThemeMode
  background?: string
  foreground?: string
  activeBackground?: string
  activeForeground?: string
  border?: string
  hoverBackground?: string
  closeColor?: string
  shadow?: string
}
```

## 样式变体

- `variant="pill"`：胶囊背景 + 滑动指示器（默认）
- `variant="underline"`：底部下划线指示器
- `variant="segment"`：等宽、无间隙的分段控件，占满容器宽度
- `variant="chrome"`：类似 Chrome 标签栏的凸型标签，选中背景由 SVG 绘制

```vue
<Tabs v-model:value="value" :options="options" variant="underline" />

<Tabs v-model:value="value" :options="options" variant="segment" />

<Tabs v-model:value="value" :options="options" variant="chrome" />
```

## 图标模式

- `icons="selected"`：仅选中标签显示图标，切换时执行弹簧动画（默认）
- `icons="always"`：所有标签始终显示图标

```vue
<Tabs v-model:value="value" :options="options" icons="always" />
```

## 禁用项

在 `options` 中为某项设置 `disabled: true` 即可禁用，禁用项不可点击、不可聚焦，键盘导航会自动跳过。

`disabled` 与 `closable` 也支持函数形式，接收当前 option：

```ts
const options = [
  { key: 'a', label: '可用' },
  { key: 'b', label: '禁用', disabled: option => option.key === 'b' },
  { key: 'c', label: '可关闭', closable: option => option.key !== 'a' },
]
```

## 关闭拦截

通过 `beforeClose` 在关闭前拦截，返回 `false` 时不会触发 `close`：

```vue
<script setup lang="ts">
function beforeClose(key: string): boolean {
  return key !== 'locked'
}
</script>

<Tabs :options="options" :before-close="beforeClose" @close="handleClose" />
```

## 原生事件

`option.props` 会透传到标签根元素，可绑定 `onClick` 等原生事件。在 `onClick` 中调用 `event.preventDefault()` 可阻止选中：

```ts
const options = shallowRef<TabsOption[]>([
  {
    key: 'a',
    label: 'A',
    props: {
      title: '原生提示',
      onClick: (event: MouseEvent) => event.preventDefault(),
    },
  },
])
```

## 加载状态

`loading: true` 时标签显示 spinner，并阻止选中、键盘聚焦与关闭。`loading` 也可以是函数，接收当前 option：

```ts
const options = [
  { key: 'a', label: '可用' },
  { key: 'b', label: '加载中', loading: option => option.key === 'b' },
  { key: 'c', label: '按条件加载', loading: option => option.key === 'c' && isSyncing.value },
]
```

## 主题

- `theme="light"`：始终使用亮色主题
- `theme="dark"`：始终使用暗色主题
- `theme="auto"`：跟随页面暗色模式
- `theme="{ ... }"`：自定义主题，`mode` 默认为 `auto`，未提供的字段回退到对应模式的默认色值

内置 `light` / `dark` 色板对齐 beui tabs 的 `card`、`muted-foreground`、`primary`、`primary-foreground`、`border` 设计令牌。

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

## 图标

`icon` 传入字符串时按 CSS class 渲染，适合 UnoCSS 图标类；`label` 与 `icon` 也可以传入 VNode 内容：

```vue
<script setup lang="ts">
import { Tabs } from '@oiij/tabs'
import { h } from 'vue'

const options = [
  { key: 'a', label: 'Class 图标', icon: 'i-simple-icons-vuedotjs' },
  {
    key: 'b',
    label: h('strong', 'VNode 标签'),
    icon: h('span', { class: 'i-simple-icons-github' }),
  },
]
</script>
```

## 横向滚动

当标签总宽度超出容器时，标签栏两侧会出现左右滚动按钮：

- 仅在对应方向仍有隐藏内容时显示，到达边缘后自动隐藏
- 点击按可视宽度的 80% 平滑滚动
- 支持鼠标滚轮纵向滚动平滑转为横向滚动，到达边缘后恢复页面滚动
- 边缘使用渐隐遮罩提示还有更多内容
- 开启 `prefers-reduced-motion: reduce` 时改为即时滚动

## 动画

- 选中背景使用 `motion-v` 的 spring 动画在标签之间滑动
- 组件会监听容器与标签尺寸变化，文本、图标或窗口尺寸变化后自动重新测量
- 标签过多时支持横向滚动，指示器坐标始终与选中项对齐
- 开启 `prefers-reduced-motion: reduce` 时自动关闭滑动动画

## 无障碍

- 使用 `role="tablist"` / `role="tab"` 与 `aria-selected`
- 支持 `ArrowLeft` / `ArrowRight` / `Home` / `End` 切换，`Enter` / `Space` 选中
- 关闭按钮带有 `aria-label`

## 样式

组件样式通过 `@oiij/css-render` 自动注入，无需额外引入 CSS 文件。需要提前注入时可使用：

```ts
import { useTabsStyle } from '@oiij/tabs'

useTabsStyle()
```
