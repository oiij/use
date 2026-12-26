# UseWebRTC

## 功能描述

**UseWebRTC** 是一个用于实现 WebRTC 实时通信的 Vue 组合式函数。它为每个对端维护独立的 `RTCPeerConnection`，支持数据通道、媒体流、ICE 候选缓存与完美协商（perfect negotiation），可用于视频通话、语音通话和实时数据共享应用。

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/web-rtc

# 使用 npm
npm install @oiij/web-rtc

# 使用 yarn
yarn add @oiij/web-rtc
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0

## 本地信令服务

服务端与客户端同属 `@oiij/web-rtc`，通过子路径 `@oiij/web-rtc/server` 引入：

```ts
import { createRtcServer, createWsHooks } from '@oiij/web-rtc/server'
```

也可以直接运行内置 CLI：

```bash
# 直接运行 server/cli.ts 源码，无需先构建
pnpm --filter @oiij/web-rtc dev:server
# 或使用全局命令
npx web-rtc-server
# 默认监听 http://localhost:4100，WebSocket 路径 /ws
```

支持环境变量 `RTC_PORT`、`RTC_HOST`、`RTC_PATH`、`RTC_CORS`，并提供 `GET /health`、`GET /peers` 两个查询接口。`GET /peers` 返回在线标识数组，可直接用来做「拨号列表」，无需让用户手输 ID：

```ts
// ws://localhost:4100/ws -> http://localhost:4100/peers
const response = await fetch('http://localhost:4100/peers')
const keys: string[] = await response.json()
const others = keys.filter(key => key !== id.value)
```

> 示例页（5173）与信令服务（4100）不同源，这两个接口默认返回 `Access-Control-Allow-Origin: *` 并支持 `OPTIONS` 预检，所以 `fetch` 能直接拿到数据；要限定来源时传 `cors: 'https://your-site.com'` 或设置 `RTC_CORS`。

```ts
import { createRtcServer } from '@oiij/web-rtc/server'

const { app, hub } = createRtcServer({
  // 握手鉴权：返回 false 时以 401 拒绝连接
  onConnect: request => request.headers.get('authorization') === 'Bearer secret',
  maxPayloadSize: 64 * 1024, // 单条信令最大字节数（按 UTF-8 字节计）
  maxMessagesPerSecond: 50, // 单连接每秒信令上限，传 0 关闭限流
})
```

```ts
// 由服务端自动分配标识
const { id, peers } = useWebRTC('ws://localhost:4100/ws')

// 也可以指定固定标识，便于互相输入对方 ID 建立连接
const { id } = useWebRTC('ws://localhost:4100/ws?key=alice')
```

## 完整示例：一对一音视频通话

下面这套示例可以直接跑起来：一个信令服务 + 两个浏览器窗口，点一次「呼叫」就能双向出画面。

### 三步跑通

```bash
# 1. 启动信令服务（默认 http://localhost:4100，WebSocket 路径 /ws；直接跑源码，无需先构建）
pnpm --filter @oiij/web-rtc dev:server
# 或 npx web-rtc-server

# 2. 启动文档站，浏览器打开 http://localhost:5173/web-rtc/use-web-rtc
pnpm docs:dev

# 3. 再开一个窗口打开同一页面（或另一台同网段设备）：
#    两侧都点「刷新在线对端」，任一侧点「呼叫 <对方 ID>」即接通
```

> 摄像头只在 `https` 或 `localhost` 下可用；同一台机器开两个窗口也能各自采集到画面。页面是 https 时 `ws://` 会被浏览器拦截，此时信令地址需换成 `wss://`（自建服务在外层加 TLS 反代即可）。

<demo vue="./use-web-rtc.vue" title="UseWebRTC" />

### 完整组件代码

<details>
<summary>展开完整源码（与上方 demo 一致）</summary>

