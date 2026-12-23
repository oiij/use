# CopyButton 复制按钮

## 功能描述

**CopyButton** 是一个功能强大的复制按钮组件，提供了完整的复制功能，包括文本复制、复制反馈、自定义提示等特性。它基于 Naive UI 的 Button 和 Tooltip 组件实现，为 Vue 应用提供了流畅的复制操作体验。

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/naive-ui

# 使用 npm
npm install @oiij/naive-ui

# 使用 yarn
yarn add @oiij/naive-ui
```

## 依赖

- `vue`: ^3.5.0
- `naive-ui`: ^2.45.0
- `@vueuse/core`: ^14.0.0

## 基本使用

<demo vue="./copy-button.vue" title="CopyButton" />

## API

### `<CopyButton />`

复制按钮组件。

#### Props

| 属性              | 类型                  | 默认值        | 说明                                                            |
| ----------------- | --------------------- | ------------- | --------------------------------------------------------------- |
| `value`           | `string`              | -             | 要复制的值                                                      |
| `config`          | `UseClipboardOptions` | -             | 复制配置，透传给 `useClipboard`                                  |
| `tooltipProps`    | `TooltipProps`        | -             | 提示框配置                                                      |
| `buttonProps`     | `ButtonProps`         | -             | 按钮配置                                                        |
| `showTooltip`     | `boolean`             | `true`        | 是否显示悬浮提示，`false` 时提示层被禁用（不弹层）               |
| `successIcon`     | `boolean`             | `true`        | 复制成功后图标是否切换为对勾                                    |
| `successDuration` | `number`              | `1500`        | 对勾显示时长（毫秒），`0` 表示保持到下一次复制                   |
| `tooltip`         | `string`              | `'复制'`      | 未复制时的提示文案                                              |
| `successTooltip`  | `string`              | `'复制成功'`  | 复制成功后的提示文案                                            |

#### Events

| 事件     | 参数              | 说明           |
| -------- | ----------------- | -------------- |
| `copied` | `(value: string)` | 复制成功时触发 |

#### Slots

| 插槽           | 说明                       |
| -------------- | -------------------------- |
| `default`      | 自定义按钮文字             |
| `icon`         | 未复制时的图标             |
| `success-icon` | 复制成功后替换的对勾图标   |
| `tooltip`      | 自定义提示框内容           |

> `buttonProps` 的样式变体以用户为准：默认只注入 `size: 'tiny'` 与 `quaternary: true`；一旦传入 `secondary` / `tertiary` / `quaternary` / `dashed` / `ghost` / `text` 中任意一个，就不再注入 `quaternary`，避免 naive-ui 的 `[naive/button]` 互斥告警（`dashed`、`ghost`、`text` 不能与 `secondary`、`tertiary`、`quaternary` 同用）。`aria-label` 默认取当前提示文案，也可在 `buttonProps` 里自定义。

## 类型定义

```ts
export type CopyButtonProps = {
  /**
   * 要复制的值
   */
  value?: string
  /**
   * 剪贴板配置选项
   */
  config?: UseClipboardOptions<string | undefined>
  /**
   * 提示框属性
   */
  tooltipProps?: TooltipProps
  /**
   * 按钮属性
   */
  buttonProps?: ButtonProps
  /**
   * 是否显示悬浮提示
   * @default true
   */
  showTooltip?: boolean
  /**
   * 复制成功后图标是否切换为对勾
   * @default true
   */
  successIcon?: boolean
  /**
   * 对勾显示的时长（毫秒），0 表示保持到下一次复制
   * @default 1500
   */
  successDuration?: number
  /**
   * 未复制时的提示文案
   * @default '复制'
   */
  tooltip?: string
  /**
   * 复制成功后的提示文案
   * @default '复制成功'
   */
  successTooltip?: string
}
```

## 使用示例

### 基础用法

```vue
<script setup>
import { CopyButton } from '@oiij/naive-ui'

const text = '要复制的文本'
</script>

<template>
  <CopyButton :value="text" />
</template>
```

### 自定义按钮

```vue
<script setup>
import { CopyButton } from '@oiij/naive-ui'
</script>

<template>
  <CopyButton value="复制内容" :button-props="{ type: 'primary' }">
    点击复制
  </CopyButton>
</template>
```

### 监听复制事件

```vue
<script setup>
import { CopyButton } from '@oiij/naive-ui'

function handleCopied(value) {
  console.log('复制成功:', value)
}
</script>

<template>
  <CopyButton value="复制内容" @copied="handleCopied" />
</template>
```

### 复制成功后图标变对勾

默认行为：点一下复制，图标切成对勾并弹入，`successDuration` 毫秒后自动还原。

```vue
<script setup>
import { CopyButton } from '@oiij/naive-ui'
</script>

<template>
  <!-- 默认 1500ms 后还原 -->
  <CopyButton value="默认 1.5 秒后还原" />

  <!-- 3 秒后还原 -->
  <CopyButton value="3 秒后还原" :success-duration="3000" />

  <!-- 0 表示保持对勾，直到下一次复制 -->
  <CopyButton value="保持对勾" :success-duration="0" />

  <!-- 关掉图标切换，只保留提示文案变化 -->
  <CopyButton value="只改文案" :success-icon="false" />
</template>
```

### 关闭提示层

`showTooltip` 为 `false` 时不渲染悬浮提示，反馈完全交给对勾图标，适合密集工具栏。

```vue
<template>
  <CopyButton value="无提示层" :show-tooltip="false" />
</template>
```

### 自定义文案、对勾图标与提示内容

```vue
<template>
  <CopyButton
    value="自定义反馈"
    tooltip="复制这段文本"
    success-tooltip="已复制"
  >
    <template #success-icon>
      <span class="my-check">✓</span>
    </template>
    <template #tooltip>
      点我复制 <b>命令</b>
    </template>
  </CopyButton>
</template>
```

> `#tooltip` 插槽会替换整段提示内容，自定义后 `tooltip` / `successTooltip` 文案不再生效。
