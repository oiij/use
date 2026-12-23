<script setup lang='ts'>
import type { ConversationMessage } from '@oiij/naive-ui/components'
import { NConversationList } from '@oiij/naive-ui/components'
import { NAvatar, NButton, NCard, NFlex, NInput, NSlider, NSwitch, NTag } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

const listRef = useTemplateRef<{ scrollToBottom: () => void }>('list-ref')

const prompt = ref('')
const replying = ref(false)
const autoScroll = ref(true)
const maxWidth = ref(80)
const withSystem = ref(true)

const messages = ref<ConversationMessage[]>([
  {
    id: 'system-1',
    role: 'system',
    content: '你是一个简洁的 Vue 助手，回答尽量短。',
  },
  {
    id: 'msg-1',
    role: 'user',
    content: 'NConversationList 支持哪些能力？',
    datetime: '10:24',
  },
  {
    id: 'msg-2',
    role: 'assistant',
    content: '按 role 自动左右布局、支持 system 居中提示、流式打字光标、插槽自定义头像/正文/底部操作，以及自动吸底滚动。',
    datetime: '10:24',
  },
])

let streamingTimer: ReturnType<typeof setInterval> | undefined

function stopStreaming() {
  if (streamingTimer) {
    clearInterval(streamingTimer)
    streamingTimer = undefined
  }
  replying.value = false
}

function now() {
  return new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

function handleSend() {
  const content = prompt.value.trim()
  if (!content || replying.value)
    return
  messages.value.push({
    id: `user-${Date.now()}`,
    role: 'user',
    content,
    datetime: now(),
  })
  prompt.value = ''
  reply(content)
}

function reply(question: string) {
  const id = `assistant-${Date.now()}`
  messages.value.push({
    id,
    role: 'assistant',
    content: '',
    status: 'streaming',
    datetime: now(),
  })
  replying.value = true
  const text = `收到：${question}。status 为 streaming 时自动显示打字光标；内容增长会合并到一帧再滚动，用户上滑查看历史时不会被拉回底部。`
  const chars = [...text]
  let offset = 0
  streamingTimer = setInterval(() => {
    const target = messages.value.find(message => message.id === id)
    if (!target) {
      stopStreaming()
      return
    }
    target.content = `${target.content ?? ''}${chars[offset] ?? ''}`
    offset += 1
    if (offset >= chars.length) {
      stopStreaming()
      target.status = 'done'
    }
  }, 30)
}

function clearMessages() {
  stopStreaming()
  messages.value = []
}

function resetMessages() {
  stopStreaming()
  messages.value = withSystem.value
    ? [
        { id: 'system-1', role: 'system', content: '你是一个简洁的 Vue 助手。' },
        { id: 'msg-1', role: 'user', content: '重新开始一段对话', datetime: now() },
      ]
    : [{ id: 'msg-1', role: 'user', content: '重新开始一段对话', datetime: now() }]
}
</script>

<template>
  <NCard title="NConversationList">
    <NFlex vertical size="medium">
      <div class="demo-conversation-panel">
        <NConversationList
          ref="list-ref"
          style="height: 100%"
          :messages="messages"
          user-name="我"
          assistant-name="Vue 助手"
          :max-width="`${maxWidth}%`"
          :auto-scroll="autoScroll"
          empty-text="还没有消息，输入一句话开始吧"
        >
          <template #avatar="{ placement }">
            <NAvatar round :size="32" :style="{ backgroundColor: placement === 'end' ? '#2080f0' : '#18a058' }">
              {{ placement === 'end' ? '我' : 'AI' }}
            </NAvatar>
          </template>

          <template #footer="{ message, placement }">
            <NFlex v-if="placement === 'start' && message.status !== 'streaming'" size="small">
              <NButton size="tiny" quaternary @click="reply(message.content ?? '')">
                重新生成
              </NButton>
              <NTag size="small" :bordered="false">
                {{ message.status ?? 'done' }}
              </NTag>
            </NFlex>
          </template>

          <template #empty>
            <NFlex vertical align="center" size="small">
              <NTag type="info" :bordered="false">
                empty 插槽
              </NTag>
              <span>点下面「清空」按钮可以看到这个空状态</span>
            </NFlex>
          </template>
        </NConversationList>
      </div>

      <NFlex align="center" size="small" wrap>
        <NInput
          v-model:value="prompt"
          placeholder="输入内容，回车发送"
          style="width: 320px"
          @keydown.enter="handleSend"
        />
        <NButton type="primary" :disabled="replying" @click="handleSend">
          发送
        </NButton>
        <NButton @click="listRef?.scrollToBottom()">
          scrollToBottom()
        </NButton>
      </NFlex>

      <NFlex align="center" size="small" wrap>
        <span class="demo-conversation-label">autoScroll</span>
        <NSwitch v-model:value="autoScroll" size="small" />
        <span class="demo-conversation-label">maxWidth</span>
        <NSlider v-model:value="maxWidth" :min="30" :max="100" :step="5" style="width: 140px" />
        <span>{{ maxWidth }}%</span>
        <span class="demo-conversation-label">system 消息</span>
        <NSwitch v-model:value="withSystem" size="small" />
        <NButton size="small" @click="resetMessages">
          重置会话
        </NButton>
        <NButton size="small" @click="clearMessages">
          清空（看空状态）
        </NButton>
      </NFlex>

      <span class="demo-conversation-hint">
        autoScroll 关闭后内容增长不再自动滚动；开启时只有距底部 40px 以内才会吸底，上滑查看历史不会被打断。
      </span>
    </NFlex>
  </NCard>
</template>

<style scoped>
.demo-conversation-panel {
  box-sizing: border-box;
  height: 340px;
  padding: 12px;
  overflow: hidden;
  border: 1px solid rgba(128, 128, 128, 0.24);
  border-radius: 12px;
}

.demo-conversation-label {
  min-width: 80px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-conversation-hint {
  font-size: 12px;
  line-height: 1.7;
  opacity: 0.55;
}
</style>
