# Sender 发送框

## 功能描述

**Sender** 是对话场景的输入发送组件，基于 Naive UI 的 `NInput` 实现多行输入与自适应高度，右下角提供发送按钮；`loading` 为 `true` 时发送按钮内展示 `NSpin` 加载动画，点击可取消发送。组件支持 `Enter` / `Shift + Enter` 两种提交方式、工具区与按钮插槽自定义、禁用与最大长度限制，适合与 `Bubble`、`ConversationList` 组合构建完整的 LLM 对话界面。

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

## 基本使用

<demo vue="./sender.vue" title="Sender" />

## API

### `<Sender />`

发送框组件。

#### Props

| 属性          | 类型                      | 默认值                       | 说明                                     |
| ------------- | ------------------------- | ---------------------------- | ---------------------------------------- |
| `value`       | `string`                  | `''`                         | 输入框的值，支持 `v-model:value`         |
| `placeholder` | `string`                  | `''`                         | 占位符文本                               |
| `submitType`  | `'enter' \| 'shiftEnter'` | `'enter'`                    | 键盘提交方式                             |
| `loading`     | `boolean`                 | `false`                      | 是否处于发送中，发送中时按钮展示加载动画 |
| `disabled`    | `boolean`                 | `false`                      | 是否禁用输入与发送                       |
| `maxLength`   | `number`                  | `undefined`                  | 最大输入长度，不传则不限制               |
| `autosize`    | `InputProps['autosize']`  | `{ minRows: 1, maxRows: 6 }` | 输入框自适应高度配置                     |
| `inputProps`  | `InputProps & ClassStyle` | `undefined`                  | 透传给内部 `NInput` 的属性               |
| `clearOnSubmit` | `boolean`               | `true`                       | 提交后是否清空输入并派发 `update:value('')` |

#### Events

| 事件           | 参数                  | 说明                                          |
| -------------- | --------------------- | --------------------------------------------- |
| `update:value` | `(v: string) => void` | 输入内容变化时触发，配合 `v-model:value` 使用 |
| `updateValue`  | `(v: string) => void` | 输入内容变化时触发（与 `update:value` 同时）  |
| `submit`       | `(v: string) => void` | 提交时触发，`v` 为去除首尾空格后的内容        |
| `cancel`       | `() => void`          | 发送中点击带有加载动画的发送按钮时触发        |

> 提交后组件会自动清空输入框并重新聚焦；空白内容不会触发 `submit`。

#### Slots

| 插槽        | 作用域参数              | 说明                   |
| ----------- | ----------------------- | ---------------------- |
| `actions`   | 无                      | 自定义左下角工具区内容 |
| `submit`    | `{ loading, disabled }` | 自定义右下角提交区内容 |
| `send-icon` | 无                      | 自定义发送按钮图标     |

#### Expose

| 方法    | 类型         | 说明         |
| ------- | ------------ | ------------ |
| `focus` | `() => void` | 聚焦输入框   |
| `blur`  | `() => void` | 使输入框失焦 |

## 类型定义

```ts
import type { InputProps } from 'naive-ui'

export type SenderSubmitType = 'enter' | 'shiftEnter'

export type SenderProps = {
  value?: string
  placeholder?: string
  submitType?: SenderSubmitType
  loading?: boolean
  disabled?: boolean
  maxLength?: number
  autosize?: InputProps['autosize']
  inputProps?: InputProps & ClassStyle
  clearOnSubmit?: boolean
}
```

## 使用示例

### 基础用法

```vue
<script setup>
import { NSender } from '@oiij/naive-ui/components'
import { ref } from 'vue'

const value = ref('')

function handleSubmit(content) {
  console.log('发送内容：', content)
}
</script>

<template>
  <NSender v-model:value="value" placeholder="输入消息" @submit="handleSubmit" />
</template>
```

### 发送中取消

发送请求期间将 `loading` 置为 `true`，发送按钮内会展示 `NSpin` 加载动画；此时点击按钮触发 `cancel` 事件，由业务决定是否中止请求。

```vue
<script setup>
import { ref } from 'vue'

const value = ref('')
const loading = ref(false)

function handleSubmit() {
  loading.value = true
}

function handleCancel() {
  loading.value = false
}
</script>

<template>
  <NSender
    v-model:value="value"
    :loading="loading"
    placeholder="发送后按钮变为取消"
    @submit="handleSubmit"
    @cancel="handleCancel"
  />
</template>
```

### 键盘提交方式

```vue
<script setup>
import { ref } from 'vue'

const value = ref('')
const submitType = ref('shiftEnter')
</script>

<template>
  <NSender v-model:value="value" :submit-type="submitType" />
</template>
```

### 自定义工具区与提交区

```vue
<template>
  <NSender v-model:value="value">
    <template #actions>
      <NButton size="tiny" quaternary>
        附件
      </NButton>
    </template>
    <template #submit="{ loading, disabled }">
      <NButton type="primary" :loading="loading" :disabled="disabled">
        发送
      </NButton>
    </template>
  </NSender>
</template>
```

### 配合 ConversationList

```vue
<script setup>
import { NConversationList, NSender } from '@oiij/naive-ui/components'
import { ref } from 'vue'

const value = ref('')
const messages = ref([
  { role: 'user', content: '你好' },
  { role: 'assistant', content: '你好，有什么可以帮你？' },
])

function handleSubmit(content) {
  messages.value.push({ role: 'user', content })
}
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 12px; height: 400px;">
    <NConversationList :messages="messages" user-name="我" assistant-name="Vue 助手" />
    <NSender v-model:value="value" placeholder="输入消息" @submit="handleSubmit" />
  </div>
</template>
```
