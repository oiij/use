<script setup lang='ts'>
import type { ConversationMessage } from '@oiij/naive-ui/components'
import { NConversationList } from '@oiij/naive-ui/components'
import { NButton, NFlex, NInput } from 'naive-ui'
import { ref } from 'vue'

const prompt = ref('')
const replying = ref(false)

const messages = ref<ConversationMessage[]>([
  { id: 'system-1', role: 'system', content: '你是一个简洁的 Vue 助手' },
  {
    id: 'msg-1',
    role: 'user',
    content: '帮我看看 NConversationList 怎么用？',
    datetime: '10:24',
  },
  {
    id: 'msg-2',
    role: 'assistant',
    content: '把消息数组传给 messages 即可，组件会按 role 自动左右布局。',
    datetime: '10:24',
  },
])

function formatTime() {
  return new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

function handleSend() {
  const content = prompt.value.trim()
  if (!content || replying.value) {
    return
  }
  messages.value.push({
    id: `user-${Date.now()}`,
    role: 'user',
    content,
    datetime: formatTime(),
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
    datetime: formatTime(),
  })
  replying.value = true
  const text = `收到：${question}。消息的 status 为 streaming 时会自动显示打字光标，列表也会跟随内容自动滚动到底部。`
  const chars = [...text]
  let offset = 0
  const timer = setInterval(() => {
    const target = messages.value.find(message => message.id === id)
    if (!target) {
      clearInterval(timer)
      return
    }
    target.content = `${target.content ?? ''}${chars[offset] ?? ''}`
    offset += 1
    if (offset >= chars.length) {
      clearInterval(timer)
      target.status = 'done'
      replying.value = false
    }
  }, 40)
}
</script>

<template>
  <NFlex vertical size="large">
    <div class="demo-conversation-list">
      <NConversationList
        :messages="messages"
        user-name="我"
        assistant-name="Vue 助手"
        empty-text="还没有消息，试着输入一句话吧"
      />
    </div>
    <NFlex align="center">
      <NInput
        v-model:value="prompt"
        placeholder="输入内容，回车发送"
        @keydown.enter="handleSend"
      />
      <NButton type="primary" :disabled="replying" @click="handleSend">
        发送
      </NButton>
    </NFlex>
  </NFlex>
</template>

<style scoped>
.demo-conversation-list {
  height: 320px;
  padding: 12px;
  border: 1px solid #efeff5;
  border-radius: 12px;
}
</style>
