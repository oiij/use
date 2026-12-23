# ConversationList 对话列表

## 功能描述

**ConversationList** 用于展示 LLM 对话消息列表，基于 `Bubble` 渲染每条消息。组件会按 `role` 自动布局：`user` 居右、`assistant` 居左、`system` 居中展示为浅色文本。消息结构与 `@oiij/use` 的 `ChatMessage` 兼容，可直接配合 `useLLM`、`useChat` 等流式对话组合式函数使用。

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

<demo vue="./conversation-list.vue" title="ConversationList" />

## API

### `<ConversationList />`

对话消息列表组件。

#### Props

| 属性              | 类型                    | 默认值      | 说明                                                |
| ----------------- | ----------------------- | ----------- | --------------------------------------------------- |
| `messages`        | `ConversationMessage[]` | `[]`        | 消息列表                                            |
| `userName`        | `string`                | `''`        | 用户名称，对 `role` 为 `user` 的消息生效            |
| `userAvatar`      | `string`                | `undefined` | 用户头像图片地址                                    |
| `assistantName`   | `string`                | `''`        | 助手名称，对 `role` 为 `assistant` 的消息生效       |
| `assistantAvatar` | `string`                | `undefined` | 助手头像图片地址                                    |
| `maxWidth`        | `string \| number`      | `'80%'`     | 气泡最大宽度，数字按 px 处理                        |
| `emptyText`       | `string`                | `''`        | 空状态文本，为空且未使用 `empty` 插槽时不渲染空状态 |
| `autoScroll`      | `boolean`               | `true`      | 消息变化时是否自动滚动到底部                        |

#### Slots

| 插槽      | 作用域参数                      | 说明                                           |
| --------- | ------------------------------- | ---------------------------------------------- |
| `default` | `{ message, index, placement }` | 自定义气泡正文内容，默认渲染 `message.content` |
| `avatar`  | `{ message, index, placement }` | 自定义头像                                     |
| `footer`  | `{ message, index, placement }` | 自定义气泡底部内容                             |
| `empty`   | 无                              | 自定义空状态内容                               |

#### Expose

| 方法             | 类型         | 说明           |
| ---------------- | ------------ | -------------- |
| `scrollToBottom` | `() => void` | 滚动到列表底部 |

#### 高度约束（必读）

组件内部用 `NScrollbar` 承载消息，**必须给固定高度**，否则列表会随内容无限增高、不出现滚动条，`autoScroll` 与 `scrollToBottom()` 也就无从生效。两种写法：

```vue
<div style="height: 360px">
  <NConversationList style="height: 100%" :messages="messages" />
</div>

<!-- 或者直接给组件定高 -->
<NConversationList style="height: 360px" :messages="messages" />
```

`autoScroll` 只在「当前距底部 ≤ 40px」时才吸底，用户上滑查看历史期间内容增长不会把视图拉回底部。

## 类型定义

```ts
import type { BubblePlacement } from '@oiij/naive-ui/components'

export type ConversationRole = 'system' | 'user' | 'assistant'

export type ConversationStatus = 'pending' | 'streaming' | 'done' | 'error'

export type ConversationMessage = {
  id?: string | number
  role?: ConversationRole
  content?: string
  status?: ConversationStatus
  placement?: BubblePlacement
  name?: string
  avatar?: string
  datetime?: string
  loading?: boolean
  typing?: boolean
}

export type ConversationListProps = {
  messages?: ConversationMessage[]
  userName?: string
  userAvatar?: string
  assistantName?: string
  assistantAvatar?: string
  maxWidth?: string | number
  emptyText?: string
  autoScroll?: boolean
}
```

## 使用示例

### 基础用法

```vue
<script setup>
import { NConversationList } from '@oiij/naive-ui/components'

const messages = [
  { role: 'system', content: '你是一个简洁的助手' },
  { role: 'user', content: '你好' },
  { role: 'assistant', content: '你好，有什么可以帮你？' },
]
</script>

<template>
  <NConversationList :messages="messages" />
</template>
```

### 名称与头像

```vue
<script setup>
import { NConversationList } from '@oiij/naive-ui/components'

const messages = [
  { role: 'user', content: '介绍一下这个组件' },
  { role: 'assistant', content: '它用于展示 LLM 对话列表。' },
]
</script>

<template>
  <NConversationList
    :messages="messages"
    user-name="我"
    user-avatar="https://example.com/user.png"
    assistant-name="Vue 助手"
    assistant-avatar="https://example.com/assistant.png"
  />
</template>
```

### 流式输出与加载状态

`status` 为 `'streaming'` 时自动在正文末尾显示打字光标；`loading` 用于展示等待响应的加载动画。

```vue
<script setup>
import { ref } from 'vue'

const messages = ref([
  { id: 'msg-1', role: 'user', content: '写一首关于 Vue 的短诗' },
  { id: 'msg-2', role: 'assistant', content: '', loading: true },
])
</script>

<template>
  <NConversationList :messages="messages" />
</template>
```

### 自定义正文与底部

```vue
<template>
  <NConversationList :messages="messages">
    <template #default="{ message }">
      <span v-html="message.content" />
    </template>
    <template #footer="{ message }">
      <span>{{ message.status === 'error' ? '生成失败' : 'AI 生成内容仅供参考' }}</span>
    </template>
  </NConversationList>
</template>
```

### 空状态与滚动控制

```vue
<script setup>
import { ref } from 'vue'

const listRef = ref()
const messages = ref([])

function scrollToBottom() {
  listRef.value?.scrollToBottom()
}
</script>

<template>
  <NConversationList ref="listRef" :messages="messages" empty-text="还没有消息，开始提问吧" />
</template>
```

### 配合 useChat

```vue
<script setup>
import { NConversationList } from '@oiij/naive-ui/components'
import { useChat } from '@oiij/use'

const { messages } = useChat({
  systemPrompt: '你是一个简洁的前端助手',
})
</script>

<template>
  <NConversationList
    :messages="messages"
    user-name="我"
    assistant-name="前端助手"
  />
</template>
```
