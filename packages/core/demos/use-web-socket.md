# UseWebSocket

## 功能描述

**UseWebSocket** 是一个用于处理 WebSocket 连接的 Vue 组合式函数，支持自动重连、消息处理和事件监听，可用于创建实时通信应用。

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/use

# 使用 npm
npm install @oiij/use

# 使用 yarn
yarn add @oiij/use
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0

## 基本使用

<demo vue="./use-web-socket.vue" title="UseWebSocket" />

示例把 `useWebSocket` 的能力都挂到了界面上，可逐项操作验证：

- **连接生命周期**：`Connect` / `Close` / `Destroy` / `ChangeUrl`；修改响应式 `url` 会自动重建连接，`Destroy` 后状态落到 `CLOSED`；
- **发送**：`SendRaw` 发送字符串，`SendJSON` 通过 `send()` 发送对象（自动序列化）；
- **消息分发**：`parseMessage: true` 配合 `registerHandler('connect' | 'message')`，回调拿到的是整条解析后的消息；
- **自定义事件**：`registerEvent('message')` 统计原生帧数，重连后自动重新绑定到新连接；
- **心跳探活**：`heartbeat: { interval: 15000, timeout: 5000, message: 'ping' }`，收到回显即视为存活，「心跳回显」时间会持续刷新；
- **断线缓冲**：`queue: { maxSize: 20, ttl: 30000 }`，断线期间发送计入「离线发送」，重连成功后按序补发；
- **自动重试**：`autoRetry: { retries: 5, delay: 600, maxDelay: 5000 }`，异常关闭后按指数退避重连；
- **状态观测**：`status`、`socket.readyState`、`dataRecord` 与 `onOpen` / `onClose` / `onFailed` 事件。

## 断线重连测试

上面的示例内置了一个可交互的重连验证，重连配置为 `autoRetry: { retries: 5, delay: 600, maxDelay: 5000 }`：

1. 启动本地回显服务：`pnpm test:server`（默认地址 `ws://localhost:3000/ws`）；
2. 连接成功后点击「模拟异常断线」，示例会用 `4001` 关闭码直接关闭底层连接，等价于服务端侧断开（浏览器只允许 `1000` 或 `3000–4999`，`1001` 会抛 `InvalidAccessError`）；
3. 「连接事件」面板依次出现 `连接关闭 code=4001` 与新的 `连接已打开`，重试间隔按 `600ms → 1.2s → 2.4s → 4.8s → 5s` 退避（`CloseEvent.code` 取的是服务端回写的码，本地测试服务会原样回写客户端携带的关闭码）；
4. 断线期间点 `SendRaw`，`离线发送` 计数 +1；重连成功后缓冲的数据自动补发，回显出现在「消息记录」中；
5. 把本地服务停掉再重复第 2 步，会连续失败 5 次后触发 `onFailed`，日志出现「重试次数已用尽」，点「重置并重连」可重新开始。

心跳可以单独验证：连接正常时「心跳回显」每 15s 刷新一次；停掉本地服务后，5s 内收不到任何下行消息即判定链路已断并重建连接（`readyState` 可能仍是 `OPEN`，这正是心跳要解决的问题）。

两条路径要区分开：

- **异常关闭**（`code !== 1000`，如服务端重启、网络中断、`socket.close(4001)`）才会触发自动重试；
- **主动关闭**（点 `Close` 或调用 `close()`）不会重连，也不响应休眠恢复。

也可以在 DevTools 的 Network 面板切到 `Offline` 再恢复，观察 `online` 事件触发的唤醒重连（`wake` 默认开启）。

### 网络离线 / 在线怎么判断有没有重连

示例把「网络：在线/离线」和 `offline` / `online` 事件都写进了「连接事件」面板，离线再恢复时日志大致是：

