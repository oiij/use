<script setup lang="ts">
import type { LiveQuality, LiveRoomInfo, LiveSource } from '@oiij/use-live'
import { useLiveBroadcast, useLiveWatcher } from '@oiij/use-live'
import {
  NButton,
  NCard,
  NDivider,
  NFlex,
  NInput,
  NInputGroup,
  NInputGroupLabel,
  NInputNumber,
  NRadio,
  NRadioGroup,
  NSelect,
  NTabPane,
  NTabs,
  NTag,
} from 'naive-ui'
import { computed, onUnmounted, ref, watch } from 'vue'

/** 与 live-server 默认端口一致 */
const DEFAULT_SIGNALING_URL = 'ws://localhost:4200/ws'

/** 本次演示共享的连接与房间配置 */
const signalingUrl = ref(DEFAULT_SIGNALING_URL)
const roomId = ref('demo-room')
const roomTitle = ref('设计评审直播')
const quality = ref<LiveQuality>('medium')
const maxViewers = ref(6)
const sourceType = ref<LiveSource>('screen')
const watchRoom = ref('')

const mode = ref<'broadcast' | 'watch'>('broadcast')
const logs = ref<string[]>([])

function log(text: string) {
  const stamp = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  logs.value.unshift(`${stamp} ${text}`)
  if (logs.value.length > 40) {
    logs.value.length = 40
  }
}

/** 由信令地址推导目录地址，与服务端默认路由一致 */
const catalogUrl = computed(() => {
  try {
    const url = new URL(signalingUrl.value)
    url.protocol = url.protocol === 'wss:' ? 'https:' : 'http:'
    return `${url.origin}/live`
  }
  catch {
    return '地址格式不正确'
  }
})

const qualityOptions: { label: string, value: LiveQuality }[] = [
  { label: '低 640×360@15（约 0.3 Mbps/人）', value: 'low' },
  { label: '中 1280×720@24（约 1.2 Mbps/人）', value: 'medium' },
  { label: '高 1920×1080@30（约 2.5 Mbps/人）', value: 'high' },
]

const broadcast = useLiveBroadcast({
  url: signalingUrl,
  catalogUrl,
  room: roomId,
  title: roomTitle,
  quality,
  maxViewers,
  heartbeatInterval: 10_000,
})

const watcher = useLiveWatcher({
  url: signalingUrl,
  catalogUrl,
})

const broadcastVideo = ref<HTMLVideoElement>()
const watchVideo = ref<HTMLVideoElement>()

const isLive = computed(() => broadcast.state.value === 'live')
const isWatching = computed(() => watcher.state.value === 'watching')

/** 开播：屏幕共享需要用户点「开始共享」，摄像头会申请权限 */
async function startBroadcast() {
  try {
    await broadcast.start(sourceType.value)
    log(`开播成功，房间 ${broadcast.room.value}，来源 ${broadcast.source.value}`)
  }
  catch (error) {
    log(`开播失败：${error instanceof Error ? error.message : String(error)}`)
  }
}

async function stopBroadcast() {
  await broadcast.stop()
  log('已下播，房间已注销')
}

async function switchSource() {
  const next: LiveSource = broadcast.source.value === 'screen' ? 'camera' : 'screen'
  try {
    await broadcast.switchSource(next)
    log(`已切换到 ${next}（观众端会有约 0.5~0.6 秒闪断）`)
  }
  catch (error) {
    log(`切换来源失败：${error instanceof Error ? error.message : String(error)}`)
  }
}

async function refreshRooms() {
  const rooms = await watcher.refresh()
  log(`目录里有 ${rooms.length} 个在播房间`)
}

async function joinRoom(room = watchRoom.value || roomId.value) {
  if (!room) {
    log('先填写房间号')
    return
  }
  try {
    await watcher.watch(room)
    log(`已进入房间 ${room}，来源 ${watcher.source.value}`)
  }
  catch (error) {
    log(`进入房间失败：${error instanceof Error ? error.message : String(error)}`)
  }
}

function leaveRoom() {
  watcher.leave()
  log('已离开房间')
}

function fillRoom(info: LiveRoomInfo) {
  watchRoom.value = info.room
  void joinRoom(info.room)
}

// 观众侧流到达就贴到 video；离开或结束时摘掉，避免残留黑屏
watch([() => watcher.stream.value, watchVideo], ([stream, el]) => {
  if (el && el.srcObject !== (stream ?? null)) {
    el.srcObject = stream ?? null
  }
})

// 主播侧本地预览
watch([() => broadcast.stream.value, broadcastVideo], ([stream, el]) => {
  if (el && el.srcObject !== (stream ?? null)) {
    el.srcObject = stream ?? null
  }
})

