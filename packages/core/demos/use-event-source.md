# UseEventSource

## 功能描述

**UseEventSource** 是一个用于处理 Server-Sent Events (SSE) 的 Vue 组合式函数，提供了完整的 SSE 连接管理、自动重连、消息解析和事件处理能力。它基于浏览器的原生 `EventSource` API，为 Vue 应用提供了更加便捷和响应式的 SSE 集成方案。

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

<demo vue="./use-event-source.vue" title="UseEventSource" />

示例把 `useEventSource` 的能力都挂到了界面上，可逐项操作验证：

- **连接生命周期**：`Connect` / `Close` / `重新连接` / `Destroy`；`Destroy` 后状态落到 `CLOSED`；
- **消息分发**：`parseMessage: true` 配合 `registerHandler('connect' | 'message')`，回调拿到的是整条解析后的消息；
- **自定义事件**：`registerEvent('message')` 统计原生事件数，重连后自动重新绑定到新连接；
- **自动重试**：`autoRetry: { retries: 5, delay: 600, maxDelay: 5000 }`，`error` 后按指数退避重建；
- **状态观测**：`status`、`source.readyState`、`error`、`dataRecord` 与 `onOpen` / `onError` / `onFailed` 事件；
- **唤醒检测**：`wake` 默认开启，`online` / `offline`、`visibilitychange`、`pageshow` 都会写进「连接事件」面板。

SSE 是单向通道，示例里没有发送框：`send` / `sendRaw`、断线缓冲 `queue`、心跳 `heartbeat` 都只属于 WebSocket。

## 断线重连测试

SSE 没有 `close` 事件，客户端也无法主动制造异常断开，只能由网络或服务端触发 `error`：

1. 启动本地推送服务：`pnpm test:server`（端点 `http://localhost:3000/sse`，连接后先推一条 `connect`，之后每秒推一条 `tick`）；
2. 连接正常时「消息数」每秒 +1，「最近消息」显示 `tick N`；
3. 停掉本地服务（或 DevTools → Network → Offline），「连接事件」出现 `连接出错，交给 autoRetry 处理（error）`，「错误次数」+1，随后按 `600ms → 1.2s → 2.4s → 4.8s → 5s` 退避重试；
4. 恢复服务（或取消 Offline），下一次重试即可重建连接，日志出现新的 `连接已打开`，「消息数」继续增长；
5. 点 `Close` 属于主动关闭，不会重试；点 `重新连接` 会重建连接并清零错误次数。

注意：浏览器对 `EventSource` 也有自带的自动重连，内核在 `error` 后主动重建时会先销毁旧实例，避免两套重连叠加。

### 网络与服务端断开怎么判断有没有恢复

判断依据与 WebSocket 示例一致：先看 `网络已恢复` / `页面恢复可见` 等唤醒日志，再看它之后是否出现新的 `连接已打开`，同时 `状态：OPEN`、`readyState：1`、`消息数` 继续增长。若只看到 `连接出错` 而没有 `连接已打开`，说明仍在退避重试或已触发 `onFailed`。

## API

### `useEventSource(url?, options?)`

创建 SSE 连接。

#### 参数

| 参数      | 类型                              | 说明         |
| --------- | --------------------------------- | ------------ |
| `url`     | `MaybeRefOrGetter<string \| URL>` | SSE 连接地址 |
| `options` | `UseEventSourceOptions`           | 配置选项     |

#### UseEventSourceOptions

| 选项              | 类型                   | 默认值   | 说明           |
| ----------------- | ---------------------- | -------- | -------------- |
| `manual`          | `boolean`              | `false`  | 是否手动连接   |
| `autoRetry`       | `boolean \| AutoRetry` | -        | 自动重试配置   |
| `parseMessage`    | `boolean \| function`  | `false`  | 消息解析配置   |
| `handlerKey`      | `string`               | `'type'` | 消息处理器键名 |
| `maxRecordSize`   | `number`               | `100`    | 消息记录上限   |
| `wake`            | `boolean`              | `true`   | 休眠恢复重连   |
| `withCredentials` | `boolean`              | `false`  | 是否携带凭据   |

#### 返回值

| 属性                             | 类型                              | 说明             |
| -------------------------------- | --------------------------------- | ---------------- |
| `source`                         | `ShallowRef<EventSource \| null>` | EventSource 实例 |
| `url`                            | `Ref<string \| URL \| undefined>` | 连接地址         |
| `status`                         | `Ref<State>`                      | 连接状态         |
| `data`                           | `Ref<D \| null>`                  | 最新消息数据     |
| `dataRecord`                     | `Ref<D[]>`                        | 消息数据记录     |
| `messageEvent`                   | `Ref<MessageEvent<D> \| null>`    | 最新消息事件     |
| `messageEventRecord`             | `Ref<MessageEvent<D>[]>`          | 消息事件记录     |
| `error`                          | `Ref<Event \| null>`              | 错误信息         |
| `controller`                     | `ShallowRef<AbortController>`     | 中断控制器       |
| `connect(url?, options?)`        | `Function`                        | 连接 SSE         |
| `close()`                        | `Function`                        | 关闭连接         |
| `destroy()`                      | `Function`                        | 销毁连接         |
| `registerHandler(type, handler)` | `Function`                        | 注册消息处理器   |
| `cancelHandler(type, handler)`   | `Function`                        | 取消消息处理器   |
| `registerEvent(type, handler)`   | `Function`                        | 注册自定义事件   |
| `onOpen(callback)`               | `Function`                        | 连接打开事件     |
| `onMessage(callback)`            | `Function`                        | 消息接收事件     |
| `onError(callback)`              | `Function`                        | 错误事件         |
| `onFailed(callback)`             | `Function`                        | 重试失败事件     |

