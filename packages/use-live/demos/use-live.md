# UseLive

## 功能描述

**UseLive** 是一对多直播的组合式函数：一端开播（主播），多端观看（观众）。主播把同一份屏幕或摄像头画面直接推给每个观众，观众不采集任何设备，因此打开页面点「进入」就能出画面，像是在看直播。

它建立在 [`@oiij/web-rtc`](../web-rtc/use-web-rtc.md) 之上，只补了直播语义：

- 主播 / 观众两个角色：`useLiveBroadcast`、`useLiveWatcher`
- 房间目录（谁在播、播什么、多少人看、开播时间）走 HTTP，观众不用手输主播 ID
- 观众用数据通道发 `{ t: 'join' }` 申请画面，主播收到后单向推流，信令协议零改动
- 主播心跳与僵尸房间回收、满员拒绝、踢人、切源、主播掉线后观众自动重连

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/use-live @oiij/web-rtc

# 使用 npm
npm install @oiij/use-live @oiij/web-rtc

# 使用 yarn
yarn add @oiij/use-live @oiij/web-rtc
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0
- `@oiij/web-rtc`: workspace（信令与 P2P 连接全部复用它）

## 本地直播服务

服务端与客户端同属 `@oiij/use-live`，通过子路径 `@oiij/use-live/server` 引入：

```ts
import { createLiveServer, LiveHub } from '@oiij/use-live/server'
```

也可以直接运行内置 CLI（信令 + 房间目录在同一个端口上）：

```bash
# 直接运行 server/cli.ts 源码，无需先构建
pnpm --filter @oiij/use-live dev:server
# 或使用全局命令
npx live-server
# 默认 http://localhost:4200，WebSocket 路径 /ws，目录接口 /live
```

支持环境变量 `LIVE_PORT`、`LIVE_HOST`、`LIVE_PATH`、`LIVE_CORS`。目录接口共 5 条，全部带跨域头并响应 `OPTIONS` 预检：

| 方法与路径 | 作用 | 成功 | 失败 |
| --- | --- | --- | --- |
| `GET /live` | 在播房间列表，按开播时间倒序 | `200` + 数组 | — |
| `GET /live/:room` | 读单个房间 | `200` + 房间信息 | `404` 未开播 |
| `POST /live/:room/start` | 主播登记开播 | `201` + 房间信息 | `409` 已被其他主播占用、`400` 房间号非法或缺字段 |
| `POST /live/:room/heartbeat` | 续期并同步观看人数 | `204` | `410` 房间不存在或已超时、`403` 非主播 |
| `POST /live/:room/stop` | 主播下播注销 | `204` | `404` 未开播、`403` 非主播 |

```ts
import { createLiveServer } from '@oiij/use-live/server'
import { toNodeHandler } from 'h3/node'
import { listen } from 'listhen'

const { app, live, rtc } = createLiveServer({
  path: '/ws', // 信令路径，默认 /ws
  cors: '*', // 目录接口的 Access-Control-Allow-Origin，默认 *
  idleTimeout: 45_000, // 心跳超时后自动清理房间，默认 45 秒
})

const listener = await listen(toNodeHandler(app), {
  port: 4200,
  ws: { hooks: createWsHooks(rtc) }, // createWsHooks 来自 @oiij/web-rtc/server
})
```

> 示例页（5173）与直播服务（4200）不同源，目录接口默认返回 `Access-Control-Allow-Origin: *`；要限定来源时传 `cors: 'https://your-site.com'` 或设置 `LIVE_CORS`。

## 完整示例：一端开播，多端观看

### 三步跑通

```bash
# 1. 启动直播服务（信令 + 房间目录，默认 http://localhost:4200；直接跑源码，无需先构建）
pnpm --filter @oiij/use-live dev:server

# 2. 启动文档站，浏览器打开 http://localhost:5173/use-live/use-live
pnpm docs:dev

# 3. 开两个窗口（或另一台同网段设备）打开同一页面：
#    窗口 A 选「主播」标签，选屏幕共享或摄像头，点「开始直播」
#    窗口 B 切到「观众」标签，点「刷新在播房间」，点房间后面的「进入」即出画面
```

> 屏幕共享与摄像头都要求安全上下文，请用 `http://localhost:5173` 打开；页面是 https 时 `ws://` 会被拦截，信令地址需换成 `wss://`（外层加 TLS 反代即可）。