```text
[10:00:01] 网络已离线（navigator.onLine=false）
[10:00:01] 连接关闭 code=1006
[10:00:02] 连接关闭 code=1006        # 退避重试期间的失败，最多 5 次
[10:00:15] 重试次数已用尽
[10:00:20] 网络已恢复，触发唤醒检测
[10:00:20] 连接已打开
```

判断依据（按可信度排序）：

1. **`连接已打开` 的时间戳晚于 `网络已恢复`**：说明是唤醒逻辑重建了连接，而不是重试定时器碰巧成功；
2. **状态行**：`网络：在线`、`状态：OPEN`、`readyState：1`，且「心跳回显」重新开始刷新；
3. **连接事件里的 `code`**：离线时浏览器以 `1006` 关闭连接，恢复后不再出现新的 `连接关闭`。

`online` 之后的行为分两种：连接已是 `OPEN`（中间设备静默断链）时先发一次心跳探活，5s 内没有下行消息才重建；连接已关闭（`readyState >= 2`）时直接重建，并清零重试计数，所以重试耗尽的连接也能被网络恢复救回来。

### 其他唤醒检测事件

内核 `wake` 监听的三个信号，示例都会写进「连接事件」面板：

| 信号               | 怎么触发                       | 日志                                                  | 内核处理                                                                 |
| ------------------ | ------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------ |
| `visibilitychange` | 切走标签页 / 最小化后再回来    | `页面已隐藏`、`页面恢复可见（隐藏 8s，触发唤醒检测）` | 隐藏超过 60s 强制重建；不足 60s 时连接仍 `OPEN` 则心跳探活，已断开则重建 |
| `online`           | DevTools 勾选 / 取消 `Offline` | `网络已离线`、`网络已恢复`                            | 清空重试计数后按连接状态探活或重建                                       |
| `pageshow`         | 前进 / 后退走 bfcache          | `页面从 bfcache 恢复`                                 | 走统一恢复入口：已断开则重建，仍存活则只探活                             |

判断是否重连的方法一致：看 `连接已打开` 是否出现在这些日志之后，同时 `状态` 回到 `OPEN`。

两点说明：`pageshow` 在普通刷新时也会触发，示例只记录 `event.persisted === true`（bfcache）的情况；`freeze` / `resume` 等页面生命周期事件没有单独监听，休眠由定时器跨越度（超过 30s 未走动，且连续两次轮询都超阈值）兜底识别，页面隐藏期间的跨越度不计入判定。

三个信号不会各自建连接：它们共同走一个恢复入口，连接仍处于 `CONNECTING` / `OPEN` 时只发一次心跳探活，确认断开才重建，且 400ms 内的多次信号只算一次，避免恢复瞬间出现两条握手。

## API

### `useWebSocket(url?, options?)`

创建 WebSocket 连接。

#### 参数

| 参数      | 类型                              | 说明               |
| --------- | --------------------------------- | ------------------ |
| `url`     | `MaybeRefOrGetter<string \| URL>` | WebSocket 连接地址 |
| `options` | `UseWebsocketOptions`             | 配置选项           |

#### UseWebsocketOptions

| 选项            | 类型                   | 默认值   | 说明           |
| --------------- | ---------------------- | -------- | -------------- |
| `protocols`     | `string \| string[]`   | -        | WebSocket 协议 |
| `manual`        | `boolean`              | `false`  | 是否手动连接   |
| `autoRetry`     | `boolean \| AutoRetry` | -        | 自动重试配置   |
| `parseMessage`  | `boolean \| function`  | `false`  | 消息解析配置   |
| `handlerKey`    | `string`               | `'type'` | 消息处理器键名 |
| `maxRecordSize` | `number`               | `100`    | 最大记录大小   |
| `wake`          | `boolean`              | `true`   | 休眠恢复重连   |
| `heartbeat`     | `HeartbeatOptions`     | -        | 心跳配置       |
| `queue`         | `boolean \| object`    | `false`  | 断线发送缓冲   |

#### 返回值