broadcast.onViewerJoin(({ key }) => log(`观众 ${key} 已接入`))
broadcast.onViewerLeave(({ key }) => log(`观众 ${key} 已离开`))
broadcast.onError(({ error, key }) => log(`${key ?? '主播'} 错误：${error instanceof Error ? error.message : String(error)}`))

watcher.onEnded(({ reason, room }) => {
  log(`房间 ${room ?? ''} 已结束（${reason}）`)
})
watcher.onError(({ error }) => log(`观众错误：${error instanceof Error ? error.message : String(error)}`))

onUnmounted(() => {
  void broadcast.stop()
  watcher.leave()
})
</script>

<template>
  <NFlex vertical>
    <NCard title="连接与房间">
      <NFlex align="center" wrap>
        <NInputGroup style="flex:1 1 280px;min-width:0;">
          <NInputGroupLabel>信令地址</NInputGroupLabel>
          <NInput v-model:value="signalingUrl" placeholder="ws://localhost:4200/ws" />
        </NInputGroup>
        <NInputGroup style="flex:1 1 180px;min-width:0;">
          <NInputGroupLabel>房间号</NInputGroupLabel>
          <NInput v-model:value="roomId" placeholder="demo-room" />
        </NInputGroup>
        <NInputGroup style="flex:1 1 180px;min-width:0;">
          <NInputGroupLabel>标题</NInputGroupLabel>
          <NInput v-model:value="roomTitle" placeholder="可选，展示在房间目录里" />
        </NInputGroup>
      </NFlex>
      <NFlex align="center" wrap style="margin-top:12px;">
        <NTag type="info">
          目录地址：{{ catalogUrl }}
        </NTag>
        <NTag>
          本端 ID：{{ broadcast.host.value ?? watcher.host.value ?? '待分配' }}
        </NTag>
        <NButton size="small" @click="refreshRooms">
          刷新在播房间
        </NButton>
      </NFlex>
      <NDivider style="margin:12px 0;" />
      <NTag type="warning" class="demo-hint">
        浏览器要求安全上下文：请用 http://localhost:5173 打开本页，并用 pnpm --filter @oiij/use-live dev:server 起目录服务（默认 4200）
      </NTag>
    </NCard>

    <NTabs v-model:value="mode" type="line" animated>
      <NTabPane name="broadcast" tab="主播（一端开播）">
        <NCard title="开播设置">
          <NFlex align="center" wrap>
            <NRadioGroup v-model:value="sourceType" :disabled="isLive">
              <NRadio value="screen">
                屏幕共享
              </NRadio>
              <NRadio value="camera">
                摄像头
              </NRadio>
            </NRadioGroup>
            <NSelect v-model:value="quality" :options="qualityOptions" style="flex:0 1 280px;min-width:180px;max-width:100%;" :disabled="isLive" />
            <NInputGroup style="flex:0 1 180px;min-width:0;">
              <NInputGroupLabel>观众上限</NInputGroupLabel>
              <NInputNumber v-model:value="maxViewers" :min="0" :max="20" :disabled="isLive" />
            </NInputGroup>
          </NFlex>
          <NFlex align="center" wrap style="margin-top:12px;">
            <NButton type="primary" :disabled="isLive || broadcast.state.value === 'preparing'" @click="startBroadcast">
              开始直播
            </NButton>
            <NButton :disabled="!isLive" @click="stopBroadcast">
              停止直播
            </NButton>
            <NButton :disabled="!isLive" @click="switchSource">
              切换来源
            </NButton>
            <NTag :type="isLive ? 'success' : broadcast.state.value === 'error' ? 'error' : 'default'">
              {{ broadcast.state.value }}
            </NTag>
            <NTag v-if="broadcast.source.value">
              当前来源：{{ broadcast.source.value }}
            </NTag>
            <NTag type="info">
              观众 {{ broadcast.viewers.value.length }} 人
            </NTag>
          </NFlex>
          <NTag v-if="broadcast.error.value" type="error" class="demo-hint" style="margin-top:12px;">
            {{ broadcast.error.value }}
          </NTag>
        </NCard>

        <NCard title="本端画面">
          <video ref="broadcastVideo" autoplay muted playsinline style="display:block;width:100%;max-width:640px;background:#000;" />
          <NTag v-if="!isLive" type="warning" class="demo-hint" style="margin-top:8px;">
            还没开播：点「开始直播」后会采集屏幕或摄像头
          </NTag>
        </NCard>

        <NCard title="观众列表（可踢出）">
          <NFlex v-if="broadcast.viewers.value.length" vertical>
            <NFlex v-for="viewer in broadcast.viewers.value" :key="viewer.key" align="center">
              <NTag>{{ viewer.key }}</NTag>
              <NButton size="tiny" type="error" @click="broadcast.kick(viewer.key)">
                踢出
              </NButton>
            </NFlex>
          </NFlex>
          <NTag v-else type="warning" class="demo-hint">
            还没有观众：在另一个标签页打开本页并切到「观众」标签加入房间
          </NTag>
        </NCard>
      </NTabPane>

      <NTabPane name="watch" tab="观众（自动收流）">
        <NCard title="在播房间（来自 GET /live）">
          <NFlex vertical>
            <NFlex v-for="info in watcher.rooms.value" :key="info.room" align="center" justify="space-between">
              <NFlex align="center">
                <NTag type="success">
                  {{ info.room }}
                </NTag>
                <span>{{ info.title || '未命名直播' }}</span>
                <NTag size="small">
                  {{ info.source === 'screen' ? '屏幕' : '摄像头' }}
                </NTag>
                <NTag size="small">
                  {{ info.viewers }} 人观看
                </NTag>
              </NFlex>
              <NButton size="small" :disabled="isWatching" @click="fillRoom(info)">
                进入
              </NButton>
            </NFlex>
            <NTag v-if="!watcher.rooms.value.length" type="warning" class="demo-hint">
              目录为空：先确认 live-server 已启动，再点上方「刷新在播房间」
            </NTag>
          </NFlex>
        </NCard>

        <NCard title="观看">
          <NFlex align="center" wrap>
            <NInputGroup style="flex:1 1 220px;min-width:0;">
              <NInputGroupLabel>房间号</NInputGroupLabel>
              <NInput v-model:value="watchRoom" placeholder="demo-room" />
            </NInputGroup>
            <NButton type="primary" :disabled="isWatching" @click="joinRoom()">
              进入房间
            </NButton>
            <NButton :disabled="watcher.state.value === 'idle'" @click="leaveRoom">
              离开
            </NButton>
            <NTag :type="isWatching ? 'success' : watcher.state.value === 'error' ? 'error' : 'default'">
              {{ watcher.state.value }}
            </NTag>
            <NTag v-if="watcher.title.value">
              {{ watcher.title.value }}
            </NTag>
          </NFlex>
          <NTag v-if="watcher.error.value" type="error" class="demo-hint" style="margin-top:12px;">
            {{ watcher.error.value }}
          </NTag>
          <NFlex style="margin-top:12px;">
            <video ref="watchVideo" autoplay playsinline style="display:block;width:100%;max-width:720px;background:#000;" />
          </NFlex>
          <NTag v-if="!isWatching" type="warning" class="demo-hint" style="margin-top:8px;">
            未收到画面：进入房间后等主播推流；主播切源会短暂闪断并自动重连
          </NTag>
        </NCard>
      </NTabPane>
    </NTabs>

    <NCard title="事件日志">
      <pre class="demo-log">{{ logs.join('\n') }}</pre>
    </NCard>

    <NCard title="工作原理">
      <pre class="demo-pre">信令与媒体完全复用 @oiij/web-rtc：live-server 只是在同一端口上多挂了 /live 房间目录