```vue
<script setup lang="ts">
import { useWebRTC } from '@oiij/web-rtc'
import { computed, onUnmounted, ref } from 'vue'

const signalingUrl = ref('ws://localhost:4100/ws')
const autoAnswer = ref(true)
const onlinePeers = ref<string[]>([])
const callState = ref<'idle' | 'calling' | 'in-call'>('idle')
const remoteKey = ref<string>()
const localVideo = ref<HTMLVideoElement>()
const remoteVideo = ref<HTMLVideoElement>()

const { id, status, connect, connectStream, send, close, destroy, onReady, onChannel, onTrack, onStateChange, onError } =
  useWebRTC(() => signalingUrl.value)

let localStream: MediaStream | undefined

// 在线列表：由信令服务的 GET /peers 推导
const peersUrl = computed(() => {
  const url = new URL(signalingUrl.value)
  url.protocol = url.protocol === 'wss:' ? 'https:' : 'http:'
  return `${url.origin}/peers`
})

async function refreshPeers() {
  const response = await fetch(peersUrl.value)
  const keys = await response.json() as string[]
  onlinePeers.value = keys.filter(key => key !== id.value)
}

// 本地采集：没有摄像头时退回纯语音
async function ensureLocalStream() {
  localStream ??= await navigator.mediaDevices
    .getUserMedia({ video: true, audio: true })
    .catch(() => navigator.mediaDevices.getUserMedia({ audio: true }))
  localVideo.value!.srcObject = localStream
  return localStream
}

// 主叫
async function call(key: string) {
  remoteKey.value = key
  callState.value = 'calling'
  try {
    const local = await ensureLocalStream()
    connect(key, { label: 'chat' })
    remoteVideo.value!.srcObject = await connectStream(key, local)
    callState.value = 'in-call'
  }
  catch (error) {
    console.error('呼叫失败', error)
    close(key)
    callState.value = 'idle'
  }
}

// 被叫：远端轨已到，补挂自己的流后立即拿到远端流
async function answer(key: string) {
  remoteKey.value = key
  callState.value = 'calling'
  const local = await ensureLocalStream()
  remoteVideo.value!.srcObject = await connectStream(key, local)
  connect(key, { label: 'chat' })
  callState.value = 'in-call'
}

function hangUp() {
  if (remoteKey.value) {
    close(remoteKey.value)
  }
  localStream?.getTracks().forEach(track => track.stop())
  localStream = undefined
  localVideo.value!.srcObject = null
  remoteVideo.value!.srcObject = null
  remoteKey.value = undefined
  callState.value = 'idle'
}

onReady(refreshPeers)
onTrack(({ key, stream }) => {
  remoteVideo.value!.srcObject = stream
  if (autoAnswer.value && callState.value === 'idle') {
    void answer(key)
  }
})
onChannel(({ key, channel }) => {
  channel.onmessage = event => console.log(`${key}: ${event.data}`)
  send(key, '你好，通话已建立')
})
onStateChange(({ key, status }) => {
  if (key === remoteKey.value && (status === 'closed' || status === 'failed')) {
    hangUp()
  }
})
onError(({ error }) => console.error(error))

onUnmounted(() => {
  hangUp()
  destroy()
})
</script>

<template>
  <p>状态：{{ status }}，本端 ID：{{ id ?? '待分配' }}</p>
  <p>
    在线对端：
    <button v-for="key in onlinePeers" :key="key" :disabled="callState !== 'idle'" @click="call(key)">
      呼叫 {{ key }}
    </button>
  </p>
  <p>
    <button :disabled="callState === 'idle'" @click="hangUp">
      挂断
    </button>
  </p>
  <video ref="localVideo" autoplay muted playsinline />
  <video ref="remoteVideo" autoplay playsinline />
</template>
```

</details>

### 呼叫与接听分别发生什么

| 阶段 | 主叫 | 被叫 |
| --- | --- | --- |
| 建连 | `connect(key)` 建数据通道，`connectStream(key, local)` 挂本地轨并等待对端首个媒体轨 | 收到 `offer` 自动建会话，`onTrack` 触发并拿到远端流 |
| 回传媒体 | 收到 `answer` 后 wait 结束，返回远端流 | `connectStream(key, local)` 挂上自己的轨并**立即**返回已到的远端流 |
| 挂断 | `close(key)` 关闭连接并发出 `bye` | 收到 `bye` 自动 `close`，`onStateChange` 里可以把界面复位 |

`connectStream` 是幂等的：同一对端已有远端流时不会重复等待，而且本地轨按轨道去重挂载，所以「主叫」和「被叫」可以复用同一段代码，重复调用不会出现重复轨道。

### 常见问题