| 属性                             | 类型                              | 说明           |
| -------------------------------- | --------------------------------- | -------------- |
| `socket`                         | `ShallowRef<WebSocket \| null>`   | WebSocket 实例 |
| `url`                            | `Ref<string \| URL \| undefined>` | 连接地址       |
| `status`                         | `Ref<State>`                      | 连接状态       |
| `data`                           | `Ref<D \| null>`                  | 最新消息数据   |
| `dataRecord`                     | `Ref<D[]>`                        | 消息数据记录   |
| `messageEvent`                   | `Ref<MessageEvent<D> \| null>`    | 最新消息事件   |
| `messageEventRecord`             | `Ref<MessageEvent<D>[]>`          | 消息事件记录   |
| `error`                          | `Ref<Event \| null>`              | 错误信息       |
| `controller`                     | `ShallowRef<AbortController>`     | 中断控制器     |
| `connect(url?, protocols?)`      | `Function`                        | 连接 WebSocket |
| `close()`                        | `Function`                        | 关闭连接       |
| `send(data)`                     | `Function`                        | 发送 JSON 数据 |
| `sendRaw(data)`                  | `Function`                        | 发送原始数据   |
| `destroy()`                      | `Function`                        | 销毁连接       |
| `registerHandler(type, handler)` | `Function`                        | 注册消息处理器 |
| `cancelHandler(type, handler)`   | `Function`                        | 取消消息处理器 |
| `registerEvent(type, handler)`   | `Function`                        | 注册自定义事件 |
| `onOpen(callback)`               | `Function`                        | 连接打开事件   |
| `onMessage(callback)`            | `Function`                        | 消息接收事件   |
| `onClose(callback)`              | `Function`                        | 连接关闭事件   |
| `onError(callback)`              | `Function`                        | 错误事件       |
| `onFailed(callback)`             | `Function`                        | 重试失败事件   |

## 行为说明

- **消息处理器**：`registerHandler` 的回调收到的是**整条解析后的消息对象**，即泛型 `T[K]` 应描述完整消息结构（包含 `type` 字段）。例如消息为 `{ type: 'pong', timestamp: 123 }`，则 `T` 声明为 `{ pong: { type: 'pong', timestamp: number } }`，回调中可直接访问 `data.timestamp`。
- **自动重试**：仅在**异常关闭**（`close` 事件且 `code !== 1000`）且非主动关闭时触发；`onError` 只记录错误不单独重试，避免与 `close` 重复重试。默认启用指数退避（`delay * 2^n`，上限 `maxDelay`）并附加随机抖动，避免多标签同时重连；达到最大次数后触发 `onFailed` 回调与 `onFailed` 事件。需要长期保持连接时建议将 `retries` 设为 `Infinity`。
- **休眠恢复**：浏览器休眠、标签页被冻结或从 bfcache 恢复后，底层连接通常已失效且**不会触发 `close` 事件**。开启 `wake`（默认）后会监听 `visibilitychange`、`online`、`pageshow`，并结合定时器跨越度（定时器被系统挂起时不会执行）识别休眠：页面隐藏超过 60 秒后重新可见、页面在前台被挂起、网络恢复或 bfcache 恢复时，会清空重试计数并恢复链路。所有信号共用一个恢复入口：连接仍是 `CONNECTING` / `OPEN` 时视为没断，只发一次心跳探活（中间设备可能已静默断链，靠心跳超时兜底重建）；确认断开才重建，且 400ms 内的多条信号只重建一次，避免恢复瞬间连出两条。未配置 `heartbeat` 且 `readyState` 仍为 `OPEN` 时无法得知链路已断。页面短暂切换标签页（隐藏不足 60 秒）只会在连接已断开时重连，避免无谓握手。
- **心跳**：配置 `heartbeat` 后，连接打开时按 `interval`（默认 25000ms）发送心跳帧，若 `timeout`（默认 8000ms）内未收到**任意消息**则判定链路已断（此时 `readyState` 可能仍是 `OPEN`），执行 `onTimeout` 或重建连接。任意下行消息都会重置判定。页面隐藏期间心跳与存活判定一并暂停（后台定时器被节流，继续发既费电又容易被服务端判超时），恢复可见时重启并立即探测一次。需要服务端回显心跳帧或存在周期性下行消息，否则会误判重连。
- **断线缓冲**：`queue` 开启后，非 `OPEN` 状态下的 `send` / `sendRaw` 会写入缓冲区，重连成功（`open` 事件）后按序补发；`maxSize`（默认 100）超出时丢弃最早的数据，`ttl`（默认 0，不限制）可丢弃过期数据。补发在 `open` 之后进行，订阅类消息应在 `onOpen` 回调里发送。
- **主动关闭不重连**：调用 `close()` 或 `destroy()` 后标记为主动关闭，不会触发自动重试，也不会响应休眠恢复；再次 `connect()` 会重置该标记。
- **资源清理**：`destroy()` 会关闭连接、中止事件监听并清除挂起的重试定时器，组件卸载时自动调用，避免泄漏重连。
- **自定义事件持久化**：`registerEvent` 注册的监听器会在重连后自动重新绑定到新连接。

