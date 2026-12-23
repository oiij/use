<script setup lang='ts'>
import { useEventSource } from '@oiij/use'
import { useEventListener, useOnline } from '@vueuse/core'
import { NButton, NCard, NFlex, NScrollbar, NTag } from 'naive-ui'
import { ref } from 'vue'

type HandlerEvent = Record<'connect' | 'message', {
  type: 'connect' | 'message'
  data: string
}>

const url = ref('http://localhost:3000/sse')
const errors = ref(0)
const messages = ref(0)
const rawEvents = ref(0)
const lastMessage = ref('')
const events = ref<string[]>([])
// 网络在线状态：配合 online / offline 事件观察唤醒重连
const online = useOnline()
// 页面隐藏时刻，用于展示 visibilitychange 的隐藏时长
const hiddenAt = ref(0)

const {
  source,
  connect,
  close,
  destroy,
  data,
  dataRecord,
  messageEvent,
  messageEventRecord,
  controller,
  status,
  error,
  registerHandler,
  registerEvent,
  cancelHandler,
  onOpen,
  onMessage,
  onError,
  onFailed,
} = useEventSource<HandlerEvent>(url, {
  manual: false,
  parseMessage: true,
  // 出错后按指数退避重连：600ms 起，上限 5s，最多 5 次
  autoRetry: { retries: 5, delay: 600, maxDelay: 5000 },
})

registerHandler('connect', (message) => {
  log(`消息处理器 connect：${message.data}`)
})

registerHandler('message', (message) => {
  messages.value += 1
  lastMessage.value = message.data
})

// 自定义事件监听：重连后会自动重新绑定到新连接
registerEvent('message', () => {
  rawEvents.value += 1
})

// 取消注册：同一个函数引用调用 cancelHandler 后不再收到该类消息
const cancelDemoCount = ref(0)
function cancelDemoHandler() {
  cancelDemoCount.value += 1
}

registerHandler('message', cancelDemoHandler)

function cancelDemo() {
  cancelHandler('message', cancelDemoHandler)
  log(`已 cancelHandler('message')：该处理器不再收到消息（已处理 ${cancelDemoCount.value} 条）`)
}

function time() {
  return new Date().toLocaleTimeString('zh-CN', { hour12: false })
}

/** 记录一条带时间戳的事件，最新的在最上面 */
function log(text: string) {
  events.value.unshift(`[${time()}] ${text}`)
  if (events.value.length > 20)
    events.value.length = 20
}

// 网络状态变化本身不是 SSE 事件，单独记一笔便于对照唤醒重连
useEventListener(window, 'offline', () => log(`网络已离线（navigator.onLine=${navigator.onLine}）`))
useEventListener(window, 'online', () => log('网络已恢复，触发唤醒检测'))

// 标签页切走/最小化与恢复：隐藏超过 60s 会强制重建，不足 60s 只在连接已断时处理
useEventListener(document, 'visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    hiddenAt.value = Date.now()
    log('页面已隐藏，触发唤醒检测（visibilitychange: hidden）')
    return
  }
  const duration = hiddenAt.value ? Math.round((Date.now() - hiddenAt.value) / 1000) : 0
  hiddenAt.value = 0
  log(`页面恢复可见（隐藏 ${duration}s${duration > 60 ? '，超过 60s 强制重建' : ''}，触发唤醒检测）`)
})

// 浏览器前进/后退走 bfcache 时连接往往已失效，pageshow.persisted 是唯一的信号
useEventListener(window, 'pageshow', (event) => {
  if (event.persisted)
    log('页面从 bfcache 恢复，触发唤醒检测（pageshow: persisted）')
})

function reconnect() {
  errors.value = 0
  connect()
}

function teardown() {
  destroy()
  log('已调用 destroy()：连接关闭、事件监听中止，状态落到 CLOSED')
}

onOpen(() => log('连接已打开'))
onMessage(event => log(`onMessage 收到原生事件：${String(event.data).slice(0, 40)}`))
onError((event) => {
  errors.value += 1
  log(`连接出错，交给 autoRetry 处理（${event.type}）`)
})
onFailed(() => log('重试次数已用尽，请确认本地服务已启动（pnpm test:server）'))
</script>

<template>
  <NFlex vertical :size="12">
    <NFlex :size="8" align="center" wrap>
      <NButton :type="status === 'OPEN' ? 'warning' : 'primary'" @click="() => status === 'OPEN' ? close() : connect()">
        {{ status === 'OPEN' ? 'Close' : 'Connect' }}
      </NButton>
      <NButton @click="reconnect">
        重新连接
      </NButton>
      <NButton @click="teardown">
        Destroy
      </NButton>
      <NButton @click="cancelDemo">
        cancelHandler 演示
      </NButton>
      <span style="font-size: 13px; opacity: 0.75;">
        SSE 单向：只能接收消息，send / queue / heartbeat 不适用
      </span>
    </NFlex>

    <NFlex :size="6" align="center" wrap>
      <NTag size="small" type="success">
        autoRetry 5 次 · 600ms 退避
      </NTag>
      <NTag size="small">
        parseMessage
      </NTag>
      <NTag size="small">
        wake 休眠恢复
      </NTag>
      <NTag size="small">
        withCredentials false
      </NTag>
    </NFlex>

    <div style="font-size: 13px; opacity: 0.75;">
      网络：{{ online ? '在线' : '离线' }} · 状态：{{ status }} · readyState：{{ source?.readyState ?? '-' }} · 错误次数：{{ errors }}
    </div>
    <div style="font-size: 13px; opacity: 0.75;">
      最近消息：{{ lastMessage || '-' }} · 消息数：{{ messages }} · 原生事件：{{ rawEvents }} · 最近错误：{{ error?.type ?? '-' }}
    </div>
    <div style="font-size: 13px; opacity: 0.75;">
      data：{{ data ?? '-' }} · messageEvent 记录：{{ messageEventRecord.length }} 条 ·
      controller.aborted：{{ controller?.signal.aborted ?? '-' }} ·
      最近 messageEvent：{{ messageEvent ? String(messageEvent.data).slice(0, 30) : '-' }}
    </div>

    <NCard title="消息记录">
      <NScrollbar style="max-height: 200px;">
        <div style="display: flex;flex-direction: column-reverse;">
          <pre v-for="(item, index) in dataRecord" :key="index">{{ `#${index}:${item}` }}</pre>
        </div>
      </NScrollbar>
    </NCard>

    <NCard title="连接事件">
      <NScrollbar style="max-height: 160px;">
        <div v-if="!events.length" style="font-size: 13px; opacity: 0.6;">
          点击「重新连接」验证重建；断网、切标签页、前进/后退会触发唤醒检测并记录在此
        </div>
        <pre v-for="(event, index) in events" :key="index">{{ event }}</pre>
      </NScrollbar>
    </NCard>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