| 现象 | 原因与处理 |
| --- | --- |
| `status` 一直是 `pending` | 信令服务没启动或地址不对；先访问 `http://localhost:4100/health` 确认 |
| 在线列表为空 | 只有一个客户端在用；换设备/窗口打开，或两侧都点「刷新在线对端」 |
| 点呼叫后报「不支持摄像头采集」 | 页面不是 `https`/`localhost`，浏览器禁用了 `getUserMedia` |
| 双方都在同机测试，画面重复 | 正常现象：两个窗口采集的是同一个摄像头 |
| 跨公网连不上（本地网络 OK） | 只配了 STUN，对称 NAT 下需要 TURN；通过 `iceServers` 传入自有 TURN 服务器 |
| 呼叫时提示 `target peer not found` | 对方已断线或 ID 已变化，刷新在线列表后重试 |

## 使用示例

### 数据通道

```vue
<script setup>
import { useWebRTC } from '@oiij/web-rtc'

const { id, status, peers, connect, onChannel } = useWebRTC('ws://localhost:4100/ws')

onChannel(({ key, channel }) => {
  channel.onmessage = (e) => {
    console.log(`收到 ${key} 的消息:`, e.data)
  }
})

function connectTo(targetId) {
  const channel = connect(targetId, { label: 'chat' })
  channel?.send('Hello!')
}
</script>

<template>
  <p>状态: {{ status }}</p>
  <p>ID: {{ id }}</p>
  <p>对端: {{ peers.map(peer => `${peer.key}:${peer.status}`).join(', ') }}</p>
  <button @click="connectTo('target-id')">
    连接
  </button>
</template>
```

### 一对多（mesh）

每个对端一条独立连接，因此「一对多」= 一次采集 + 多条连接。示例页的「一对多（mesh）」标签页就是这段逻辑：填目标 ID（或点「加入全部在线」）→ 呼叫全部 → 每路一个 video；挂断走 `closeAll()`。

```vue
<script setup>
import { useWebRTC } from '@oiij/web-rtc'
import { ref } from 'vue'

const targets = ref('peer-1, peer-2')
const { remoteStreams, connectStreamAll, connectAll, closeAll } = useWebRTC('ws://localhost:4100/ws')

const videos = new Map<string, HTMLVideoElement>()
function setVideo(key: string, el: Element | null) {
  if (!(el instanceof HTMLVideoElement)) {
    videos.delete(key)
    return
  }
  videos.set(key, el)
  const stream = remoteStreams.value.get(key)
  if (stream) {
    el.srcObject = stream
  }
}

async function callAll() {
  const keys = targets.value.split(/[\s,，、]+/).filter(Boolean)
  const local = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
  const { streams, failed } = await connectStreamAll(keys, local)
  connectAll([...streams.keys()], { label: 'chat' })
  console.warn('未接通：', failed.map(item => item.key))
}
</script>

<template>
  <button @click="callAll">
    呼叫全部
  </button>
  <button @click="closeAll()">
    挂断全部
  </button>
  <div v-for="key in [...remoteStreams.keys()]" :key="key">
    <video :ref="el => setVideo(key, el)" autoplay playsinline />
    <span>{{ key }}</span>
  </div>
</template>
```

| 关注点 | 说明 |
| --- | --- |
| 单路失败 | `connectStreamAll` 不 reject，失败项进 `failed` 并触发 `onError`，其它路照常接通 |
| 重复调用 | 同一条流挂多次只 `addTrack` 一次（按 track 去重），呼叫/接听可复用同一段逻辑 |
| 远端流管理 | `remoteStreams` 是按 key 索引的 `Map`，`close(key)` / 对端 `bye` 后自动移除 |
| 规模 | mesh 拓扑：N 路 = N 条上行，建议 `N ≤ 4`；更大规模要换 SFU 或 simulcast 分层 |
| 数据广播 | `connectAll(keys)` 拿到每条通道，或使用 `broadcast(data)` 群发（通道未 open 会被跳过） |

### 原地换轨与码率上限

换摄像头/屏幕、或切换画质时不希望观众闪断，用 `replaceStream` / `replaceStreamAll`：按 kind 复用同一条 sender 调 `replaceTrack`，只有缺失或多余的 kind 才会重新协商。

```ts
import { useWebRTC } from '@oiij/web-rtc'

const rtc = useWebRTC('ws://localhost:4100/ws', {
  maxBitrate: 1_500_000, // 新建的连接一律 1.5 Mbps 上限
})

const camera = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
await rtc.connectStreamAll(['peer-1', 'peer-2'], camera)

// 换成屏幕共享：原地 replaceTrack，不重新协商，对端画面不断流
const screen = await navigator.mediaDevices.getDisplayMedia({ video: true })
const { failed } = await rtc.replaceStreamAll(['peer-1', 'peer-2'], screen)
if (failed.length) {
  // 换轨失败的对端只能退回「断开 + 重连」
  failed.forEach(key => rtc.close(key))
}

// 动态调码率：省略 keys 时对全部连接生效
rtc.setMaxBitrate(600_000, ['peer-1'])
```

