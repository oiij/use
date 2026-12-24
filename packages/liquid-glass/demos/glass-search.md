# GlassSearch

## 功能描述

同时查好几层内容的搜索字段：空着等待时，层会从末端冒成一颗颗液滴；一输入，液滴回吸，字段向下长成结果。字段与结果共用一块玻璃：始终按 48px 的高度着色（`restHeight`），所以展开后边缘、弯曲与阴影还是那一条胶囊的样子。答过的层在结果上方排成标签，点液滴或标签就只看那一层。

<demo vue="./glass-search.vue" title="GlassSearch" />

## 基本使用

```vue
<script setup lang="ts">
import type { GlassSearchLayer } from '@oiij/liquid-glass'
import { GlassSearch } from '@oiij/liquid-glass'

const layers: GlassSearchLayer[] = [
  {
    value: 'apps',
    label: '应用',
    icon: LayoutGrid,
    items: [
      { value: 'notes', label: '备忘' },
      { value: 'quran', label: 'Quran', keywords: ['mushaf'] },
    ],
  },
  {
    value: 'files',
    label: '文件',
    icon: Folder,
    search: async (query, signal) => {
      const response = await fetch(`/api/files?q=${encodeURIComponent(query)}`, { signal })
      return response.json()
    },
  },
]
</script>

<template>
  <GlassSearch
    label="Search"
    placeholder="搜索"
    :layers="layers"
    :action="(item, layer) => open(layer.value, item.value)"
  />
</template>
```

## Layers

一层是一种可以查的东西。有 `items` 就表示结果已经在手上，输入时按相关度排序；有 `search` 表示要等，它收到输入内容与 `AbortSignal`，输入或层一变就中止上一次，结果到达后才并入列表（只排序，不再过滤）。

```ts
type GlassSearchLayer = {
  value: string
  label: string
  icon: Component
  items?: GlassSearchItem[]
  search?: (query: string, signal: AbortSignal) => Promise<GlassSearchItem[]>
}
```

- 相关度：`label` 开头最重（5），其次是词首（4）、包含（3）、`keywords`（2）；比较前做 NFKD 折叠，忽略大小写与变音（`sik` 能找到 `Şikâyet`）。
- 分高的在前，同分保持层的顺序；`limit` 只截列表，不截「哪些层答过」，所以被截掉的层仍会出现在标签里。
- 最多四层会冒成液滴，且字段要留出 `120px` 的输入空间；层更多时（或字段更窄时）其余只以标签出现。

## Props

| 属性           | 类型                       | 默认值       | 说明                                                          |
| -------------- | -------------------------- | ------------ | ------------------------------------------------------------- |
| `layers`       | `GlassSearchLayer[]`       | —            | 要搜索的层，按顺序                                            |
| `label`        | `string`                   | —            | 字段的无障碍名称                                              |
| `placeholder`  | `string`                   | `''`         | 空字段时的占位文案，放不下时循环流动                          |
| `query`        | `string`                   | —            | `v-model:query`，输入内容（不传则自己维护）                   |
| `defaultQuery` | `string`                   | `''`         | 非受控模式的初始值                                            |
| `action`       | `(item, layer) => unknown` | —            | 选中结果时调用；返回 Promise 时等它结束再清空查询             |
| `defaultLayer` | `string \| null`           | `null`       | 一开始只看这一层，`null` 看所有层                             |
| `layersAfter`  | `number`                   | `2000`       | 空字段在聚焦或悬停下等多久才让层冒出液滴（ms）                |
| `arrive`       | `boolean`                  | `false`      | 挂载时播放入场：略大、带模糊地落下                            |
| `empty`        | `string`                   | `'没有结果'` | 没有匹配时的提示                                              |
| `limit`        | `number`                   | `50`         | 最多同时列出的结果数                                          |
| `material`     | `'clear' \| 'tinted'`      | `'clear'`    | 玻璃外观（`tinted` 取组件上 `class` 里的 `bg-*`）             |
| `tint`         | `number`                   | `0.74`       | 清透玻璃的底色覆盖程度（0–1）                                 |
| `blur`         | `number`                   | `3.5`        | 清透玻璃的磨砂程度（px）                                      |
| `optics`       | `GlassOptics`              | —            | 微调玻璃：底色、描边、磨砂、弯曲、光与阴影                    |
| `tempo`        | `'default' \| 'quick'`     | —            | `quick`：250ms 开 / 200ms 关，不传跟随页面（`setGlassTempo`） |
| `surface` | `'frosted' \| 'hybrid' \| 'clear'` | - | 用哪套玻璃；不写是本引擎的清透玻璃（`liquid`） |

