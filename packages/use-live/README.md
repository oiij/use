# @oiij/use-live

[![MIT-license](https://img.shields.io/npm/l/@oiij/use-live)](https://github.com/oiij/use/blob/main/packages/use-live/LICENSE)

## 简介

一对多直播的 Vue 3 组合式函数：一端开播（屏幕或摄像头），多端观看。建立在 [`@oiij/web-rtc`](../web-rtc) 之上，只补直播语义——主播/观众两个角色、房间目录、加入握手、满员与踢人、掉线重连，信令协议零改动。

## 特点

### 📺 一端开播，多端观看

- 主播 `useLiveBroadcast`：采集、登记房间、受理观众、心跳、踢人、切源
- 观众 `useLiveWatcher`：拉目录、发 `join`、收流、自动重连、结束提示
- 观众不采集任何设备，打开页面点「进入」就出画面

### 🗂️ 房间目录不手输 ID

- `GET /live` 返回在播房间（谁在播、播什么、多少人看、开播时间）
- 主播心跳续期，进程被强杀时靠超时兜底清理僵尸房间

### 🖥️ 信令与目录同端口

- `@oiij/use-live/server` 暴露 h3 应用：`/ws` 复用 `@oiij/web-rtc` 信令，`/live` 挂目录路由
- 内置 `live-server` 命令行，开箱即用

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
- `@oiij/web-rtc`: 信令与 P2P 连接（workspace 内部依赖）

## 直播服务

```ts
import { createLiveServer } from '@oiij/use-live/server'
import { createWsHooks } from '@oiij/web-rtc/server'
import { toNodeHandler } from 'h3/node'
import { listen } from 'listhen'

const { app, live, rtc } = createLiveServer({
  path: '/ws',
  cors: '*', // 目录接口跨域头
  idleTimeout: 45_000, // 心跳超时后清理房间
})

await listen(toNodeHandler(app), {
  port: 4200,
  ws: { hooks: createWsHooks(rtc) },
})
```

也可以直接跑 CLI：

```bash
npx live-server
# 默认 http://localhost:4200，WebSocket 路径 /ws，目录接口 /live
# 环境变量：LIVE_PORT / LIVE_HOST / LIVE_PATH / LIVE_CORS
```

目录接口：

| 方法与路径 | 作用 | 失败 |
| --- | --- | --- |
| `GET /live` | 在播房间列表 | — |
| `GET /live/:room` | 读单个房间 | `404` |
| `POST /live/:room/start` | 登记开播 | `409` 被占用、`400` 非法 |
| `POST /live/:room/heartbeat` | 续期 + 同步人数 | `410` / `403` |
| `POST /live/:room/stop` | 下播注销 | `404` / `403` |

## 使用

### 主播

```ts
import { useLiveBroadcast } from '@oiij/use-live'

const live = useLiveBroadcast({
  url: 'ws://localhost:4200/ws',
  room: 'ab12cd',
  title: '设计评审直播',
  quality: 'medium',
  maxViewers: 6,
})

live.onViewerJoin(({ key }) => console.log(`${key} 进直播间`))

await live.start('screen') // 环境不支持屏幕共享会自动降级为摄像头
video.value!.srcObject = live.stream.value!

live.kick('p2') // 踢人
await live.switchSource('camera') // 切源（约 0.5~0.6 秒闪断）
await live.stop() // 下播，房间注销
```

### 观众

```ts
import { useLiveWatcher } from '@oiij/use-live'

const live = useLiveWatcher({ url: 'ws://localhost:4200/ws' })

live.onEnded(({ room, reason }) => console.log(`${room} 结束：${reason}`))

const rooms = await live.refresh()
const stream = await live.watch(rooms[0].room)
video.value!.srcObject = stream

live.leave()
```

## 限制

- mesh 单向推流：主播上行 = 观众数 × 码率，建议 ≤ 6 人；再多要换 SFU 或 simulcast
- 默认只配 STUN：跨 NAT、严格防火墙下需要自建 TURN
- 移动浏览器不支持 `getDisplayMedia`，屏幕共享会降级成摄像头
- `quality` 目前只靠分辨率与帧率控制上行，`maxBitrate` 未下发到 sender

## 文档

完整示例、API 与行为说明见 [demos/use-live.md](./demos/use-live.md)（文档站「UseLive」页）。

## License

MIT