| 关注点 | 说明 |
| --- | --- |
| sender 复用 | 同 kind 只保留一条 sender；多出来的同 kind sender 会被置 `null` 停推 |
| 缺失 kind | 新流带了对端还没有的 kind（如原来纯视频，换成带音频）会自动 `addTrack` 并重新协商 |
| 码率时机 | 连接未 establish 时 `setMaxBitrate` 先记住目标值，`connected` / 协商 stable 后补发，不会丢设置 |
| 失败语义 | `replaceStreamAll` 不 reject，失败项进 `failed` 并触发 `onError`；`replaceStream` 单路调用会抛错 |

### 运行统计（码率 / 丢包 / RTT）

```ts
const rtc = useWebRTC('ws://localhost:4100/ws')
await rtc.connectStreamAll(['peer-1', 'peer-2'], stream)

// 单条连接
const one = await rtc.stats('peer-1')
console.log(one?.outboundBitrate, one?.inboundBitrate, one?.rtt, one?.packetsLost)

// 聚合全部连接：字节与丢包累加，rtt / jitter 取最大值
const total = await rtc.stats()
console.log(total?.outboundBitrate, total?.frameWidth, total?.frameHeight, total?.framesPerSecond)

// 码率要两次采样才有值，所以按 2 秒节拍轮询最自然
const timer = setInterval(() => void rtc.stats(), 2_000)
```

| 指标 | 来源 | 备注 |
| --- | --- | --- |
| `outboundBitrate` / `inboundBitrate` | `outbound-rtp` / `inbound-rtp` 的 `bytesSent` / `bytesReceived` 差值 | 首次采样为 `undefined` |
| `packetsLost` / `jitter` | `inbound-rtp` | 聚合时 `packetsLost` 累加、`jitter` 取最大 |
| `rtt` | 生效的 `candidate-pair.currentRoundTripTime` | 单位秒 |
| `framesPerSecond` / `frameWidth` / `frameHeight` | 上行优先 `outbound-rtp.framesPerSecond`（缺失时用 `framesEncoded` 差值），纯收流侧用 `inbound-rtp.framesDecoded` 差值；分辨率取 `inbound-rtp`（kind 为 video） | 无视频或首次采样时为 `undefined` |
| `bytesSent` / `bytesReceived` | 累计值 | 便于自己算区间码率 |

`requestRenegotiation(key)` 可对指定连接补一次 offer，用于兜底「连续加轨时被吞掉的协商」。


```ts
import type { RtcSignalMessage } from '@oiij/web-rtc'
import { useWebRTC } from '@oiij/web-rtc'

const socket = new WebSocket('ws://localhost:4100/ws')
const handlers = new Set<(message: RtcSignalMessage) => void>()

socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data)
  handlers.forEach(handler => handler(message))
})

const { connect } = useWebRTC('ws://localhost:4100/ws', {
  transport: {
    send: message => socket.send(JSON.stringify(message)),
    onMessage(handler) {
      handlers.add(handler)
      return () => handlers.delete(handler)
    },
    close: () => socket.close(),
  },
})

connect('peer-1')
```

## API

### `useWebRTC(url, options?)`

创建 WebRTC 连接管理对象。

#### 参数

| 参数      | 类型                              | 说明                           |
| --------- | --------------------------------- | ------------------------------ |
| `url`     | `MaybeRefOrGetter<string \| URL>` | 信令服务器地址，支持响应式引用 |
| `options` | `UseWebRTCOptions`                | 配置选项                       |

#### UseWebRTCOptions