<demo vue="./use-live.vue" title="UseLive" />

### 完整组件代码（精简版）

下面是同一条主链路的最小可运行版本，省略了 demo 里的画质下拉、日志面板与目录列表渲染：

```vue
<script setup lang="ts">
import { useLiveBroadcast, useLiveWatcher } from '@oiij/use-live'
import { computed, onUnmounted, ref, watch } from 'vue'

const signalingUrl = ref('ws://localhost:4200/ws')
const roomId = ref('demo-room')

// 目录地址由信令地址推导：ws://host:4200/ws -> http://host:4200/live
const catalogUrl = computed(() => {
  const url = new URL(signalingUrl.value)
  url.protocol = url.protocol === 'wss:' ? 'https:' : 'http:'
  return `${url.origin}/live`
})

const broadcast = useLiveBroadcast({
  url: signalingUrl,
  catalogUrl,
  room: roomId,
  title: '设计评审直播',
  quality: 'medium', // 低/中/高三档，决定分辨率与帧率
  maxViewers: 6, // 0 表示不限
})

const watcher = useLiveWatcher({ url: signalingUrl, catalogUrl })

const localVideo = ref<HTMLVideoElement>()
const remoteVideo = ref<HTMLVideoElement>()

watch([() => broadcast.stream.value, localVideo], ([stream, el]) => {
  if (el && el.srcObject !== (stream ?? null)) {
    el.srcObject = stream ?? null
  }
})
watch([() => watcher.stream.value, remoteVideo], ([stream, el]) => {
  if (el && el.srcObject !== (stream ?? null)) {
    el.srcObject = stream ?? null
  }
})

broadcast.onViewerJoin(({ key }) => console.log(`${key} 进直播间`))
broadcast.onViewerLeave(({ key }) => console.log(`${key} 离开`))
watcher.onEnded(({ reason }) => console.log(`直播结束：${reason}`))

onUnmounted(() => {
  void broadcast.stop()
  watcher.leave()
})
</script>

<template>
  <section>
    <h3>主播</h3>
    <button :disabled="broadcast.state.value === 'live'" @click="broadcast.start('screen')">
      开始直播
    </button>
    <button :disabled="broadcast.state.value !== 'live'" @click="broadcast.stop()">
      停止直播
    </button>
    <span>状态：{{ broadcast.state.value }}，观众 {{ broadcast.viewers.value.length }} 人</span>
    <video ref="localVideo" autoplay muted playsinline />
  </section>

  <section>
    <h3>观众</h3>
    <button @click="watcher.refresh()">
      刷新在播房间
    </button>
    <button @click="watcher.watch(roomId)">
      进入 {{ roomId }}
    </button>
    <button @click="watcher.leave()">
      离开
    </button>
    <span>状态：{{ watcher.state.value }}</span>
    <ul>
      <li v-for="info in watcher.rooms.value" :key="info.room">
        {{ info.room }} · {{ info.source }} · {{ info.viewers }} 人观看
      </li>
    </ul>
    <video ref="remoteVideo" autoplay playsinline />
  </section>
</template>
```

### 开播与加入分别发生什么

主播 `start('screen')`：

1. 等信令注册完成，拿到本端 ID（超时 8 秒，提示先起 `live-server`）
2. `getDisplayMedia` 采集；环境不支持屏幕共享（移动端、非安全上下文）时自动降级为摄像头，并以实际来源登记
3. `POST /live/:room/start` 登记房间，返回 409 说明房间号被别的会话占了
4. 起心跳（默认 15 秒）上报观看人数；`track.onended`（用户点浏览器「停止共享」）触发自动下播

观众 `watch('room')`：

1. `GET /live/:room` 拿到主播 ID 与来源
2. 与主播建数据通道（label `live`），通道 open 后发 `{ t: 'join' }`
3. 等主播推来的第一条媒体流（默认 15 秒超时）
4. 主播切源或短暂断开时，观众收到连接关闭后会自动重连，最多 3 次，每次间隔 500ms × 次数

### 常见问题

