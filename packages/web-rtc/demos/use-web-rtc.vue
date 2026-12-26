<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { useWebRTC } from '@oiij/web-rtc'
import { NButton, NCard, NFlex, NInput, NInputGroup, NInputGroupLabel, NSwitch, NTabPane, NTabs, NTag } from 'naive-ui'
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'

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
/** 通话模式：一对一 / 一对多（mesh） */
const mode = ref<'single' | 'mesh'>('single')
const meshTargets = ref('')
const meshState = ref<'idle' | 'connecting' | 'in-call'>('idle')
/** mesh 当前画面来源：摄像头 / 屏幕共享，用于演示原地换轨 */
const meshSource = ref<'camera' | 'screen'>('camera')
/** 推流码率上限（Mbps），演示 setMaxBitrate；用字符串与 NInput 绑定 */
const maxBitrateMbps = ref('1.5')
const MESH_NOTES = [
  '同一份本地流会挂到每一条连接：N 路就是 N 条上行，属于 mesh 拓扑，没有服务端混流',
  '一路失败不影响其它路：失败原因走 onError 事件，也在 connectStreamAll 的 failed 里',
  '所有对端共用一个信令连接；「挂断全部」等价于 closeAll()，只关点对点连接',
  '规模建议 N ≤ 4，再往上要换 SFU 或做 simulcast 码率分层',
  '「换源」用 replaceStreamAll：同 kind 复用 sender 调 replaceTrack，不重新协商，对端画面不断流',
  '「码率上限」用 setMaxBitrate：写进每条 sender 的 encodings.maxBitrate，未 establish 的连接会等协商稳定后补发',
  '「运行统计」用 stats(key) 读单路、stats() 聚合全部：码率按两次采样的字节差算，RTT 取 candidate-pair，丢包取 inbound-rtp',
].join('\n')

