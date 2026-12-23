<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useLLM } from '@oiij/use'
import { NAlert, NButton, NCard, NFlex, NInput, NInputNumber, NScrollbar, NSwitch, NTag } from 'naive-ui'
import { ref } from 'vue'

const encoder = new TextEncoder()

const mock = ref(true)
const baseURL = ref('https://api.openai.com/v1')
const apiKey = ref('')
const model = ref('gpt-4o-mini')
const system = ref('你是一个简洁的中文助手')
const temperature = ref(0.7)
const prompt = ref('用一句话介绍一下 Vue3 的响应式原理')

/** 模拟 OpenAI 兼容的 SSE 流：先推理增量，再正文增量，最后 [DONE] */
async function mockFetch(_input: RequestInfo | URL, init?: RequestInit) {
  const body = JSON.parse(String(init?.body ?? '{}')) as { messages?: { content: string }[] }
  const last = body.messages?.at(-1)?.content ?? ''
  const reasoning = `（模拟思考）用户说的是：${last}，先理解再回答。`
  const text = `（模拟流式输出）你刚才说：${last}`
  const signal = init?.signal
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for (const char of [...reasoning]) {
          if (signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError')
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { reasoning_content: char } }] })}\n\n`))
          await new Promise(resolve => setTimeout(resolve, 20))
        }
        for (const char of [...text]) {
          if (signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError')
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: char } }] })}\n\n`))
          await new Promise(resolve => setTimeout(resolve, 40))
        }
        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      }
      catch (err) {
        controller.error(err)
      }
    },
  })
  return new Response(stream, { headers: { 'content-type': 'text/event-stream' } })
}

const fetcher: typeof fetch = (input, init) => mock.value ? mockFetch(input, init) : fetch(input, init)

const {
  content,
  reasoning,
  loading,
  completed,
  error,
  controller,
  messages,
  send,
  abort,
  reset,
  onChunk,
  onReasoning,
  onDone,
  onError,
} = useLLM({ fetch: fetcher })

const events = ref<string[]>([])
function log(tag: string) {
  events.value = [tag, ...events.value].slice(0, 8)
}

let chunkCount = 0

onChunk((delta, fullContent, fullReasoning) => {
  chunkCount += 1
  // 每个分片都会触发，这里每 10 片记一条，避免日志刷屏
  if (chunkCount % 10 === 1) {
    log(`onChunk #${chunkCount} delta="${delta}" 正文 ${fullContent.length} 字 / 推理 ${fullReasoning.length} 字`)
  }
})
onReasoning((delta, fullReasoning) => {
  if (fullReasoning.length < 40) {
    log(`onReasoning delta="${delta}"（累计 ${fullReasoning.length} 字）`)
  }
})
onDone((finalContent) => {
  log(`onDone 共 ${finalContent.length} 字`)
})
onError((err) => {
  log(`onError ${err.message}`)
})

function handleSend() {
  if (!prompt.value.trim()) {
    return
  }
  chunkCount = 0
  // 数组形式可携带 system 提示词；body 透传厂商参数
  send([
    { role: 'system', content: system.value },
    { role: 'user', content: prompt.value },
  ], {
    baseURL: baseURL.value,
    apiKey: apiKey.value,
    model: model.value,
    body: { temperature: temperature.value },
  })
}

function injectHistory() {
  // messages 是可写 Ref，可手动注入历史消息
  messages.value.push({ role: 'user', content: '这是一条手动注入的历史消息' })
  log(`已向 messages 注入一条历史消息，当前 ${messages.value.length} 条`)
}

function handleReset() {
  reset()
  chunkCount = 0
  prompt.value = ''
  log('已调用 reset()：清空对话与流式内容')
}
</script>

<template>
  <NFlex vertical>
    <NAlert v-if="!mock" type="info" :bordered="false">
      已关闭本地模拟：请求由浏览器直接发起，需要可用的接口地址与 API Key（注意跨域 CORS）。
    </NAlert>

    <NFlex align="center" :wrap="true">
      <span>本地模拟流</span>
      <NSwitch v-model:value="mock" />
      <NTag :type="loading ? 'warning' : completed ? 'success' : 'default'">
        {{ loading ? '生成中' : completed ? '已完成' : '待发送' }}
      </NTag>
      <NTag>消息数：{{ messages.length }}</NTag>
      <NTag>controller：{{ controller ? '请求中' : '空闲' }}</NTag>
    </NFlex>

    <NFlex :wrap="true">
      <NInput v-model:value="baseURL" :disabled="mock" placeholder="接口地址 baseURL" />
      <NInput v-model:value="apiKey" :disabled="mock" placeholder="API Key" />
      <NInput v-model:value="model" :disabled="mock" placeholder="模型" />
    </NFlex>

    <NFlex :wrap="true">
      <NInput v-model:value="system" placeholder="system 提示词" />
      <span>temperature</span>
      <NInputNumber v-model:value="temperature" :min="0" :max="2" :step="0.1" style="width: 140px;" />
    </NFlex>

    <NInput v-model:value="prompt" type="textarea" :rows="3" placeholder="输入对话内容" />

    <NFlex align="center" :wrap="true">
      <NButton type="primary" :loading="loading" @click="handleSend">
        send()
      </NButton>
      <NButton :disabled="!loading" @click="abort">
        abort()
      </NButton>
      <NButton @click="injectHistory">
        注入历史消息
      </NButton>
      <NButton @click="handleReset">
        reset()
      </NButton>
    </NFlex>

    <NCard v-if="reasoning" title="思考过程（reasoning）">
      <pre style="margin: 0; white-space: pre-wrap; color: #666;">{{ reasoning }}</pre>
    </NCard>

    <NCard title="正文（content）">
      <pre style="margin: 0; white-space: pre-wrap;">{{ content }}</pre>
      <p v-if="error" style="margin: 8px 0 0; color: #d03050;">
        {{ error.message }}
      </p>
    </NCard>

    <NCard title="对话记录（messages）">
      <NScrollbar style="max-height: 200px;">
        <div v-if="!messages.length" style="font-size: 13px; opacity: 0.6;">
          还没有消息，发送一次请求后这里会出现 system / user / assistant
        </div>
        <div v-for="(message, index) in messages" :key="index" style="font-size: 13px; padding: 2px 0;">
          <strong>{{ message.role }}</strong>：{{ message.content.slice(0, 60) }}{{ message.content.length > 60 ? '…' : '' }}
        </div>
      </NScrollbar>
    </NCard>

    <NCard title="事件日志（onChunk / onReasoning / onDone / onError）">
      <div v-if="!events.length" style="font-size: 13px; opacity: 0.6;">
        发送后可见分片、推理、完成与失败事件
      </div>
      <pre v-for="(item, index) in events" :key="index" style="margin: 0;">{{ item }}</pre>
    </NCard>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