宽度是使用方的事：没传 `w-*` 或 `max-w-full` 时默认 `20rem`。组件在页面里始终只占 48px 高，展开的结果绝对定位压在页面内容之上（`z-index: 20`），所以展开不会推动下面的内容。

## Events

| 事件           | 参数                                               | 说明                            |
| -------------- | -------------------------------------------------- | ------------------------------- |
| `update:query` | `(query: string)`                                  | 输入内容变化（`v-model:query`） |
| `queryChange`  | `(query: string)`                                  | 与 `update:query` 同时触发      |
| `layerChange`  | `(layer: string \| null)`                          | 只在某一层里查找 / 放开时触发   |
| `action`       | `(item: GlassSearchItem, layer: GlassSearchLayer)` | 选中一条结果（`Enter` 或点击）  |

`action` 属性与事件并存：属性可以返回 Promise（等它结束后清空查询、失败则保留文字），事件只是通知。

## Slots

| 插槽    | 说明                   |
| ------- | ---------------------- |
| `empty` | 覆盖无结果时的提示内容 |

## Expose

| 方法 / 属性 | 类型                       | 说明           |
| ----------- | -------------------------- | -------------- |
| `focus()`   | `() => void`               | 聚焦输入框     |
| `blur()`    | `() => void`               | 让输入框失焦   |
| `input`     | `HTMLInputElement \| null` | 内部原生 input |

## 类型定义

```ts
import type { Component } from 'vue'

type GlassSearchItem = {
  value: string
  label: string
  description?: string
  icon?: Component
  keywords?: string[]
  disabled?: boolean
}

type GlassSearchLayer = {
  value: string
  label: string
  icon: Component
  items?: GlassSearchItem[]
  search?: (query: string, signal: AbortSignal) => Promise<GlassSearchItem[]>
}
```

## 行为与无障碍

- 收起时的结果是一张静态图：玻璃从下方合上，边缘把结果切掉而不是让它们淡出，合上后才释放。
- 结果高度用弹簧逐帧写到宿主上（`opening` / `closing`），切结果的容器比宿主慢一帧；已经打开并停稳时直接给新高度，打字时字段不会每一键都滑一下。
- 液滴回吸时，输入的可用宽度先让回来，字段等 `meltMs` 之后才长高。
- 占位文案按文字区域的宽度判断：放不下时以 `44px/s` 从右往左循环流动，两端 14px 渐隐。
- 输入框是 `role="combobox"`、指向 `role="listbox"` 的列表；焦点始终在输入框，`aria-activedescendant` 指向高亮项，结果数量在输入停顿后由 `aria-live` 播报。
- `↑` `↓` `Home` `End` 在可用结果间移动高亮，`Enter` 执行高亮项，`Tab` / 行尾 `→` 接受补全。
- `Esc` 先清空输入，空输入下再放开选定的层；`Backspace` 在空输入下也放开选定的层。
- `Esc` 在 window 的捕获阶段处理，放在 `GlassDialog` 里只会收起搜索，不会连带关掉外层对话框。
- 有 `prefers-reduced-motion: reduce` 时高度直接落位、液滴不再冒、`arrive` 只淡入。
- 没有 WebGL2 时就是一块磨砂字段，末端是圆形按钮。

## 与上游差异

上游的行为层（列表、高亮、方向键、`Enter`、播报、ARIA）来自 UI SDK 的 `Command`，本仓库没有该依赖，键盘、高亮与 ARIA 全部自己实现，行为对齐文档描述。其余差异：

- `icon` 用 Vue 组件（`<component :is="icon" />`），上游是 `ReactNode`；示例里可用 `h('svg', …)` 或内联图标组件。
- `empty` 是字符串 + `empty` 插槽（上游是 `ReactNode`），默认值改为中文「没有结果」。
- 额外提供 `v-model:query`、`defaultQuery` 与 `action` 属性，便于在 Vue 里受控与等待；其余属性（含常量与时间）与上游一致。
- 入场动画用 Web Animations API 播放（`packages` 内不能用 `@keyframes`），效果与上游的 `glass-search-in` 相同。