观众不采集任何设备，只建数据通道发 { t: 'join' }，主播收到后 rtc.connect(viewerKey, { stream }) 单向推流（只挂轨、不等对端回传）
切源时主播逐路 close，观众自动重连，重连后按新画面重新推流（约 0.5~0.6 秒闪断）
一个观众一条连接，因此上行是 N 路；P0 上限建议 6 人，超过要换 SFU 或做 simulcast</pre>
    </NCard>
  </NFlex>
</template>

<style scoped>
/* 示例整体不允许横向滚动：卡片内容按容器宽度折行 */
:deep(.n-card__content),
:deep(.n-card-content) {
  min-width: 0;
  white-space: normal;
  overflow-x: hidden;
}

/* 长提示与长地址要换行，否则会把文档内容撑出横向滚动条 */
.demo-hint {
  display: inline-flex;
  max-width: 100%;
  height: auto;
  white-space: normal;
  line-height: 1.6;
  padding-top: 4px;
  padding-bottom: 4px;
}

.demo-hint :deep(.n-tag__content) {
  white-space: normal;
  word-break: break-word;
}

.demo-pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-x: hidden;
}

/* 日志只做纵向滚动，长行折行而不是横向拖动 */
.demo-log {
  margin: 0;
  max-height: 180px;
  overflow-y: auto;
  overflow-x: hidden;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