// 信令地址做成响应式：改地址会重建连接，本端 ID 由服务端重新下发
const {
  id,
  status,
  peers,
  remoteStreams,
  connect,
  connectStream,
  connectStreamAll,
  connectAll,
  send,
  close,
  closeAll,
  replaceStreamAll,
  setMaxBitrate,
  stats,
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
/** 本端主动发起的对端，收到媒体轨时不再走「自动接听」 */
const outgoing = new Set<string>()
/** 一对多场景下每一路 video 元素，用于把远端流贴上去 */
const meshVideos = new Map<string, HTMLVideoElement>()
const meshKeys = computed(() => [...remoteStreams.value.keys()])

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
  outgoing.add(key)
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
  finally {
    outgoing.delete(key)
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

/** 把「输入框里的 ID 列表」和「在线对端」解析成去重后的目标列表 */
function resolveMeshTargets(extra: string[] = []): string[] {
  const typed = meshTargets.value.split(/[\s,，、]+/)
  return [...new Set([...typed, ...extra].map(key => key.trim()).filter(key => key && key !== id.value))]
}

function joinOnlinePeers() {
  meshTargets.value = resolveMeshTargets(onlinePeers.value).join(', ')
}

/** 把某一路 video 元素登记下来并贴上已有远端流 */
function setMeshVideo(key: string, el: Element | ComponentPublicInstance | null) {
  if (!(el instanceof HTMLVideoElement)) {
    meshVideos.delete(key)
    return
  }
  meshVideos.set(key, el)
  const stream = remoteStreams.value.get(key)
  if (stream && el.srcObject !== stream) {
    el.srcObject = stream
  }
}

// 远端流变化时把新到的流贴到对应的 video 上
watch(remoteStreams, (map) => {
  for (const [key, el] of meshVideos) {
    const stream = map.get(key)
    if (stream && el.srcObject !== stream) {
      el.srcObject = stream
    }
  }
})

/** 一对多：一次采集，把同一条流挂到所有目标对端 */
async function callAll() {
  const targets = resolveMeshTargets()
  if (!targets.length) {
    log('先填写要连接的对方 ID（逗号或空格分隔），或点「加入全部在线对端」')
    return
  }
  if (meshState.value !== 'idle') {
    return
  }
  meshState.value = 'connecting'
  for (const key of targets) {
    outgoing.add(key)
  }
  try {
    const local = await ensureLocalStream()
    const { streams, failed } = await connectStreamAll(targets, local)
    connectAll([...streams.keys()], { label: 'chat' })
    meshState.value = streams.size > 0 ? 'in-call' : 'idle'
    log(`一对多接通 ${streams.size} 路${failed.length ? `，失败 ${failed.length} 路（${failed.map(item => item.key).join('、')}）` : ''}`)
    if (streams.size === 0) {
      stopLocalStream()
    }
  }
  catch (error) {
    log(`一对多失败：${error instanceof Error ? error.message : String(error)}`)
    meshState.value = 'idle'
  }
  finally {
    for (const key of targets) {
      outgoing.delete(key)
    }
  }
}

/** 一对多被叫：远端流已到，补挂自己的流即可（与主叫复用同一段逻辑） */
async function answerMesh(key: string) {
  if (answering.has(key)) {
    return
  }
  answering.add(key)
  try {
    const local = await ensureLocalStream()
    await connectStream(key, local)
    connect(key, { label: 'chat' })
    meshState.value = 'in-call'
    log(`一对多：已接听 ${key}`)
  }
  catch (error) {
    log(`一对多接听 ${key} 失败：${error instanceof Error ? error.message : String(error)}`)
  }
  finally {
    answering.delete(key)
  }
}

function hangUpAll() {
  closeAll()
  for (const el of meshVideos.values()) {
    el.srcObject = null
  }
  stopLocalStream()
  meshState.value = 'idle'
  log('一对多：已挂断全部')
}

/** 采一路纯画面（摄像头或屏幕共享），音频继续用已有本地流 */
async function captureScreenOrCamera(kind: 'camera' | 'screen'): Promise<MediaStream> {
  if (kind === 'screen') {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      throw new Error('当前环境不支持屏幕共享（需要 https 或 localhost）')
    }
    return navigator.mediaDevices.getDisplayMedia({ video: true })
  }
  return navigator.mediaDevices.getUserMedia({ video: true })
}

/** 原地换轨：不重新协商，对端画面不断流 */
async function switchMeshSource() {
  if (meshState.value !== 'in-call' || !meshKeys.value.length) {
    log('先接通至少一路对端，再演示原地换轨')
    return
  }
  const next: 'camera' | 'screen' = meshSource.value === 'camera' ? 'screen' : 'camera'
  try {
    const video = await captureScreenOrCamera(next)
    const audio = localStream?.getAudioTracks() ?? []
    const merged = new MediaStream([...video.getVideoTracks(), ...audio])
    localStream?.getVideoTracks().forEach(track => track.stop())
    localStream = merged
    if (localVideo.value) {
      localVideo.value.srcObject = merged
    }
    const { failed } = await replaceStreamAll(meshKeys.value, merged)
    meshSource.value = next
    log(`已原地换轨到${next === 'screen' ? '屏幕共享' : '摄像头'}：${meshKeys.value.length - failed.length} 路成功${failed.length ? `，${failed.length} 路失败已断开` : ''}`)
    failed.forEach(item => close(item.key))
  }
  catch (error) {
    log(`换轨失败：${error instanceof Error ? error.message : String(error)}`)
  }
}

/** 把码率上限下发到全部连接（未建立完成的会等协商完成补发） */
async function applyMaxBitrate() {
  const mbps = Number(maxBitrateMbps.value)
  if (!Number.isFinite(mbps) || mbps <= 0) {
    log('码率上限要填正数（单位 Mbps），例如 1.5')
    return
  }
  await setMaxBitrate(Math.round(mbps * 1_000_000))
  log(`已对 ${meshKeys.value.length} 路连接下发码率上限 ${mbps} Mbps`)
}

/** 每条连接的运行统计：码率来自两次 getStats 的字节差，首次没有差值 */
const peerStats = ref<Record<string, Awaited<ReturnType<typeof stats>>>>({})
const totalStats = ref<Awaited<ReturnType<typeof stats>>>()

async function refreshStats() {
  const keys = [...remoteStreams.value.keys()]
  if (!keys.length) {
    peerStats.value = {}
    totalStats.value = undefined
    return
  }
  const entries = await Promise.all(keys.map(async key => [key, await stats(key)] as const))
  peerStats.value = Object.fromEntries(entries)
  totalStats.value = await stats()
}

let statsTimer: number | undefined
watch(meshKeys, (keys) => {
  window.clearInterval(statsTimer)
  if (!keys.length) {
    peerStats.value = {}
    totalStats.value = undefined
    return
  }
  void refreshStats()
  statsTimer = window.setInterval(() => void refreshStats(), 2_000)
}, { immediate: true })

/** 码率转文案：低于 1 Mbps 用 kbps，避免小流量一律显示 0.00 */
function mbps(value?: number) {
  if (value === undefined) {
    return '—'
  }
  return value < 1_000_000
    ? `${(value / 1_000).toFixed(1)} kbps`
    : `${(value / 1_000_000).toFixed(2)} Mbps`
}

/** 秒转毫秒文案 */
function ms(value?: number) {
  return value === undefined ? '—' : `${Math.round(value * 1000)} ms`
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
  if (mode.value === 'mesh') {
    // 自己主动发起的那几路不再自动接听，只处理别人打进来的
    if (autoAnswer.value && !outgoing.has(key)) {
      void answerMesh(key)
    }
    return
  }
  if (remoteVideo.value) {
    remoteVideo.value.srcObject = stream
  }
  if (autoAnswer.value) {
    void answer(key)
  }
})
onStateChange(({ key, status: peerStatus }) => {
  log(`${key} -> ${peerStatus}`)
  if (mode.value === 'mesh') {
    if (peerStatus === 'closed' || peerStatus === 'failed') {
      outgoing.delete(key)
      // close() 内会先触发状态再清理远端流，等一拍再判断是否已无对端
      void nextTick(() => {
        if (remoteStreams.value.size === 0 && meshState.value !== 'connecting') {
          meshState.value = 'idle'
          stopLocalStream()
        }
      })
    }
    return
  }
  if (key === remoteKey.value && (peerStatus === 'closed' || peerStatus === 'failed')) {
    stopLocalStream()
    resetCall()
  }
})
onError(({ error, key }) => log(`${key ?? '信令'} 错误：${error instanceof Error ? error.message : String(error)}`))

