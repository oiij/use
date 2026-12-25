<script setup lang="ts">
import { useWebRTC } from '@oiij/web-rtc'
import { NButton, NCard, NFlex, NInput, NInputGroup, NInputGroupLabel, NSwitch, NTag } from 'naive-ui'
import { computed, onUnmounted, ref } from 'vue'

const DEFAULT_SIGNALING_URL = 'ws://localhost:4100/ws'

const signalingUrl = ref(DEFAULT_SIGNALING_URL)
const autoAnswer = ref(true)
const onlinePeers = ref<string[]>([])
const logs = ref<string[]>([])
const messages = ref<string[]>([])
const messageValue = ref('')
const callState = ref<'idle' | 'calling' | 'in-call'>('idle')
const remoteKey = ref<string>()
const micOn = ref(true)
const cameraOn = ref(true)
const localVideo = ref<HTMLVideoElement>()
const remoteVideo = ref<HTMLVideoElement>()

// 信令地址做成响应式：改地址会重建连接，本端 ID 由服务端重新下发
const {
  id,
  status,
  peers,
  connect,
  connectStream,
  send,
  close,
  destroy,
  onReady,
  onChannel,
  onTrack,
  onStateChange,
  onError,
} = useWebRTC(() => signalingUrl.value)

let localStream: MediaStream | undefined
/** 正在接听的对端，避免音视频两条轨先后到达时重复接听 */
const answering = new Set<string>()

function log(text: string) {
  logs.value.unshift(text)
  if (logs.value.length > 30) {
    logs.value.length = 30
  }
}

/** 由信令地址推导查询在线对端的 HTTP 地址 */
const peersUrl = computed(() => {
  const url = new URL(signalingUrl.value)
  url.protocol = url.protocol === 'wss:' ? 'https:' : 'http:'
  return `${url.origin}/peers`
})

async function refreshPeers() {
  try {
    const response = await fetch(peersUrl.value)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    const keys = await response.json() as string[]
    onlinePeers.value = keys.filter(key => key !== id.value)
    log(`在线对端 ${onlinePeers.value.length} 个`)
  }
  catch (error) {
    log(`拉取在线列表失败：${error instanceof Error ? error.message : String(error)}，请先启动信令服务`)
  }
}

function syncTrackState() {
  localStream?.getAudioTracks().forEach(track => (track.enabled = micOn.value))
  localStream?.getVideoTracks().forEach(track => (track.enabled = cameraOn.value))
}

/** 采集本地音视频：无摄像头时退回纯语音，保证通话仍能建立 */
async function ensureLocalStream(): Promise<MediaStream> {
  if (localStream) {
    return localStream
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('当前环境不支持摄像头采集（需要 https 或 localhost）')
  }
  try {
    localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
  }
  catch {
    localStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    cameraOn.value = false
    log('未取到摄像头，已退化为纯语音通话')
  }
  if (localVideo.value) {
    localVideo.value.srcObject = localStream
  }
  syncTrackState()
  return localStream
}

function stopLocalStream() {
  localStream?.getTracks().forEach(track => track.stop())
  localStream = undefined
  if (localVideo.value) {
    localVideo.value.srcObject = null
  }
}

function resetCall() {
  if (remoteVideo.value) {
    remoteVideo.value.srcObject = null
  }
  callState.value = 'idle'
  remoteKey.value = undefined
}

/** 主叫：采集本地流 → 建数据通道 → 等对端媒体轨 */
async function call(key: string) {
  if (!key || callState.value !== 'idle' || status.value === 'pending') {
    return
  }
  remoteKey.value = key
  callState.value = 'calling'
  try {
    const local = await ensureLocalStream()
    connect(key, { label: 'chat' })
    const remote = await connectStream(key, local)
    if (remoteVideo.value) {
      remoteVideo.value.srcObject = remote
    }
    callState.value = 'in-call'
    log(`已接通 ${key}`)
  }
  catch (error) {
    log(`呼叫 ${key} 失败：${error instanceof Error ? error.message : String(error)}`)
    close(key)
    stopLocalStream()
    resetCall()
  }
}

/** 被叫：远端媒体轨已到，补挂自己的流并复用同一段逻辑返回远端流 */
async function answer(key: string) {
  if (answering.has(key) || callState.value !== 'idle') {
    return
  }
  answering.add(key)
  remoteKey.value = key
  callState.value = 'calling'
  try {
    const local = await ensureLocalStream()
    const remote = await connectStream(key, local)
    connect(key, { label: 'chat' })
    if (remoteVideo.value) {
      remoteVideo.value.srcObject = remote
    }
    callState.value = 'in-call'
    log(`已接听 ${key}（自动接听${autoAnswer.value ? '已开启' : '已关闭'}）`)
  }
  catch (error) {
    log(`接听 ${key} 失败：${error instanceof Error ? error.message : String(error)}`)
    close(key)
    stopLocalStream()
    resetCall()
  }
  finally {
    answering.delete(key)
  }
}

