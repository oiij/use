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

- `vue`: ^3.0.0
- `@vueuse/core`: ^10.0.0

## 基本使用

<demo vue="./use-web-socket.vue" title="UseWebSocket" />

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
- **休眠恢复**：浏览器休眠、标签页被冻结或从 bfcache 恢复后，底层连接通常已失效且**不会触发 `close` 事件**。开启 `wake`（默认）后会监听 `visibilitychange`、`online`、`pageshow`，并结合定时器跨越度（定时器被系统挂起时不会执行）识别休眠：页面隐藏超过 60 秒后重新可见、页面在前台被挂起、网络恢复或 bfcache 恢复时，会清空重试计数并重建连接。页面短暂切换标签页（隐藏不足 60 秒）只会在连接已断开时重连，避免无谓握手。
- **心跳**：配置 `heartbeat` 后，连接打开时按 `interval`（默认 25000ms）发送心跳帧，若 `timeout`（默认 8000ms）内未收到**任意消息**则判定链路已断（此时 `readyState` 可能仍是 `OPEN`），执行 `onTimeout` 或重建连接。任意下行消息都会重置判定。页面隐藏期间心跳按浏览器节流后的频率继续发送，但**不做**存活判定（避免后台节流误判），恢复可见时立即探测一次。需要服务端回显心跳帧或存在周期性下行消息，否则会误判重连。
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