- **点「进入」没有画面**：先确认服务端已起（`GET /live` 能返回数组）；再看主播标签页是否真的在 `live` 状态。
- **两台设备连不上**：默认只配 STUN，跨 NAT 或严格防火墙下需要自建 TURN，把 `iceServers` 传给 `@oiij/web-rtc`。
- **人多就卡**：P0 是 mesh 单向推流，主播上行 = 观众人数 × 码率，建议 ≤ 6 人；再往上要换 SFU 或做 simulcast。
- **移动端拿不到屏幕**：移动浏览器不支持 `getDisplayMedia`，会被自动降级成摄像头。

## 使用示例

### 主播侧：踢人、切源与错误处理

```ts
const live = useLiveBroadcast({ room: 'ab12cd', maxViewers: 6 })

live.onError(({ error, key }) => console.warn(`${key ?? 'live'} 出错`, error))

await live.start('screen')

// 观众列表来自信令侧的真实连接，不是服务端上报
console.log(live.viewers.value.map(viewer => viewer.key))

// 踢掉某个观众：先发 end kicked 再断开连接
live.kick('p2')

// 切换画面来源：P0 用「逐路重推」，观众端约 0.5~0.6 秒闪断后自动恢复
await live.switchSource('camera')

await live.stop()
```

### 观众侧：目录 + 自动重连 + 结束提示

```ts
const live = useLiveWatcher()

live.onEnded(({ reason, room }) => {
  // host-stop: 主播下播；kicked: 被踢；full: 房间满员；timeout: 握手超时
  console.log(`${room} 已结束：${reason}`)
})

const rooms = await live.refresh()
console.log(rooms)

const stream = await live.watch(rooms[0].room)
video.value!.srcObject = stream

// 离开时释放连接；组件卸载会自动调用
live.leave()
```

### 服务端：直接用 LiveHub 做房间表

```ts
import { LiveHub } from '@oiij/use-live/server'

const hub = new LiveHub({ idleTimeout: 30_000 })

hub.start('ab12cd', { host: 'k3n8x1', source: 'screen', title: '评审' })
hub.heartbeat('ab12cd', 'k3n8x1', 3) // 续期并同步人数
hub.list() // 按开播时间倒序
hub.stop('ab12cd', 'k3n8x1')
hub.prune() // 手动清理心跳超时的房间（size/list/get 内部也会调）
```

## API

### `useLiveBroadcast(options?)`

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `url` | `MaybeRefOrGetter<string>` | `'ws://localhost:4200/ws'` | 信令地址 |
| `catalogUrl` | `MaybeRefOrGetter<string>` | 由 `url` 推导的 `http://…/live` | 目录接口地址 |
| `room` | `MaybeRefOrGetter<string>` | 随机 6 位 | 房间号 |
| `title` | `MaybeRefOrGetter<string>` | `undefined` | 房间标题 |
| `maxViewers` | `MaybeRefOrGetter<number>` | `6` | 观众上限，`0` 不限 |
| `quality` | `MaybeRefOrGetter<LiveQuality>` | `'medium'` | 画质预设 |
| `heartbeatInterval` | `number` | `15000` | 心跳间隔，`0` 关闭 |
| `transport` | `RtcSignaling` | `undefined` | 自定义信令通道，主要供测试注入 |

返回值：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `room` | `Ref<string>` | 房间号，开播前可改 |
| `title` | `Ref<string \| undefined>` | 房间标题 |
| `host` | `ComputedRef<string \| undefined>` | 本端在信令里的 ID |
| `state` | `ComputedRef<LiveBroadcastState>` | `idle` / `preparing` / `live` / `stopping` / `error` |
| `source` | `ComputedRef<LiveSource \| undefined>` | 当前生效来源（降级后是实际来源） |
| `stream` | `ShallowRef<MediaStream \| undefined>` | 正在推送的本地画面，可做本地预览 |
| `viewers` | `ComputedRef<LiveViewer[]>` | 当前观众列表 |
| `error` | `ComputedRef<string \| undefined>` | 最近一次错误 |
| `start` | `(source?: LiveSource) => Promise<void>` | 开播，默认 `camera` |
| `stop` | `(reason?: LiveEndReason) => Promise<void>` | 下播，默认 `host-stop` |
| `switchSource` | `(source: LiveSource) => Promise<void>` | 切源（P0 有短暂闪断） |
| `kick` | `(key: string) => void` | 踢掉观众 |
| `onViewerJoin` / `onViewerLeave` / `onError` | `EventHookOn<…>` | 事件钩子 |