| 选项                | 类型               | 默认值   | 说明                                                   |
| ------------------- | ------------------ | -------- | ------------------------------------------------------ |
| `protocols`         | `string[]`         | `[]`     | WebSocket 子协议列表                                   |
| `transport`         | `RtcSignaling`     | -        | 自定义信令通道，用于复用已有连接或测试                 |
| `autoConnect`       | `boolean`          | `true`   | 是否自动建立信令连接                                   |
| `polite`            | `boolean \| 'auto'` | `'auto'` | 协商冲突角色，`auto` 按 key 字典序自动决定             |
| `heartbeatInterval` | `number`           | `25000`  | 信令心跳间隔（毫秒），传 `0` 关闭，仅内置 WebSocket 信令生效 |
| `heartbeatTimeout`  | `number`           | `8000`   | 信令存活超时（毫秒），期间收到任意信令即视为存活             |
| `streamTimeout`     | `number`           | `15000`  | 等待对端首个媒体轨的超时（毫秒），传 `0` 不超时             |
| `RTCConfiguration`  | `RTCConfiguration` | -        | 透传给 `RTCPeerConnection` 的原生配置（如 iceServers），未传 `iceServers` 时默认使用公共 STUN |
| `maxBitrate`        | `number`           | -        | 推流码率上限（bps），新建连接时会记住该值，连接 establish 后自动写入每个 sender |

#### 返回值

| 属性                                   | 类型                          | 说明                                   |
| -------------------------------------- | ----------------------------- | -------------------------------------- |
| `id`                                   | `Ref<string \| undefined>`    | 本端标识                               |
| `status`                               | `Ref<Status>`                 | 整体状态                               |
| `peers`                                | `ComputedRef<RtcPeerState[]>` | 全部对端状态                           |
| `connected`                            | `ComputedRef<string[]>`       | 已连通的对端标识列表                   |
| `remoteStreams`                        | `ComputedRef<Map<string, MediaStream>>` | 各对端远端流，对端关闭后自动移除 |
| `connect(key, options?)`               | `Function`                    | 建立数据通道                           |
| `connectStream(key, stream, options?)` | `Function`                    | 建立媒体流连接，超时或关闭时 reject；远端流已到达时补挂本地流并立即返回该流 |
| `connectStreamAll(keys, stream, options?)` | `Function`                | 一对多接通，返回 `{ streams, failed }`，单路失败不影响其它路且不 reject |
| `connectAll(keys, options?)`           | `Function`                    | 一对多建数据通道，返回按对端索引的通道 Map |
| `replaceStream(key, stream)`           | `Function`                    | 原地换轨：复用已有 sender 调 `replaceTrack`，观众端不闪断；连接不存在时抛错 |
| `replaceStreamAll(keys, stream)`       | `Function`                    | 一对多原地换轨，返回 `{ failed }`，失败项不 reject |
| `setMaxBitrate(bitrate, keys?)`        | `Function`                    | 给指定（或全部）连接下发码率上限，未 establish 时等协商完成再补发 |
| `stats(key?)`                          | `Function`                    | 运行统计：传 `key` 读单路，省略时聚合全部连接；码率按字节差算，首次 `undefined` |
| `requestRenegotiation(key)`            | `Function`                    | 对指定连接补一次 offer，兜底连续加轨被吞掉的协商 |
| `send(key, data)`                      | `Function`                    | 向指定对端发送数据                     |
| `broadcast(data)`                      | `Function`                    | 向所有对端广播数据                     |
| `close(key)`                           | `Function`                    | 先发 `bye` 再关闭指定对端，并 reject 未决的媒体流等待 |
| `closeAll(keys?)`                      | `Function`                    | 批量关闭对端，省略参数时关闭全部（保留信令连接） |
| `connectSignaling()`                   | `Function`                    | 手动建立（或重建）信令连接，`autoConnect: false` 时使用 |
| `destroy()`                            | `Function`                    | 销毁全部连接并关闭信令通道             |
| `onReady(callback)`                    | `Function`                    | 信令注册完成                           |
| `onChannel(callback)`                  | `Function`                    | 数据通道就绪                           |
| `onTrack(callback)`                    | `Function`                    | 收到远端媒体流                         |
| `onStateChange(callback)`              | `Function`                    | 对端连接状态变化                       |
| `onError(callback)`                    | `Function`                    | 连接过程中的错误                       |

## 行为说明

