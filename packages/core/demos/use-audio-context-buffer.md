# UseAudioContextBuffer

## 功能描述

**UseAudioContextBuffer** 基于 Web Audio API 的 `AudioBufferSourceNode` 播放解码后的音频缓冲区，适合需要精确控制起播位置、变速、变调与均衡器的场景。

与 `useAudio` / `useAudioContext` 相比：

- 音量统一为 **0-1**（不再使用 0-100），默认 `0.8`
- `currentTime` / `duration` 返回 **数值（秒）**，格式化文本请看 `currentTimeText` / `durationText`
- 状态类返回值全部 **只读**，修改统一走 `setVolume` / `setPlaybackRate` / `setDetune` / `setCurrentTime` / `setProgress`

`AudioContext` 与各音频节点在**首次使用**时才创建，SSR 中调用不会触发浏览器 API；但访问 `audioContext`、`gainNode` 等节点或调用 `playBuffer()` 需要在浏览器环境执行。

## 安装

```bash
pnpm add @oiij/use
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0

## 基本使用

<demo vue="./use-audio-context-buffer.vue" title="UseAudioContextBuffer" />

## API

### `useAudioContextBuffer(options?)`

#### AudioContextBufferOptions

| 选项           | 类型                                       | 默认值  | 说明             |
| -------------- | ------------------------------------------ | ------- | ---------------- |
| `analyser`     | `boolean`                                  | `false` | 是否启用时域分析 |
| `volume`       | `number`                                   | `0.8`   | 初始音量（0-1）  |
| `playbackRate` | `number`                                   | `1`     | 播放速率         |
| `fadeOptions`  | `boolean \| AudioContextBufferFadeOptions` | -       | 淡入淡出配置     |

#### 返回值（节选）

| 属性                                               | 类型                               | 说明                 |
| -------------------------------------------------- | ---------------------------------- | -------------------- |
| `volume`                                           | `Readonly<Ref<number>>`            | 音量（0-1）          |
| `setVolume(value)`                                 | `Function`                         | 设置音量（0-1）      |
| `playbackRate`                                     | `Readonly<Ref<number>>`            | 播放速率             |
| `setPlaybackRate(rate)`                            | `Function`                         | 设置播放速率         |
| `detune`                                           | `Readonly<Ref<number>>`            | 音高偏移（音分）     |
| `setDetune(value)`                                 | `Function`                         | 设置音高偏移（音分） |
| `playing` `paused` `ended`                         | `Readonly<Ref<boolean>>`           | 播放状态             |
| `status`                                           | `Readonly<Ref<AudioContextState>>` | 上下文状态           |
| `currentTime`                                      | `ComputedRef<number>`              | 当前播放时间（秒）   |
| `currentTimeText`                                  | `ComputedRef<string>`              | 当前播放时间（mm:ss）|
| `duration`                                         | `ComputedRef<number>`              | 总时长（秒）         |
| `durationText`                                     | `ComputedRef<string>`              | 总时长（mm:ss）      |
| `progress`                                         | `ComputedRef<number>`              | 播放进度（0-100）    |
| `setCurrentTime(time)`                             | `Function`                         | 跳转到指定秒数       |
| `setProgress(percent)`                             | `Function`                         | 跳转到指定进度       |
| `playBuffer(arrayBuffer)`                          | `Function`                         | 解码并播放 `Uint8Array` |
| `play()` `pause()` `resume()` `stop()` `toggle()`  | `Function`                         | 播放控制             |
| `cachedDuration`                                   | `Readonly<Ref<number>>`            | 已缓存时长（秒）     |
| `cachedProgress`                                   | `Readonly<Ref<number>>`            | 已缓存进度（0-100）  |
| `getFrequencyData()`                               | `Function`                         | 频域数据（0-255）    |
| `setEQFrequency(i, v)`                             | `Function`                         | 设置均衡器增益（dB） |
| `onByteTimeDomainData(cb)`                         | `EventHook`                        | 时域数据，每帧新建数组 |
| `destroy()`                                        | `Function`                         | 断开节点并关闭上下文 |

> 播放起始时间戳（`startFlag` / `pauseFlag`）与未取整的原始值（`currentTimeRaw` / `durationRaw` / `progressRaw`）属于内部实现，不再对外暴露；需要更高精度时请用 `currentTime` / `duration` / `progress`（`duration` 保留两位小数，足够精确）。

## 使用示例

### 解码并播放

```ts
import { useAudioContextBuffer } from '@oiij/use'

const {
  playing,
  currentTime,
  duration,
  playBuffer,
  pause,
  resume,
  stop,
  setVolume,
} = useAudioContextBuffer({
  analyser: true,
  volume: 0.7,
  fadeOptions: { fade: true, duration: 0.5 },
})

async function handlePlay(url: string) {
  const response = await fetch(url)
  const arrayBuffer = await response.arrayBuffer()
  await playBuffer(new Uint8Array(arrayBuffer))
}
```

### 时域数据可视化

```ts
const { play, onByteTimeDomainData } = useAudioContextBuffer({ analyser: true })

onByteTimeDomainData((data) => {
  // data 每帧新建，保存引用不会被后续帧覆盖
  drawWaveform(data)
})
```

### 淡入淡出

```ts
const { pause, resume } = useAudioContextBuffer({ fadeOptions: { fade: true, duration: 0.5 } })

pause() // 增益指数衰减到最低后挂起
resume() // 增益从最低渐强并恢复播放
```

## 类型定义

```ts
export type AudioContextBufferFadeOptions = {
  fade?: boolean
  duration?: number
}

export type AudioContextBufferOptions = {
  analyser?: boolean
  volume?: number
  playbackRate?: number
  fadeOptions?: AudioContextBufferFadeOptions | boolean
}

export declare function useAudioContextBuffer(options?: AudioContextBufferOptions): UseAudioContextBufferReturns
```