### `useLiveWatcher(options?)`

参数取 `url`、`catalogUrl`、`joinTimeout`（默认 15000）、`transport`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `rooms` | `ComputedRef<LiveRoomInfo[]>` | 房间目录 |
| `state` | `ComputedRef<LiveWatcherState>` | `idle` / `joining` / `watching` / `ended` / `error` |
| `stream` | `ShallowRef<MediaStream \| undefined>` | 主播的画面 |
| `room` / `host` / `source` / `title` | `ComputedRef<…>` | 当前房间信息 |
| `error` | `ComputedRef<string \| undefined>` | 最近一次错误 |
| `refresh` | `() => Promise<LiveRoomInfo[]>` | 刷新目录 |
| `watch` | `(room: string) => Promise<MediaStream>` | 进入房间并等第一帧 |
| `leave` | `() => void` | 离开房间 |
| `onEnded` | `EventHookOn<{ room?: string, reason: LiveEndReason }>` | 直播结束 |
| `onError` | `EventHookOn<{ error: unknown }>` | 错误 |

### `createLiveServer(options?)`

返回 `{ app, live, rtc }`：`app` 是 h3 应用（目录路由 + 信令 HTTP 侧），`live` 是 `LiveHub`，`rtc` 是 `@oiij/web-rtc` 的信令中心，交给 `createWsHooks` 挂 WebSocket。

## 行为说明

- **拓扑**：mesh 单向推流。每个观众一条 `RTCPeerConnection`，主播上行 = 观众数 × 码率，P0 建议 ≤ 6 人。
- **握手协议**（数据通道）：`{ t: 'join' }` / `{ t: 'ready', room, source }` / `{ t: 'end', reason }` / `{ t: 'ping' }` / `{ t: 'pong' }`，单条上限 512 字节，非法消息直接丢弃。
- **观众不采集**：观众侧完全不碰摄像头与麦克风，只发 `join` 等主播推流。
- **满员与踢人**：满员时主播回 `end full` 并立刻断开；踢人回 `end kicked`。观众收到 `end` 进 `ended`，不会自动重连。
- **握手只走观众那条通道**：主播推流时 `rtc.connect` 会再建一条数据通道，`onChannel` 会把它也报上来。`ready` / `end` / `pong` 必须发在「收到 `join` 的那条通道」上，否则观众收不到 `end`，会当成掉线静默重连。
- **断开信号**：`@oiij/web-rtc` 的 `close(key)` 在关闭前会发一条 `bye` 信令，对端立刻收到 `closed` 状态，不用等 ICE 超时；观众端因此在 0.5~0.6 秒内完成重连。
- **主播掉线**：观众收到对端关闭后先查目录，房间还在就重连，最多 3 次；房间没了就结束。断开信号可能比 `end` 先到，等待重连期间若收到 `end` 会作废这次重连（不会再连回已踢掉的房间）。
- **僵尸房间**：主播进程被强杀时靠心跳超时兜底（默认 45 秒），也可调 `hub.prune()`。
- **推流方式**：主播用 `rtc.connect(viewerKey, { label: 'live', stream })`，只挂轨并发协商，不等观众回传媒体（直播是单向的）。对端若用会等回传的 `connectStream`，必然 15 秒超时并把观众踢出。
- **切源**：P0 用「逐路 `close` + 观众自动重连」，重连时主播按新画面重新推流，约 0.5~0.6 秒闪断；等 `@oiij/web-rtc` 暴露 `replaceTrack` 后可做成无感切换。
- **码率**：`quality` 目前只靠采集分辨率与帧率控制上行，`maxBitrate` 未下发到 sender（`useWebRTC` 未暴露 `RTCRtpSender`）。

## 类型定义

```ts
type LiveSource = 'screen' | 'camera'
type LiveQuality = 'low' | 'medium' | 'high'
type LiveEndReason = 'host-stop' | 'full' | 'kicked' | 'timeout'
type LiveBroadcastState = 'idle' | 'preparing' | 'live' | 'stopping' | 'error'
type LiveWatcherState = 'idle' | 'joining' | 'watching' | 'ended' | 'error'

type LiveRoomInfo = {
  room: string
  host: string
  source: LiveSource
  title?: string
  viewers: number
  startedAt: number
}

type LiveViewer = { key: string, joinedAt: number }
```