// 切换标签页会重建 video 元素，重新把已有的流贴回去
watch(localVideo, (el) => {
  if (el) {
    el.srcObject = localStream ?? null
  }
})
watch([remoteVideo, remoteKey], () => {
  if (!remoteVideo.value) {
    return
  }
  remoteVideo.value.srcObject = (remoteKey.value ? remoteStreams.value.get(remoteKey.value) : undefined) ?? null
})

onUnmounted(() => {
  window.clearInterval(statsTimer)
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
        <NInputGroup class="demo-field">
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

    <NTabs v-model:value="mode" type="line" animated>
      <NTabPane name="single" tab="一对一通话">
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
          <NTag v-else type="warning" class="demo-hint">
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
          <pre class="demo-pre">{{ messages }}</pre>
        </NCard>
      </NTabPane>

      <NTabPane name="mesh" tab="一对多（mesh）">
        <NCard title="一对多：一次采集，同时连多路">
          <NInputGroup class="demo-field">
            <NInputGroupLabel>目标 ID</NInputGroupLabel>
            <NInput v-model:value="meshTargets" placeholder="用逗号或空格分隔，例如 peer-a, peer-b" />
            <NButton @click="joinOnlinePeers">
              加入全部在线
            </NButton>
          </NInputGroup>
          <NFlex align="center" wrap style="margin-top:12px;">
            <NButton
              type="primary"
              :disabled="meshState !== 'idle'"
              @click="callAll"
            >
              呼叫全部
            </NButton>
            <NButton :disabled="meshState === 'idle'" @click="hangUpAll">
              挂断全部
            </NButton>
            <NButton :type="micOn ? 'default' : 'warning'" @click="toggleMic">
              {{ micOn ? '静音' : '取消静音' }}
            </NButton>
            <NButton :type="cameraOn ? 'default' : 'warning'" @click="toggleCamera">
              {{ cameraOn ? '关闭摄像头' : '开启摄像头' }}
            </NButton>
            <NTag :type="meshState === 'in-call' ? 'success' : meshState === 'connecting' ? 'info' : 'default'">
              {{ meshState }}
            </NTag>
            <NTag>已接通 {{ meshKeys.length }} 路</NTag>
          </NFlex>
          <NTag v-if="!meshKeys.length" type="warning" class="demo-hint" style="margin-top:12px;">
            还没有远端画面：填写目标 ID 后点「呼叫全部」，或被对端呼叫（自动接听开启时）即可
          </NTag>
          <NFlex v-else wrap style="margin-top:12px;">
            <div v-for="key in meshKeys" :key="key" style="width:240px;">
              <video
                :ref="el => setMeshVideo(key, el)"
                autoplay
                playsinline
                style="width:240px;background:#000;"
              />
              <NTag size="small">
                {{ key }}
              </NTag>
            </div>
          </NFlex>
          <NFlex style="margin-top:12px;">
            <video ref="localVideo" autoplay muted playsinline style="width:240px;background:#000;" />
            <span style="align-self:flex-end;">本端画面</span>
          </NFlex>
        </NCard>
        <NCard title="原地换轨与码率上限">
          <NFlex align="center" wrap>
            <NTag type="info">
              当前来源：{{ meshSource === 'screen' ? '屏幕共享' : '摄像头' }}
            </NTag>
            <NButton :disabled="meshState !== 'in-call'" @click="switchMeshSource">
              换成{{ meshSource === 'screen' ? '摄像头' : '屏幕共享' }}
            </NButton>
            <NInputGroup style="flex:0 1 220px;min-width:0;">
              <NInputGroupLabel>码率上限</NInputGroupLabel>
              <NInput v-model:value="maxBitrateMbps" placeholder="1.5" />
              <NButton @click="applyMaxBitrate">
                下发
              </NButton>
            </NInputGroup>
          </NFlex>
          <NTag type="warning" class="demo-hint" style="margin-top:12px;">
            「换源」走 replaceStreamAll：只换 sender 上的轨，不重新协商，对端画面不会断；码率按 Mbps 换算成 bps 后写入每条连接的 sender
          </NTag>
        </NCard>
        <NCard title="运行统计（每 2 秒采样，单路用 stats(key)，全部用 stats()）">
          <NFlex vertical>
            <NFlex v-for="key in meshKeys" :key="key" align="center" wrap>
              <NTag size="small" type="success">
                {{ key }}
              </NTag>
              <span>上行 {{ mbps(peerStats[key]?.outboundBitrate) }}</span>
              <span>下行 {{ mbps(peerStats[key]?.inboundBitrate) }}</span>
              <span>RTT {{ ms(peerStats[key]?.rtt) }}</span>
              <span>丢包 {{ peerStats[key]?.packetsLost ?? 0 }}</span>
              <span>帧率 {{ peerStats[key]?.framesPerSecond ?? '—' }} fps</span>
            </NFlex>
            <NTag v-if="!meshKeys.length" type="warning" class="demo-hint">
              还没有连接：接通任意一路后这里会按连接列出码率、丢包与 RTT
            </NTag>
            <NFlex v-else align="center" wrap>
              <NTag size="small" type="info">
                全部聚合
              </NTag>
              <span>上行 {{ mbps(totalStats?.outboundBitrate) }}</span>
              <span>下行 {{ mbps(totalStats?.inboundBitrate) }}</span>
              <span>RTT {{ ms(totalStats?.rtt) }}</span>
              <span>丢包 {{ totalStats?.packetsLost ?? 0 }}</span>
            </NFlex>
          </NFlex>
          <NFlex align="center" wrap style="margin-top:12px;">
            <NButton size="small" @click="refreshStats">
              立即采样
            </NButton>
            <NTag type="warning" class="demo-hint">
              码率来自两次 getStats 的字节差，首次采样显示 —
            </NTag>
          </NFlex>
        </NCard>
        <NCard title="一对多说明">
          <pre class="demo-pre">{{ MESH_NOTES }}</pre>
        </NCard>
      </NTabPane>
    </NTabs>

    <NCard title="事件日志">
      <pre class="demo-pre demo-log">{{ logs }}</pre>
    </NCard>

    <NCard title="对端状态">
      <pre class="demo-pre">{{ peers }}</pre>
    </NCard>
  </NFlex>
</template>

<style scoped>
/* 让卡片内容可收缩，避免长提示、长日志把文档撑出横向滚动条 */
:deep(.n-card__content),
:deep(.n-card-content) {
  min-width: 0;
  white-space: normal;
  overflow-x: hidden;
}

:deep(.n-card-header__main) {
  min-width: 0;
  white-space: normal;
  word-break: break-word;
}

/* 长提示标签：允许换行，宽度跟随内容但不超出卡片 */
.demo-hint {
  display: inline-flex;
  max-width: 100%;
  height: auto;
  padding: 4px 0;
  line-height: 1.6;
  white-space: normal;
}

.demo-hint :deep(.n-tag__content) {
  white-space: normal;
  word-break: break-word;
}

/* 输入组：窄屏下收缩而不是撑出横向滚动 */
.demo-field {
  flex: 1 1 280px;
  min-width: 0;
  max-width: 100%;
}

/* 代码块：换行 + 纵向滚动，不再横向滚动 */
.demo-pre {
  margin: 0;
  max-width: 100%;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-x: hidden;
}

.demo-log {
  max-height: 160px;
  overflow-y: auto;
}
</style>