## 类型定义

```ts
type State = 'CONNECTING' | 'OPEN' | 'CLOSING' | 'CLOSED' | 'PENDING'

type AutoRetry = boolean | {
  /**
   * 最大重试次数，传入 Infinity 可无限重试
   * @default 3
   */
  retries?: number
  /**
   * 初始重试延迟（毫秒）
   * @default 1000
   */
  delay?: number
  /**
   * 退避延迟上限（毫秒）
   * @default 30000
   */
  maxDelay?: number
  /**
   * 是否启用指数退避
   * @default true
   */
  backoff?: boolean
  /**
   * 重试失败回调
   */
  onFailed?: () => void
}

export type HeartbeatOptions = {
  /**
   * 心跳间隔（毫秒）
   * @default 25000
   */
  interval?: number
  /**
   * 存活超时（毫秒），期间收到任意消息即视为存活
   * @default 8000
   */
  timeout?: number
  /**
   * 心跳内容
   * @default 'ping'
   */
  message?: string | (() => string)
  /**
   * 存活超时回调，默认重建连接
   */
  onTimeout?: () => void
}

export type UseWebsocketOptions<T extends HandlerType = HandlerType> = {
  protocols?: string | string[]
  manual?: boolean
  autoRetry?: AutoRetry
  parseMessage?: boolean | ((raw: MessageRaw) => Record<keyof T, unknown> | Promise<Record<keyof T, unknown>>)
  handlerKey?: string
  maxRecordSize?: number
  wake?: boolean
  heartbeat?: HeartbeatOptions
  queue?: boolean | {
    /**
     * 缓冲区上限，超出时丢弃最早的数据
     * @default 100
     */
    maxSize?: number
    /**
     * 数据有效期（毫秒），0 表示不限制
     * @default 0
     */
    ttl?: number
  }
}

export type UseWebSocketReturns = {
  socket: ShallowRef<WebSocket | null>
  url: Ref<string | URL | undefined>
  status: Ref<State>
  data: Ref<D | null>
  dataRecord: Ref<D[]>
  messageEvent: Ref<MessageEvent<D> | null>
  messageEventRecord: Ref<MessageEvent<D>[]>
  error: Ref<Event | null>
  controller: ShallowRef<AbortController>
  connect: (url?: string | URL, options?: { protocols?: string | string[] }) => void
  close: () => void
  send: (data: object) => void
  sendRaw: (data: string) => void
  destroy: () => void
  registerHandler: <K extends keyof T>(type: K, handler: (data: T[K]) => void) => () => void
  cancelHandler: <K extends keyof T>(type: K, handler: (data: T[K]) => void) => void
  registerEvent: (type: string, handler: (ev: Event) => void) => void
  onOpen: (callback: (event: Event) => void) => void
  onMessage: (callback: (event: MessageEvent<D>) => void) => void
  onClose: (callback: (event: CloseEvent) => void) => void
  onError: (callback: (event: Event) => void) => void
  onFailed: (callback: (event: Event) => void) => void
}

export declare function useWebSocket<T extends HandlerType, D extends MessageRaw>(url?: MaybeRefOrGetter<string | URL>, options?: UseWebsocketOptions<T>): UseWebSocketReturns
```