function hangUp() {
  if (remoteKey.value) {
    close(remoteKey.value)
  }
  stopLocalStream()
  resetCall()
}

function toggleMic() {
  micOn.value = !micOn.value
  syncTrackState()
}

function toggleCamera() {
  cameraOn.value = !cameraOn.value
  syncTrackState()
}

function sendMessage() {
  if (!remoteKey.value || !messageValue.value) {
    return
  }
  if (send(remoteKey.value, messageValue.value)) {
    messages.value.push(`我：${messageValue.value}`)
    messageValue.value = ''
  }
  else {
    messages.value.push('数据通道尚未就绪，消息未发出')
  }
}

onReady(() => {
  log(`本端 ID：${id.value}`)
  void refreshPeers()
})
onChannel(({ key, channel }) => {
  log(`${key} 的数据通道已打开`)
  channel.onmessage = event => messages.value.push(`${key}：${event.data}`)
})
onTrack(({ key, stream }) => {
  log(`收到 ${key} 的媒体流`)
  if (remoteVideo.value) {
    remoteVideo.value.srcObject = stream
  }
  if (autoAnswer.value) {
    void answer(key)
  }
})
onStateChange(({ key, status: peerStatus }) => {
  log(`${key} -> ${peerStatus}`)
  if (key === remoteKey.value && (peerStatus === 'closed' || peerStatus === 'failed')) {
    stopLocalStream()
    resetCall()
  }
})
onError(({ error, key }) => log(`${key ?? '信令'} 错误：${error instanceof Error ? error.message : String(error)}`))

onUnmounted(() => {
  hangUp()
  destroy()
})
</script>

<template>
  <NFlex vertical>
    <NCard title="信令连接">
      <NFlex align="center" wrap>
        <NTag :type="status === 'connected' ? 'success' : status === 'ready' ? 'info' : 'warning'">
          {{ status }}
        </NTag>
        <NInputGroup style="min-width:320px;">
          <NInputGroupLabel>信令地址</NInputGroupLabel>
          <NInput v-model:value="signalingUrl" placeholder="ws://localhost:4100/ws" />
        </NInputGroup>
        <NTag>本端 ID：{{ id ?? '待分配' }}</NTag>
      </NFlex>
      <NFlex align="center" style="margin-top:12px;">
        <NButton size="small" @click="refreshPeers">
          刷新在线对端
        </NButton>
        <NFlex align="center">
          <NSwitch v-model:value="autoAnswer" />
          <span>自动接听</span>
        </NFlex>
      </NFlex>
    </NCard>

    <NCard title="在线对端（来自 GET /peers）">
      <NFlex v-if="onlinePeers.length" wrap>
        <NButton
          v-for="key in onlinePeers"
          :key="key"
          type="primary"
          :disabled="callState !== 'idle' || status === 'pending'"
          @click="call(key)"
        >
          呼叫 {{ key }}
        </NButton>
      </NFlex>
      <NTag v-else type="warning">
        暂无其他在线客户端，换一个浏览器窗口（或另一台设备）打开本页即可互相呼叫
      </NTag>
    </NCard>

    <NCard :title="callState === 'in-call' ? `通话中：${remoteKey}` : '通话（上方点「呼叫」发起，或由对端呼叫后自动接听）'">
      <NFlex align="center" wrap>
        <NButton :disabled="callState === 'idle'" @click="hangUp">
          挂断
        </NButton>
        <NButton :type="micOn ? 'default' : 'warning'" @click="toggleMic">
          {{ micOn ? '静音' : '取消静音' }}
        </NButton>
        <NButton :type="cameraOn ? 'default' : 'warning'" @click="toggleCamera">
          {{ cameraOn ? '关闭摄像头' : '开启摄像头' }}
        </NButton>
        <NTag>{{ callState }}</NTag>
      </NFlex>
      <NFlex style="margin-top:12px;">
        <video ref="localVideo" autoplay muted playsinline style="flex:1;width:0;background:#000;" />
        <video ref="remoteVideo" autoplay playsinline style="flex:1;width:0;background:#000;" />
      </NFlex>
    </NCard>

    <NCard title="数据通道消息">
      <NInputGroup>
        <NInput v-model:value="messageValue" placeholder="经数据通道发送文本" @keyup.enter="sendMessage" />
        <NButton :disabled="!remoteKey" @click="sendMessage">
          发送
        </NButton>
      </NInputGroup>
      <pre style="max-height:120px;overflow:auto;">{{ messages }}</pre>
    </NCard>

    <NCard title="事件日志">
      <pre style="max-height:160px;overflow:auto;">{{ logs }}</pre>
    </NCard>

    <NCard title="对端状态">
      <pre>{{ peers }}</pre>
    </NCard>
  </NFlex>
</template>