## 行为说明

- **消息处理器**：`registerHandler` 的回调收到的是**整条解析后的消息对象**，即泛型 `T[K]` 应描述完整消息结构（包含 `type` 字段）。
- **自动重试**：在 `error` 事件且非主动关闭时触发；默认启用指数退避（`delay * 2^n`，上限 `maxDelay`）并附加随机抖动，达到最大次数后触发 `onFailed` 回调与 `onFailed` 事件。EventSource 无 `close` 事件，因此不暴露 `onClose`。
- **休眠恢复**：开启 `wake`（默认）后监听 `visibilitychange`、`online`、`pageshow`，并结合定时器跨越度（超过 30s 未走动且连续两次轮询都超阈值，页面隐藏期间不计入）识别浏览器休眠；页面隐藏超过 60 秒后重新可见、页面在前台被挂起、网络恢复或 bfcache 恢复时会清空重试计数并恢复链路。这些信号共用一个恢复入口：连接已断开（`readyState >= 2`）才重建，仍处于 `CONNECTING` 时交给浏览器自身的重连，且 400ms 内的多条信号只重建一次，避免恢复瞬间出现两条握手。
- **单向通道**：SSE 只能接收，`send` / `sendRaw`、断线缓冲 `queue`、心跳 `heartbeat` 都不适用；链路是否存活由浏览器的 `EventSource` 与 `error` 事件判定。
- **主动关闭不重连**：调用 `close()` 或 `destroy()` 后标记为主动关闭，不会触发自动重试，也不会响应休眠恢复；再次 `connect()` 会重置该标记。
- **资源清理**：`destroy()` 会关闭连接、中止事件监听并清除挂起的重试定时器，组件卸载时自动调用。
- **自定义事件持久化**：`registerEvent` 注册的监听器会在重连后自动重新绑定到新连接。

## 类型定义

```ts
export type State = 'CONNECTING' | 'OPEN' | 'CLOSED'

export type AutoRetry = boolean | {
  retries?: number
  delay?: number
  maxDelay?: number
  backoff?: boolean
  onFailed?: () => void
}

export type UseEventSourceOptions<T extends HandlerType = HandlerType> = EventSourceInit & {
  manual?: boolean
  autoRetry?: AutoRetry
  parseMessage?: boolean | ((raw: any) => Record<keyof T, unknown> | Promise<Record<keyof T, unknown>>)
  handlerKey?: string
  wake?: boolean
}

export type UseEventSourceReturns = {
  source: ShallowRef<EventSource | null>
  url: Ref<string | URL | undefined>
  status: Ref<State>
  data: Ref<D | null>
  dataRecord: Ref<D[]>
  messageEvent: Ref<MessageEvent<D> | null>
  messageEventRecord: Ref<MessageEvent<D>[]>
  error: Ref<Event | null>
  controller: ShallowRef<AbortController>
  connect: (url?: string | URL, options?: EventSourceInit) => void
  close: () => void
  destroy: () => void
  registerHandler: <K extends keyof T>(type: K, handler: (data: T[K]) => void) => () => void
  cancelHandler: <K extends keyof T>(type: K, handler: (data: T[K]) => void) => void
  registerEvent: (type: string, handler: (ev: Event) => void) => void
  onOpen: (callback: (event: Event) => void) => void
  onMessage: (callback: (event: MessageEvent<D>) => void) => void
  onError: (callback: (event: Event) => void) => void
  onFailed: (callback: (event: Event) => void) => void
}

export declare function useEventSource<T extends HandlerType, D extends MessageRaw>(url?: MaybeRefOrGetter<string | URL>, options?: UseEventSourceOptions<T>): UseEventSourceReturns
```

## 使用示例

### 基础用法

```vue
<script setup>
import { useEventSource } from '@oiij/use'

const { status, data, onMessage } = useEventSource('/api/events')

onMessage((event) => {
  console.log('收到消息:', event.data)
})
</script>

<template>
  <p>状态: {{ status }}</p>
  <p>数据: {{ data }}</p>
</template>
```

### 自动重试

```ts
import { useEventSource } from '@oiij/use'

const { status } = useEventSource('/api/events', {
  autoRetry: {
    retries: 3,
    delay: 1000,
    onFailed: () => {
      console.log('连接失败')
    }
  }
})
```

### 消息处理器

```ts
import { useEventSource } from '@oiij/use'

type EventTypes = {
  message: { type: 'message', content: string }
  notification: { type: 'notification', title: string, body: string }
}

const { registerHandler } = useEventSource<EventTypes>('/api/events', {
  parseMessage: true
})

registerHandler('message', (data) => {
  console.log('消息:', data.content)
})

registerHandler('notification', (data) => {
  console.log('通知:', data.title, data.body)
})
```

### 手动连接

```ts
import { useEventSource } from '@oiij/use'

const { status, connect, close } = useEventSource('/api/events', {
  manual: true
})

function handleConnect() {
  connect()
}

function handleClose() {
  close()
}
```
