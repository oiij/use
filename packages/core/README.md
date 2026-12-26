# @oiij/use

[![NPM version](https://img.shields.io/npm/v/@oiij/use)](https://www.npmjs.com/package/@oiij/use)
[![MIT-license](https://img.shields.io/npm/l/@oiij/use)](https://github.com/oiij/use/blob/main/packages/core/LICENSE)

## 简介

`@oiij/use` 是面向 Vue 3 的组合式函数集合，覆盖状态与主题、实时通信、流式 AI、媒体可视化、输入交互与通用工具六大方向，共 18 个 composable。

实时通信与流式 AI 部分内置了**断线自愈**能力：浏览器休眠、系统挂起、标签页冻结、网络切换或链路静默断开后，会自动探测、重建连接并补齐发送队列，无需业务侧额外处理。

## 特点

- **组合式优先**：全部基于 Composition API + TypeScript，返回值均为 `ref` / `computed` / 事件钩子，天然适配 `<script setup>`。
- **类型完备**：泛型化的消息类型、处理器类型与选项类型，支持消息按 `type` 自动分发。
- **按需引入**：`sideEffects: false`，支持 Tree Shaking，仅打包用到的能力。
- **断线自愈**：WebSocket / SSE 内置唤醒检测、指数退避重连、可选的业务心跳与断线发送队列。
- **流式可续**：`useLLM` / `useChat` 提供分片空闲看门狗与自动重试，休眠导致的流中断可自动恢复。
- **减少重复造轮子**：在 `@vueuse/core` 之上封装，定时器、事件监听与作用域清理均复用其实现。

## 安装

```bash
pnpm add @oiij/use
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0

## 组合式 API 总览

### 状态与主题

| API                  | 说明                                      |
| -------------------- | ----------------------------------------- |
| `useBoolean`         | 布尔值状态管理                            |
| `useTheme`           | 主题管理，支持暗黑模式与跟随系统          |
| `useThemeTransition` | 基于 View Transitions API 的主题切换动画  |

### 动画与反馈

| API                  | 说明                            |
| -------------------- | ------------------------------- |
| `useTypeWriter`      | 打字机效果，支持暂停、继续、重播 |
| `useNumberAnimation` | 数字滚动动画                    |

### 实时通信

| API              | 说明                                                       |
| ---------------- | ---------------------------------------------------------- |
| `useWebSocket`   | WebSocket 连接管理，支持心跳、休眠恢复、退避重连、发送队列 |
| `useEventSource` | SSE 服务器发送事件，支持休眠恢复与退避重连                 |

### 流式 AI

| API        | 说明                                                       |
| ---------- | ---------------------------------------------------------- |
| `useLLM`   | 流式对话请求，兼容 OpenAI / DeepSeek / Ollama / Anthropic  |
| `useChat`  | 多会话流式对话，含持久化、重新生成、失败重试与思考过程     |

### 媒体与可视化

| API                     | 说明                                      |
| ----------------------- | ----------------------------------------- |
| `useAudio`              | 音频播放控制（进度、音量、倍速、缓存进度） |
| `useAudioContext`       | Web Audio API 封装，含均衡器与分析器       |
| `useAudioContextBuffer` | AudioBuffer 加载、解码与裁剪               |
| `useSpectrum`           | 音频频谱可视化，支持柱状/线性/环形         |

### 输入与交互

| API              | 说明                              |
| ---------------- | --------------------------------- |
| `useContextMenu` | 右键菜单定位与显隐                |
| `useScanCode`    | 扫码枪输入监听                    |
| `useScrollView`  | 容器滚动定位与上/下一个切换        |

### 通用工具

| API              | 说明                             |
| ---------------- | -------------------------------- |
| `useAutoRatio`   | 按比例自动计算元素高度           |
| `useImageVerify` | Canvas 图片验证码生成与校验      |

## 快速上手

### 状态与主题

```vue
<script setup lang="ts">
import { useBoolean, useTheme, useThemeTransition } from '@oiij/use'

const { value: dark, toggle } = useBoolean(false)
const theme = useTheme()
const transition = useThemeTransition(theme, { animation: 'reveal', duration: 820 })
</script>

<template>
  <button @click="transition.toggle">
    {{ theme.isDark.value ? '切换到亮色' : '切换到暗色' }}
  </button>
  <button @click="toggle">
    布尔值：{{ dark }}
  </button>
</template>
```

### WebSocket（心跳 + 休眠恢复 + 断线队列）

```ts
import { useWebSocket } from '@oiij/use'

const { status, data, send, sendRaw, onOpen, onMessage } = useWebSocket('wss://example.com/ws', {
  // 异常断开后指数退避重连，Infinity 表示不设上限
  autoRetry: { retries: Infinity, delay: 1_000, maxDelay: 30_000 },
  // 业务心跳：服务端需回显任意消息，超时未收到即判定链路已断并重连
  heartbeat: { interval: 25_000, timeout: 8_000 },
  // 断线期间 send 的消息进入队列，重连后自动补发
  queue: { maxSize: 100 },
})

onOpen(() => send({ type: 'subscribe', channel: 'lobby' }))
onMessage((event) => {
  console.log('收到:', event.data)
})

// 发送对象会自动 JSON 序列化，发送字符串用 sendRaw
send({ type: 'ping', timestamp: Date.now() })
sendRaw('raw text')
```

`wake`（默认开启）负责浏览器休眠、标签页冻结、网络恢复与 bfcache 恢复后的自动重连；`heartbeat` 用于识别"`readyState` 仍为 `OPEN` 但链路已死"的静默断连。

### SSE

```ts
import { useEventSource } from '@oiij/use'

const { status, data, onMessage } = useEventSource('/api/events', {
  withCredentials: true,
})

onMessage(event => console.log('收到事件:', event.data))
```

### 流式 AI 对话

```ts
import { useLLM } from '@oiij/use'

const { content, reasoning, loading, send, abort, onChunk, onError } = useLLM({
  baseURL: 'https://api.deepseek.com/v1',
  apiKey: 'sk-xxx',
  model: 'deepseek-reasoner',
  // 流中断自动重试：休眠/挂起导致的断流由空闲超时兜底
  retry: 1,
  retryDelay: 1_000,
  stallTimeout: 30_000,
})

onChunk((delta, text, think) => console.log('增量:', delta, '累计:', text, think))
onError(error => console.warn('重试后仍失败:', error.message))

await send('介绍一下 WebRTC')
abort() // 主动中断不会触发重试
```

### 多会话 AI 对话

```ts
import { useChat } from '@oiij/use'

const { messages, send, regenerate, retry, abort, createSession, switchSession } = useChat({
  apiKey: 'sk-xxx',
  storage: 'localStorage',
  maxSessions: 20,
})

await send('给出三个书名')
await regenerate()
await retry() // 上一次请求失败时重试
```

`useChat` 复用 `useLLM` 的断流重试策略（`retry` / `retryDelay` / `stallTimeout`），重试前会清空该条助手消息已累积的内容。

### 音频播放与频谱

```vue
<script setup lang="ts">
import { useAudio, useAudioContext, useSpectrum } from '@oiij/use'
import { useTemplateRef } from 'vue'

const canvasRef = useTemplateRef('canvas-ref')
const { playing, progress, toggle, play } = useAudio()
const { getFrequencyData } = useAudioContext()
const { pause, resume } = useSpectrum(canvasRef, getFrequencyData, { type: 'bar', smoothing: 0.3 })
</script>

<template>
  <canvas ref="canvas-ref" style="height: 240px;" />
  <button @click="play('/audio.mp3')">
    播放
  </button>
  <button @click="toggle">
    {{ playing ? '暂停' : '继续' }}（{{ progress }}%）
  </button>
  <button @click="resume">
    开启频谱
  </button>
  <button @click="pause">
    停止频谱
  </button>
</template>
```

### 图片验证码

```vue
<script setup lang="ts">
import { useImageVerify } from '@oiij/use'
import { useTemplateRef } from 'vue'

const canvasRef = useTemplateRef('canvas-ref')
const { value, validate, refresh } = useImageVerify(canvasRef, {
  type: 'character',
  width: 120,
  height: 40,
  characterOptions: { length: 4 },
})

async function handleVerify() {
  try {
    await validate()
  }
  catch {
    refresh() // 校验失败会清空已输入内容并重新生成
  }
}
</script>

<template>
  <canvas ref="canvas-ref" />
  <input v-model="value" placeholder="输入验证码">
  <button @click="handleVerify">
    验证
  </button>
</template>
```

## 断线自愈能力

| 能力           | 适用 API                      | 说明                                                                 |
| -------------- | ----------------------------- | -------------------------------------------------------------------- |
| 唤醒检测       | `useWebSocket`、`useEventSource` | 监听 `visibilitychange` / `online` / `pageshow`，并结合定时器跨越度识别挂起；所有信号走同一恢复入口，连接仍存活只探活、确认断开才重建，短时间内的多条信号合并为一次 |
| 指数退避重连   | `useWebSocket`、`useEventSource` | `min(delay * 2^n, maxDelay)` 加随机抖动，`retries: Infinity` 表示不限次数 |
| 业务心跳       | `useWebSocket`                | 周期发送心跳帧，存活超时内未收到任意消息即判定断链；页面隐藏期间心跳与存活判定一并暂停，避免后台节流误判 |
| 发送队列       | `useWebSocket`                | `queue` 开启后断线期间的消息按序缓存，重连后补发，可按 `ttl` 丢弃过期消息 |
| 流式断流重试   | `useLLM`、`useChat`           | `stallTimeout` 内无增量即中断并按 `retry` 重发；4xx 不重试，主动 `abort()` 不重试 |

## 类型定义

完整类型随包提供（`dist/index.d.mts`），也可在在线文档查看每个 API 的完整签名与默认值。常用选项类型：

```ts
type RealtimeOptions<T> = {
  manual?: boolean
  autoRetry?: boolean | { retries?: number, delay?: number, maxDelay?: number, backoff?: boolean, onFailed?: () => void }
  parseMessage?: boolean
  handlerKey?: string
  maxRecordSize?: number
  /** 是否启用休眠/断网唤醒恢复，默认为 true */
  wake?: boolean
  /** 业务心跳，仅 useWebSocket 生效 */
  heartbeat?: {
    interval?: number
    timeout?: number
    message?: string | (() => string)
    onTimeout?: () => void
  }
}

type UseLLMOptions = LLMRequestOptions & {
  messages?: LLMMessage[]
  storage?: 'localStorage' | 'sessionStorage' | LLMStorageAdapter | false
  storageKey?: string
  /** 流中断后自动重试次数，默认为 1 */
  retry?: number
  /** 重试延迟（毫秒），默认为 1000 */
  retryDelay?: number
  /** 分片空闲超时（毫秒），默认为 30000，传 0 关闭 */
  stallTimeout?: number
}
```

## 在线文档

[在线文档](https://oiij-use.vercel.app/core/core)
