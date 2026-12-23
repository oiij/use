# UseAudio

## 功能描述

**UseAudio** 基于 `HTMLAudioElement` 提供音频播放控制：播放 / 暂停 / 恢复 / 停止、音量与静音、播放速率、播放进度与缓存进度，以及播放、暂停、结束、时间更新等事件钩子。

音频元素采用**懒创建**：调用 `useAudio()` 本身不会实例化 `Audio`，只有真正播放或设置音量时才创建，因此在 SSR（Nuxt / VitePress SSR）中直接调用不会触发浏览器 API 报错。

## 安装

```bash
pnpm add @oiij/use
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0

## 基本使用

<demo vue="./use-audio.vue" title="UseAudio" />

## API

### `useAudio(src?, options?)`

#### 参数

| 参数      | 类型              | 说明                 |
| --------- | ----------------- | -------------------- |
| `src`     | `string`          | 音频地址，可选       |
| `options` | `UseAudioOptions` | 配置选项，可选       |

#### UseAudioOptions

| 选项               | 类型                                       | 默认值        | 说明                                              |
| ------------------ | ------------------------------------------ | ------------- | ------------------------------------------------- |
| `volume`           | `number`                                   | `1`           | 初始音量（0-1）                                   |
| `playbackRate`     | `number`                                   | `1`           | 初始播放速率                                      |
| `autoPlay`         | `boolean`                                  | `true`        | 是否自动播放                                      |
| `loop`             | `boolean`                                  | `true`        | 是否循环播放                                      |
| `timeUpdateFormat` | `function`                                 | -             | 时间更新格式化函数                                |
| `crossOrigin`      | `'' \| 'anonymous' \| 'use-credentials' \| null` | `'anonymous'` | 音频元素的 CORS 属性，服务端无 CORS 响应头时传 `null` |

#### 返回值

| 属性                     | 类型                                    | 说明                   |
| ------------------------ | --------------------------------------- | ---------------------- |
| `volume`                 | `Readonly<Ref<number>>`                 | 音量（0-1）            |
| `setVolume(volume)`      | `Function`                              | 设置音量（0-1）        |
| `muted`                  | `Readonly<Ref<boolean>>`                | 是否静音               |
| `setMuted(muted?)`       | `Function`                              | 设置静音状态           |
| `toggleMute()`           | `Function`                              | 切换静音状态           |
| `playbackRate`           | `Readonly<Ref<number>>`                 | 播放速率               |
| `setPlaybackRate(rate)`  | `Function`                              | 设置播放速率           |
| `playing`                | `Readonly<Ref<boolean>>`                | 是否正在播放           |
| `paused`                 | `Readonly<Ref<boolean>>`                | 是否暂停               |
| `ended`                  | `Readonly<Ref<boolean>>`                | 是否结束               |
| `currentTime`            | `Readonly<Ref<number>>`                 | 当前播放时间（秒）     |
| `currentTimeText`        | `ComputedRef<string>`                   | 当前播放时间（mm:ss）  |
| `setCurrentTime(time)`   | `Function`                              | 设置播放时间（秒）     |
| `duration`               | `Readonly<Ref<number>>`                 | 总时长（秒）           |
| `durationText`           | `ComputedRef<string>`                   | 总时长（mm:ss）        |
| `progress`               | `Readonly<Ref<number>>`                 | 播放进度（0-100）      |
| `setProgress(progress)`  | `Function`                              | 设置进度（0-100）      |
| `cachedDuration`         | `Readonly<Ref<number>>`                 | 已缓存时长（秒）       |
| `cachedDurationText`     | `ComputedRef<string>`                   | 已缓存时长（mm:ss）    |
| `cachedProgress`         | `Readonly<Ref<number>>`                 | 已缓存进度（0-100）    |
| `url`                    | `Readonly<Ref<string \| undefined>>`    | 当前音频地址           |
| `play(url)`              | `Function`                              | 播放指定地址           |
| `pause()`                | `Function`                              | 暂停                   |
| `resume()`               | `Function`                              | 恢复                   |
| `stop()`                 | `Function`                              | 停止并回到开头         |
| `toggle()`               | `Function`                              | 切换播放 / 暂停        |
| `destroy()`              | `Function`                              | 停止、释放媒体资源     |
| `onVolumeUpdate`         | `Function`                              | 音量变化，回调 `(audio, volume)` |
| `onMuted`                | `Function`                              | 静音状态变化，回调 `(audio)`     |
| `onRateUpdate`           | `Function`                              | 播放速率变化，回调 `(audio)`     |
| `onTimeUpdate`           | `Function`                              | 时间更新，回调 `(audio, time)`   |
| `onTimeUpdateRaf`        | `Function`                              | 基于 rAF 的时间更新              |
| `onDurationUpdate`       | `Function`                              | 时长更新，回调 `(audio, duration)` |
| `onPlaying`              | `Function`                              | 开始播放，回调 `(audio)`         |
| `onPaused`               | `Function`                              | 暂停，回调 `(audio)`             |
| `onEnded`                | `Function`                              | 播放结束，回调 `(audio)`         |

## 使用示例

### 基础播放

```vue
<script setup lang="ts">
import { useAudio } from '@oiij/use'

const { playing, progress, currentTimeText, durationText, play, toggle, setVolume } = useAudio(undefined, {
  volume: 0.7,
  loop: true,
})

async function handlePlay() {
  await play('/audio/music.mp3')
}
</script>

<template>
  <p>{{ currentTimeText }} / {{ durationText }}（{{ progress }}%）</p>
  <button @click="handlePlay">
    播放
  </button>
  <button @click="toggle">
    {{ playing ? '暂停' : '继续' }}
  </button>
  <input type="range" min="0" max="1" step="0.01" @input="event => setVolume(Number((event.target as HTMLInputElement).value))">
</template>
```

### 事件监听

事件钩子的回调参数与触发顺序一致（多参数按顺序展开，不是数组）：

```ts
import { useAudio } from '@oiij/use'

const { play, onPlaying, onPaused, onEnded, onVolumeUpdate, onTimeUpdate } = useAudio()

onPlaying(audio => console.log('开始播放', audio.currentSrc))
onPaused(() => console.log('已暂停'))
onEnded(() => console.log('播放结束'))

// 多参数钩子：第一个是音频元素，第二个才是值
onVolumeUpdate((audio, volume) => console.log('音量变化', volume))
onTimeUpdate((audio, time) => console.log('时间更新', time))

play('/audio/music.mp3')
```

### SSR 场景

```ts
// 服务端渲染时可以安全调用 useAudio()，不会创建 Audio 实例；
// 但 play() 等方法依赖浏览器 API，请放到 onMounted 或仅客户端组件中执行
const audio = useAudio()

onMounted(() => {
  audio.play('/audio/music.mp3')
})
```

## 类型定义

```ts
export type UseAudioOptions = {
  volume?: number
  playbackRate?: number
  autoPlay?: boolean
  loop?: boolean
  timeUpdateFormat?: (time: number) => number
  crossOrigin?: '' | 'anonymous' | 'use-credentials' | null
}

export declare function useAudio(src?: string, options?: UseAudioOptions): UseAudioReturns
```
