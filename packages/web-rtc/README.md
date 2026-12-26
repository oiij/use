# @oiij/web-rtc

[![NPM version](https://img.shields.io/npm/v/@oiij/web-rtc)](https://www.npmjs.com/package/@oiij/web-rtc)
[![MIT-license](https://img.shields.io/npm/l/@oiij/web-rtc)](https://github.com/oiij/use/blob/main/packages/web-rtc/LICENSE)

## 简介

WebRTC 实时通信的 Vue 3 组合式函数封装，同时内置基于 h3 / crossws 的信令服务器，可在视频通话、语音通话与实时数据共享场景中快速搭建点对点连接。

## 特点

### 📡 多对端通信

- 🔗 为每个对端维护独立的 `RTCPeerConnection`
- 📦 支持数据通道、媒体流与 ICE 候选缓存
- 🤝 支持完美协商（perfect negotiation），按 key 字典序自动决定冲突角色

### 🖥️ 内置信令服务

- 🚀 通过 `@oiij/web-rtc/server` 引入 h3 应用与 WebSocket 钩子
- ⌨️ 提供 `web-rtc-server` 命令行，开箱即用
- 🔍 内置 `/health`、`/peers` 查询接口，支持自定义标识生成与负载限制

### 🔒 类型安全

- 📝 完整的 TypeScript 类型定义
- 💡 信令消息、对端状态均有类型推断和代码提示
- ⚡ 支持 Vue 3 的 Composition API 类型系统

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

## 信令服务

客户端与服务端同属 `@oiij/web-rtc`，服务端通过子路径引入：

```ts
import { createRtcServer, createWsHooks } from '@oiij/web-rtc/server'
import { toNodeHandler } from 'h3/node'
import { listen } from 'listhen'

const { app, hub } = createRtcServer({ path: '/ws' })

await listen(toNodeHandler(app), {
  port: 4100,
  ws: { hooks: createWsHooks(hub) },
})
```

也可以直接使用内置 CLI：

```bash
npx web-rtc-server
# 默认监听 http://localhost:4100，WebSocket 路径 /ws
```

支持环境变量 `RTC_PORT`、`RTC_HOST`、`RTC_PATH`、`RTC_CORS`，并提供 `GET /health`、`GET /peers` 两个查询接口。`GET /peers` 返回在线标识数组，可直接用来做拨号列表：

```ts
// ws://localhost:4100/ws -> http://localhost:4100/peers
const keys: string[] = await (await fetch('http://localhost:4100/peers')).json()
const others = keys.filter(key => key !== id.value)
```

查询接口默认带 `Access-Control-Allow-Origin: *`（含 `OPTIONS` 预检），因此文档站、示例页与信令服务不同源也能直接 `fetch`；需要收紧到指定来源时传 `cors: 'https://your-site.com'` 或设置环境变量 `RTC_CORS`。

```ts
// 由服务端自动分配标识
const { id, peers } = useWebRTC('ws://localhost:4100/ws')

// 也可以指定固定标识，便于互相输入对方 ID 建立连接
const { id } = useWebRTC('ws://localhost:4100/ws?key=alice')
```

## 完整示例：一对一音视频通话

一个信令服务 + 两个浏览器窗口，点一次「呼叫」即可双向出画面。

```bash
# 1. 启动信令服务（http://localhost:4100，WebSocket 路径 /ws；直接跑 server/cli.ts 源码，无需先构建）
pnpm --filter @oiij/web-rtc dev:server
# 或 npx web-rtc-server

# 2. 两个窗口（或两台同网段设备）打开你的页面，各自拿到本端 ID
# 3. 任一侧点「呼叫 <对方 ID>」
```

```vue
<script setup lang="ts">
import { useWebRTC } from '@oiij/web-rtc'
import { onUnmounted, ref } from 'vue'

const localVideo = ref<HTMLVideoElement>()
const remoteVideo = ref<HTMLVideoElement>()
const remoteKey = ref<string>()
const autoAnswer = ref(true)
const onlinePeers = ref<string[]>([])

const { id, status, peers, connect, connectStream, close, destroy, onReady, onTrack, onChannel } =
  useWebRTC('ws://localhost:4100/ws')

let localStream: MediaStream | undefined

/** 拨号列表：信令服务的 GET /peers 排除自己 */
async function refreshPeers() {
  const keys: string[] = await (await fetch('http://localhost:4100/peers')).json()
  onlinePeers.value = keys.filter(key => key !== id.value)
}
onReady(refreshPeers)

/** 本地采集：无摄像头时退回纯语音 */
async function ensureLocalStream() {
  localStream ??= await navigator.mediaDevices
    .getUserMedia({ video: true, audio: true })
    .catch(() => navigator.mediaDevices.getUserMedia({ audio: true }))
  localVideo.value!.srcObject = localStream
  return localStream
}

/** 主叫：建数据通道 + 挂本地流并等待对端媒体轨 */
async function call(key: string) {
  remoteKey.value = key
  const local = await ensureLocalStream()
  connect(key, { label: 'chat' })
  remoteVideo.value!.srcObject = await connectStream(key, local)
}

/** 被叫：远端轨已到，补挂自己的流并立即拿到远端流 */
async function answer(key: string) {
  remoteKey.value = key
  const local = await ensureLocalStream()
  remoteVideo.value!.srcObject = await connectStream(key, local)
  connect(key, { label: 'chat' })
}

function hangUp() {
  if (remoteKey.value) {
    close(remoteKey.value)
  }
  localStream?.getTracks().forEach(track => track.stop())
  localStream = undefined
  remoteKey.value = undefined
}

// 被叫方自动接听：收到远端媒体轨即回传自己的流
onTrack(({ key, stream }) => {
  remoteVideo.value!.srcObject = stream
  if (autoAnswer.value && !remoteKey.value) {
    void answer(key)
  }
})

onChannel(({ channel }) => {
  channel.onmessage = event => console.log('数据通道消息', event.data)
})

onUnmounted(() => {
  hangUp()
  destroy()
})
</script>

<template>
  <p>状态：{{ status }}，本端 ID：{{ id ?? '待分配' }}</p>
  <p>在线对端：{{ onlinePeers.join('，') || '暂无' }}</p>
  <p>
    <button v-for="key in onlinePeers" :key="key" @click="call(key)">
      呼叫 {{ key }}
    </button>
  </p>
  <button @click="hangUp">
    挂断
  </button>
  <video ref="localVideo" autoplay muted playsinline />
  <video ref="remoteVideo" autoplay playsinline />
</template>
```

呼叫与接听的分工：

| 阶段 | 主叫 | 被叫 |
| --- | --- | --- |
| 建连 | `connect(key)` 建数据通道，`connectStream(key, local)` 等待对端首个媒体轨 | 收到 `offer` 自动建会话，`onTrack` 拿到远端流 |
| 回传媒体 | 收到 `answer` 后返回远端流 | `connectStream(key, local)` 挂上自己的轨并立即返回已到的远端流 |
| 挂断 | `close(key)` 关闭并发出 `bye` | 收到 `bye` 自动关闭，可在 `onStateChange` 复位界面 |

`connectStream` 是幂等的：对端远端流已到达时不会重复等待，本地轨按轨道去重挂载，因此主叫与被叫可复用同一段逻辑。

> 摄像头只在 `https` 或 `localhost` 下可用；https 页面会被浏览器拦截 `ws://`，此时信令地址需为 `wss://`。跨公网且双方都在对称 NAT 后时需要自备 TURN，通过 `iceServers` 传入。

## 示例

### 数据通道

```vue
<script setup>
import { useWebRTC } from '@oiij/web-rtc'

const { id, status, peers, connect, onChannel } = useWebRTC('ws://localhost:4100/ws')

onChannel(({ key, channel }) => {
  channel.onmessage = (event) => {
    console.log(`收到 ${key} 的消息:`, event.data)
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
  <button @click="connectTo('peer-1')">
    连接
  </button>
</template>
```

### 媒体流（视频通话）

```vue
<script setup>
import { useWebRTC } from '@oiij/web-rtc'
import { useTemplateRef } from 'vue'

const localVideo = useTemplateRef('localVideo')
const remoteVideo = useTemplateRef('remoteVideo')

const { connectStream, onTrack } = useWebRTC('ws://localhost:4100/ws', {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
})

onTrack(({ stream }) => {
  remoteVideo.value.srcObject = stream
})

async function startCall(targetId) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
  localVideo.value.srcObject = stream
  await connectStream(targetId, stream)
}
</script>

<template>
  <video ref="localVideo" autoplay muted />
  <video ref="remoteVideo" autoplay />
  <button @click="startCall('peer-1')">
    开始通话
  </button>
</template>
```

### 消息收发

```ts
import { useWebRTC } from '@oiij/web-rtc'

const { send, broadcast, close } = useWebRTC('ws://localhost:4100/ws')

send('peer-1', 'hello')
broadcast('hello everyone')
close('peer-1')
```

### 自定义信令通道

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

## 一对多（mesh）

每个对端一条独立的 `RTCPeerConnection`，所以一对多是「一次采集、多条连接」的 mesh 拓扑：

```ts
const { id, remoteStreams, connectStreamAll, connectAll, closeAll, onTrack } = useWebRTC(
  'ws://localhost:4100/ws',
)

// 一次采集
const local = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })

// 同时接通多路：单路超时不抛错，只进 failed
const { streams, failed } = await connectStreamAll(['peer-1', 'peer-2'], local)
const channels = connectAll([...streams.keys()], { label: 'chat' })

// 渲染：remoteStreams 是按对端标识索引的远端流 Map，对端关闭后自动移除
onTrack(({ key }) => console.log(key, remoteStreams.value.get(key)))

// 挂断整场
closeAll()
```

注意这是 mesh：N 路对端就是 N 条上行，同一路摄像头会被编码 N 次，规模建议 `N ≤ 4`；再大需要 SFU（服务端混流）或 simulcast 分层，`RtcHub` 目前是纯信令转发，不做媒体处理。

## 原地换轨与码率

换摄像头/屏幕、切画质时想做到「对端不闪断」，用 `replaceStream` / `replaceStreamAll`：按 kind 复用 sender 调 `replaceTrack`，不重新协商；只有新流带了对端没有的 kind 才 `addTrack`。

```ts
const rtc = useWebRTC('ws://localhost:4100/ws', { maxBitrate: 1_500_000 })

const screen = await navigator.mediaDevices.getDisplayMedia({ video: true })
const { failed } = await rtc.replaceStreamAll(['peer-1', 'peer-2'], screen)
failed.forEach(key => rtc.close(key)) // 换轨失败的对端退回断开重连

rtc.setMaxBitrate(600_000, ['peer-1']) // 动态调码率，省略 keys 时对全部连接生效
```

## 运行统计

`stats(key)` 读单条连接，`stats()` 聚合全部连接：码率来自两次采样的字节差（首次为 `undefined`），RTT 取生效的 candidate-pair，丢包与抖动取 inbound-rtp，帧率上行优先取 `outbound-rtp.framesPerSecond`（缺失时用 `framesEncoded` 差值）、纯收流一侧用 `inbound-rtp.framesDecoded` 差值折算。

```ts
const one = await rtc.stats('peer-1')
console.log(one.outboundBitrate, one.inboundBitrate, one.rtt, one.packetsLost, one.framesPerSecond)

const total = await rtc.stats() // 多路时 bytesSent/packetsLost 累加，rtt/jitter 取最大值
console.log(total?.outboundBitrate, total?.frameWidth, total?.frameHeight)

// 连续加轨被吞掉协商时，可手动补一次协商
rtc.requestRenegotiation('peer-1')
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

| 选项                | 类型                | 默认值   | 说明                                                   |
| ------------------- | ------------------- | -------- | ------------------------------------------------------ |
| `protocols`         | `string[]`          | `[]`     | WebSocket 子协议列表                                   |
| `transport`         | `RtcSignaling`      | -        | 自定义信令通道，用于复用已有连接或测试                 |
| `autoConnect`       | `boolean`           | `true`   | 是否自动建立信令连接                                   |
| `polite`            | `boolean \| 'auto'` | `'auto'` | 协商冲突角色，`auto` 按 key 字典序自动决定             |
| `heartbeatInterval` | `number`            | `25000`  | 信令心跳间隔（毫秒），传 `0` 关闭，仅内置 WebSocket 信令生效 |
| `heartbeatTimeout`  | `number`            | `8000`   | 信令存活超时（毫秒），期间收到任意信令即视为存活             |
| `streamTimeout`     | `number`            | `15000`  | 等待对端首个媒体轨的超时（毫秒），传 `0` 不超时             |
| `RTCConfiguration`  | `RTCConfiguration`  | -        | 透传给 `RTCPeerConnection` 的原生配置（如 iceServers），未传 `iceServers` 时默认使用公共 STUN |
| `maxBitrate`        | `number`            | -        | 推流码率上限（bps），建连时记住该值，连接 establish 后写入每个 sender |

#### 返回值

| 属性                            | 类型                          | 说明                                 |
| ------------------------------- | ----------------------------- | ------------------------------------ |
| `id`                            | `Ref<string \| undefined>`    | 本端标识                             |
| `status`                        | `ComputedRef<RtcStatus>`      | 整体状态                             |
| `peers`                         | `ComputedRef<RtcPeerState[]>` | 全部对端状态                         |
| `connected`                     | `ComputedRef<string[]>`       | 已连通的对端标识列表                 |
| `remoteStreams`                 | `ComputedRef<Map<string, MediaStream>>` | 各对端远端流，对端关闭后自动移除 |
| `connect(key, options?)`        | `Function`                    | 建立数据通道                         |
| `connectStream(key, stream, options?)` | `Function`             | 建立媒体流连接，`options.timeout` 覆盖 `streamTimeout`，超时/关闭时 reject；远端流已到达时补挂本地流并立即返回该流 |
| `connectStreamAll(keys, stream, options?)` | `Function`          | 一对多接通：同一条本地流挂到多条连接，返回 `{ streams, failed }`，单路失败不影响其它路且不会 reject |
| `connectAll(keys, options?)`    | `Function`                    | 一对多建数据通道，返回以对端标识为键的 `Map<string, RTCDataChannel>` |
| `replaceStream(key, stream)`    | `Function`                    | 原地换轨：复用同 kind 的 sender 调 `replaceTrack`，不重新协商；连接不存在时抛错 |
| `replaceStreamAll(keys, stream)` | `Function`                   | 一对多原地换轨，返回 `{ failed }`，失败项进 `onError` 但不 reject |
| `setMaxBitrate(bitrate, keys?)` | `Function`                    | 给指定或全部连接下发码率上限，未 establish 时等协商完成补发 |
| `stats(key?)`                   | `Function`                    | 运行统计：传 `key` 读单路，省略时聚合全部连接（码率按字节差算，首次 `undefined`） |
| `requestRenegotiation(key)`     | `Function`                    | 对指定连接补一次 offer，兜底连续加轨被吞掉的协商 |
| `send(key, data)`               | `Function`                    | 向指定对端发送数据                   |
| `broadcast(data)`               | `Function`                    | 向所有对端广播数据                   |
| `close(key)`                    | `Function`                    | 先发 `bye` 再关闭指定对端             |
| `closeAll(keys?)`               | `Function`                    | 批量关闭对端，省略参数时关闭全部（保留信令连接） |
| `connectSignaling()`            | `Function`                    | 手动建立（或重建）信令连接，`autoConnect: false` 时使用 |
| `destroy()`                     | `Function`                    | 销毁全部连接并关闭信令通道           |
| `onReady(callback)`             | `Function`                    | 信令注册完成                         |
| `onChannel(callback)`           | `Function`                    | 数据通道就绪                         |
| `onTrack(callback)`             | `Function`                    | 收到远端媒体流                       |
| `onStateChange(callback)`       | `Function`                    | 对端连接状态变化                     |
| `onError(callback)`             | `Function`                    | 连接过程中的错误                     |

### `createRtcServer(options?)`

创建信令服务 h3 应用，返回 `{ app, hub }`。

| 选项                    | 类型                                      | 默认值    | 说明                                       |
| ----------------------- | ----------------------------------------- | --------- | ------------------------------------------ |
| `path`                  | `string`                                  | `'/ws'`   | WebSocket 挂载路径                         |
| `cors`                  | `string`                                  | `'*'`     | 查询接口允许的跨域来源（同源限制时改）      |
| `keyGenerator`          | `() => string`                            | 8 位短 id | 自定义标识生成函数                         |
| `maxPayloadSize`        | `number`                                  | `65536`   | 单条信令消息最大字节数（按 UTF-8 字节计）  |
| `maxMessagesPerSecond`  | `number`                                  | `50`      | 单连接每秒最多信令条数，传 `0` 关闭限流    |
| `onConnect`             | `(request) => boolean \| void \| Promise<...>` | -    | 握手鉴权钩子，返回 `false` 时以 401 拒绝   |

### `createWsHooks(hub)`

为已有 h3/listhen 服务构建信令 WebSocket 生命周期钩子，握手时会先调用 `hub.authenticate(request)`。

### `RtcHub`

信令中心，维护在线客户端并根据目标转发信令。

| 成员                    | 类型                          | 说明                                         |
| ----------------------- | ----------------------------- | -------------------------------------------- |
| `size`                  | `number`                      | 当前在线连接数                               |
| `keys()`                | `() => string[]`              | 列出全部在线标识                             |
| `authenticate(request)` | `(request) => Promise<boolean>` | 握手鉴权，未配置 `onConnect` 时放行        |
| `register(peer, key?)`  | `(peer, key?) => string`      | 注册连接并下发分配到的标识，重复注册会释放旧标识 |
| `unregister(peer)`      | `(peer) => void`              | 注销连接并广播 `bye`                         |
| `dispatch(peer, raw)`   | `(peer, raw) => void`         | 校验（类型/字节数/限流）并转发一条原始信令消息 |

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
  /** 推流码率上限（bps），连接 establish 后自动下发到每个 sender */
  maxBitrate?: number
}

type RtcStatus = 'pending' | 'ready' | 'connected' | 'closed'

type RtcPeerStatus = 'new' | 'connecting' | 'connected' | 'disconnected' | 'failed' | 'closed'

type RtcPeerState = {
  key: string
  status: RtcPeerStatus
  polite: boolean
}

type RtcStats = {
  outboundBitrate?: number
  inboundBitrate?: number
  bytesSent?: number
  bytesReceived?: number
  packetsLost?: number
  jitter?: number
  rtt?: number
  framesPerSecond?: number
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

type RtcServerOptions = {
  path?: string
  keyGenerator?: () => string
  maxPayloadSize?: number
  maxMessagesPerSecond?: number
  onConnect?: (request: Request) => boolean | void | Promise<boolean | void>
}

export declare function useWebRTC(
  url: MaybeRefOrGetter<string | URL>,
  options?: UseWebRTCOptions,
): UseWebRTCReturns
```

## 在线文档

[在线文档](https://oiij-use.vercel.app/web-rtc/use-web-rtc)