- **信令心跳**：连接建立后按 `heartbeatInterval` 发送 `ping`，服务端立即回 `pong`；若 `heartbeatTimeout` 内没有收到任意信令，即判定链路已断（此时 `readyState` 可能仍是 `OPEN`）并主动重建连接。任意下行信令都会重置判定。
- **休眠恢复**：监听 `visibilitychange`、`online`、`pageshow` 并结合定时器跨越度（定时器被系统挂起时不会执行）识别浏览器休眠：页面隐藏超过 60 秒后重新可见、页面在前台被挂起、网络恢复或 bfcache 恢复时会重建信令连接；短暂切换标签页只做一次存活探测。重连时会带上当前标识（`?key=`）以尽量保持身份不变，避免对端寻址失效。
- **ICE 重启**：系统休眠或网络切换后 `RTCPeerConnection` 常停留在 `disconnected` 且不会自行恢复；等待 5 秒仍未回到 `connected` 会自动 `restartIce()` 并重新协商，`failed` 则通过 `onError` 上报。
- **信令断线重连**：除唤醒场景外，`close` 事件会触发指数退避重连（1s 起，上限 30s，带随机抖动）。
- **媒体流等待**：`connectStream` 在 `streamTimeout`（默认 15s）内没收到对端媒体轨会 reject，`close` / `destroy` 也会 reject 未决的等待项，不会出现永远挂起的 Promise。
- **接听语义**：`connectStream` 幂等——对端远端流已到达（被叫方接听）时补挂本地流并立即返回该远端流；本地轨按轨道去重，重复调用不会产生重复轨道，主叫与被叫可共用同一段代码。
- **原地换轨**：`replaceStream` 按 video/audio 找到对应 sender 调 `replaceTrack`，不触发重新协商；只有新流带了对端没有的 kind 才 `addTrack` 并重新协商。`replaceStreamAll` 失败项进 `failed` 并触发 `onError`，不会让整批 reject。
- **码率上限**：`maxBitrate` 选项与 `setMaxBitrate(bitrate, keys?)` 会把 `maxBitrate` 写进每条 sender 的 `encodings`；`encodings` 为空（未 establish）时先记住，等 `connected` 或协商 stable 再补发，`setParameters` 抛错只走 `onError` 不影响连接。
- **运行统计**：`stats(key?)` 内部走 `RTCPeerConnection.getStats()`，按字节差算码率（首次 `undefined`）、取生效 candidate-pair 的 `currentRoundTripTime`、累加 `inbound-rtp` 的丢包与抖动；连接关闭后该路统计被清空，返回 `{}`。
- **协商冲突**：`polite: 'auto'` 时按两端标识字典序决定礼让方，本端标识尚未下发时按「不礼让」处理；礼让方收到冲突 offer 会回滚并接受，非礼让方丢弃冲突 offer 及其后续候选。
- **默认 ICE**：未传 `iceServers` 时使用 `stun:stun.l.google.com:19302`，纯内网/离线环境可显式传 `iceServers: []`。

## 类型定义

```ts
type UseWebRTCOptions = RTCConfiguration & {
  protocols?: string[]
  transport?: RtcSignaling
  autoConnect?: boolean
  polite?: boolean | 'auto'
  heartbeatInterval?: number
  heartbeatTimeout?: number
  streamTimeout?: number
  /** 每条已连通的连接推送码率上限（bps），连接 establish 后自动下发 */
  maxBitrate?: number
}

type Status = 'pending' | 'ready' | 'connected' | 'closed'

type RtcPeerStatus = 'new' | 'connecting' | 'connected' | 'disconnected' | 'failed' | 'closed'

type RtcPeerState = {
  key: string
  status: RtcPeerStatus
  polite: boolean
}

type RtcStats = {
  /** 上行瞬时码率（bps），首次采样或没有 outbound-rtp 时为 undefined */
  outboundBitrate?: number
  /** 下行瞬时码率（bps） */
  inboundBitrate?: number
  /** 累计发送字节 */
  bytesSent?: number
  /** 累计接收字节 */
  bytesReceived?: number
  /** 累计丢包数 */
  packetsLost?: number
  /** 抖动（秒） */
  jitter?: number
  /** 往返时延（秒），取自生效的 candidate-pair */
  rtt?: number
  /** 远端视频帧率 */
  framesPerSecond?: number
  /** 远端视频宽高 */
  frameWidth?: number
  frameHeight?: number
}

type RtcSignaling = {
  send: (message: RtcSignalMessage) => void
  onMessage: (handler: (message: RtcSignalMessage) => void) => () => void
  /** 手动建立连接，`manual` 模式下生效 */
  connect?: () => void
  close: () => void
}

export declare function useWebRTC(
  url: MaybeRefOrGetter<string | URL>,
  options?: UseWebRTCOptions,
): UseWebRTCReturns
```
