<script setup lang='ts'>
import { useWebSocket } from '@oiij/use'
import { useEventListener, useOnline } from '@vueuse/core'
import { NButton, NCard, NFlex, NInput, NInputGroup, NScrollbar, NTag } from 'naive-ui'
import { ref } from 'vue'

type HandlerEvent = Record<'connect' | 'message', {
  type: 'connect' | 'message'
  data: string
}>

const url = ref('ws://localhost:3000/ws')
const inputValue = ref('hello')
const retries = ref(0)
const offlineSent = ref(0)
const rawFrames = ref(0)
const lastMessage = ref('')
const lastPong = ref('-')
const events = ref<string[]>([])
// 网络在线状态：配合 online / offline 事件观察唤醒重连
const online = useOnline()
// 页面隐藏时刻，用于展示 visibilitychange 的隐藏时长
const hiddenAt = ref(0)

const {
  socket,
  connect,
  close,
  destroy,
  send,
  sendRaw,
  data,
  dataRecord,
  messageEvent,
  messageEventRecord,
  error,
  controller,
  status,
  registerHandler,
  registerEvent,
  cancelHandler,
  onOpen,
  onMessage,
  onError,
  onClose,
  onFailed,
} = useWebSocket<HandlerEvent>(url, {
  manual: false,
  parseMessage: true,
  // 异常关闭后按指数退避重连：600ms 起，上限 5s，最多 5 次
  autoRetry: { retries: 5, delay: 600, maxDelay: 5000 },
  // 心跳探活：每 15s 发一次 ping，5s 内没有任何下行消息即判定链路已断
  heartbeat: { interval: 15000, timeout: 5000, message: 'ping' },
  // 断线缓冲：断线期间发送的数据先缓存（上限 20 条、30s 内有效），重连后按序补发
  queue: { maxSize: 20, ttl: 30000 },
})

registerHandler('connect', (message) => {
  log(`消息处理器 connect：${message.data}`)
})

registerHandler('message', (message) => {
  // 心跳回显：本地回显服务会把 ping 原样送回来
  if (message.data === 'ping') {
    lastPong.value = time()
    return
  }
  lastMessage.value = message.data
})

// 自定义事件监听：重连后会自动重新绑定到新连接
registerEvent('message', () => {
  rawFrames.value += 1
})

// 取消注册：用同一个函数引用调用 cancelHandler 后不再收到该类消息
const cancelDemoCount = ref(0)
function cancelDemoHandler(message: HandlerEvent['message']) {
  cancelDemoCount.value += 1
  lastMessage.value = message.data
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

// 网络状态变化本身不是 WebSocket 事件，单独记一笔便于对照唤醒重连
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

/** 非 OPEN 状态下的发送会进入 queue 缓冲，这里同步计数便于观察 */
function countOfflineSend() {
  if (status.value !== 'OPEN')
    offlineSent.value += 1
}

function sendText() {
  const text = inputValue.value.trim()
  if (!text)
    return
  countOfflineSend()
  sendRaw(text)
}

function sendJson() {
  const text = inputValue.value.trim()
  if (!text)
    return
  countOfflineSend()
  send({ type: 'message', data: text })
}

/**
 * 直接关闭底层连接并给出非 1000 的关闭码，模拟服务端断开，触发自动重连
 * 浏览器只允许 1000 或 3000–4999，因此用 4001（1001 会抛 InvalidAccessError）
 */
function drop() {
  socket.value?.close(4001, 'demo drop')
}

function reconnect() {
  retries.value = 0
  offlineSent.value = 0
  connect()
}

function teardown() {
  destroy()
  log('已调用 destroy()：连接关闭、事件监听中止，状态落到 CLOSED')
}

onOpen(() => {
  offlineSent.value = 0
  log('连接已打开')
})
onMessage((event) => {
  // 原生 MessageEvent：data 里是原始字符串，onMessage 比 registerHandler 更接近底层
  log(`onMessage 收到原生帧：${String(event.data).slice(0, 40)}`)
})
onError(() => log('onError：连接出错'))
onClose((event) => {
  if (event.code !== 1000)
    retries.value += 1
  log(`连接关闭 code=${event.code}${event.reason ? ` reason=${event.reason}` : ''}`)
})
onFailed(() => log('重试次数已用尽，请确认本地服务已启动（pnpm test:server）'))
</script>

<template>
  <NFlex vertical :size="12">
    <NFlex :size="8" align="center" wrap>
      <NButton :type="status === 'OPEN' ? 'warning' : 'primary'" @click="() => status === 'OPEN' ? close() : connect()">
        {{ status === 'OPEN' ? 'Close' : 'Connect' }}
      </NButton>
      <NButton @click="teardown">
        Destroy
      </NButton>
      <NButton @click="() => url = 'ws://localhost:3000/wss'">
        ChangeUrl
      </NButton>
      <NButton type="error" :disabled="status !== 'OPEN'" @click="drop">
        模拟异常断线
      </NButton>
      <NButton @click="reconnect">
        重置并重连
      </NButton>
      <NButton @click="cancelDemo">
        cancelHandler 演示
      </NButton>
    </NFlex>

    <NFlex :size="6" align="center" wrap>
      <NTag size="small" type="success">
        autoRetry 5 次 · 600ms 退避
      </NTag>
      <NTag size="small" type="info">
        heartbeat 15s / 5s
      </NTag>
      <NTag size="small" type="warning">
        queue 20 条 · 30s
      </NTag>
      <NTag size="small">
        parseMessage
      </NTag>
      <NTag size="small">
        wake 休眠恢复
      </NTag>
    </NFlex>

    <div style="font-size: 13px; opacity: 0.75;">
      网络：{{ online ? '在线' : '离线' }} · 状态：{{ status }} · readyState：{{ socket?.readyState ?? '-' }} · 异常关闭：{{ retries }} 次 · 离线发送：{{ offlineSent }}
    </div>
    <div style="font-size: 13px; opacity: 0.75;">
      最近消息：{{ lastMessage || '-' }} · 心跳回显：{{ lastPong }} · 原生帧：{{ rawFrames }}
    </div>
    <div style="font-size: 13px; opacity: 0.75;">
      data：{{ data ?? '-' }} · messageEvent 记录：{{ messageEventRecord.length }} 条 · error：{{ error ? '有' : '无' }} ·
      controller.aborted：{{ controller?.signal.aborted ?? '-' }} · 最近 messageEvent：{{ messageEvent ? String(messageEvent.data).slice(0, 30) : '-' }}
    </div>

    <NInputGroup>
      <NInput v-model:value="inputValue" placeholder="断开时发送会进入缓冲，重连后自动补发" />
      <NButton @click="sendText">
        SendRaw
      </NButton>
      <NButton @click="sendJson">
        SendJSON
      </NButton>
    </NInputGroup>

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
          点击「模拟异常断线」观察自动重连；切换标签页、断网恢复、前进/后退也会触发唤醒检测并记录在此
        </div>
        <pre v-for="(event, index) in events" :key="index">{{ event }}</pre>
      </NScrollbar>
    </NCard>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