## 使用示例

### 基础用法

```vue
<script setup>
import { useWebSocket } from '@oiij/use'

const { status, data, send, onMessage } = useWebSocket('wss://echo.websocket.org')

onMessage((event) => {
  console.log('收到消息:', event.data)
})

function sendPing() {
  send({ type: 'ping', timestamp: Date.now() })
}
</script>

<template>
  <p>状态: {{ status }}</p>
  <p>数据: {{ data }}</p>
  <button @click="sendPing">
    发送 Ping
  </button>
</template>
```

### 自动重试

```ts
import { useWebSocket } from '@oiij/use'

const { status, connect } = useWebSocket('wss://example.com', {
  autoRetry: {
    retries: 3,
    delay: 1000,
    onFailed: () => {
      console.log('连接失败，已达到最大重试次数')
    }
  }
})
```

### 休眠与断网恢复

```ts
import { useWebSocket } from '@oiij/use'

const { status, send, onOpen } = useWebSocket('wss://example.com', {
  // 默认开启：休眠、标签页冻结、网络恢复、bfcache 恢复后自动重建连接
  wake: true,
  autoRetry: {
    // 长期在线场景建议无限重试，避免唤醒瞬间网络未就绪导致放弃重连
    retries: Infinity,
    delay: 1000,
    maxDelay: 30000,
  },
})

// 重连成功后需要重新订阅（休眠期间服务端会话可能已失效）
onOpen(() => {
  send({ type: 'subscribe', room: 'chat' })
})
```

### 心跳与断线缓冲

```ts
import { useWebSocket } from '@oiij/use'

const { send, onMessage } = useWebSocket('wss://example.com', {
  // 25s 发一次心跳，8s 内没有任何下行消息则判定链路已断并重连
  heartbeat: {
    interval: 25000,
    timeout: 8000,
    message: 'ping',
  },
  // 断线期间最多缓存 100 条，超过 30s 的数据不再补发
  queue: {
    maxSize: 100,
    ttl: 30000,
  },
})

// 收到任意消息都会重置心跳超时判定，服务端可回显 pong
onMessage((event) => {
  console.log('收到消息:', event.data)
})

// 断线时自动进入缓冲区，重连后按序补发
send({ type: 'chat', content: 'hello' })
```

### 消息处理器

```ts
import { useWebSocket } from '@oiij/use'

type MessageTypes = {
  ping: { type: 'ping', timestamp: number }
  pong: { type: 'pong', timestamp: number }
}

const { registerHandler, send } = useWebSocket<MessageTypes>('wss://example.com', {
  parseMessage: true
})

// 注册消息处理器
const unregister = registerHandler('pong', (data) => {
  console.log('收到 pong:', data.timestamp)
})

// 取消注册
unregister()

// 发送消息
send({ type: 'ping', timestamp: Date.now() })
```

### 手动连接

```ts
import { useWebSocket } from '@oiij/use'

const { status, connect, close } = useWebSocket('wss://example.com', {
  manual: true
})

function handleConnect() {
  connect()
}

function handleClose() {
  close()
}
```

### 响应式 URL

```vue
<script setup>
import { useWebSocket } from '@oiij/use'
import { ref } from 'vue'

const url = ref('wss://echo.websocket.org')
const { status, data, connect } = useWebSocket(url)

function changeUrl() {
  url.value = 'wss://other-server.com'
}
</script>

<template>
  <p>状态: {{ status }}</p>
  <button @click="changeUrl">
    更改 URL
  </button>
</template>
```
