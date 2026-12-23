<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useAudio } from '@oiij/use'
import { NAlert, NButton, NFlex, NFormItem, NInput, NInputNumber, NProgress, NSlider, NTag } from 'naive-ui'
import { ref } from 'vue'

const url = ref('')

// ---------- 主实例：默认选项（loop 默认 true、miss 时 volume 1、rate 1） ----------
const {
  volume,
  setVolume,
  muted,
  setMuted,
  toggleMute,
  playbackRate,
  setPlaybackRate,
  playing,
  paused,
  ended,
  currentTime,
  currentTimeText,
  setCurrentTime,
  duration,
  durationText,
  progress,
  setProgress,
  cachedDurationText,
  cachedProgress,
  play,
  pause,
  resume,
  stop,
  toggle,
  onVolumeUpdate,
  onMuted,
  onRateUpdate,
  onTimeUpdate,
  onTimeUpdateRaf,
  onDurationUpdate,
  onPlaying,
  onPaused,
  onEnded,
} = useAudio(undefined, { autoPlay: false })

// ---------- 对照实例：loop: false + 初始音量 0.3 + 速率 1.5 + 时间取整 ----------
const noLoop = useAudio(undefined, {
  autoPlay: false,
  loop: false,
  volume: 0.3,
  playbackRate: 1.5,
  timeUpdateFormat: time => Math.round(time),
})

const seekTime = ref(0)
const events = ref<string[]>([])

function log(tag: string) {
  events.value = [tag, ...events.value].slice(0, 6)
}

let lastSecond = -1
let rafLogged = false

onPlaying(() => log('onPlaying'))
onPaused(() => log('onPaused'))
onEnded(() => log('onEnded'))
onMuted(() => log('onMuted（play() 中设置过 muted 也会触发）'))
onVolumeUpdate((_el, value) => log(`onVolumeUpdate ${value.toFixed(2)}`))
onRateUpdate(el => log(`onRateUpdate ${el.playbackRate}`))
onDurationUpdate((_el, value) => log(`onDurationUpdate ${value.toFixed(1)}s`))
onTimeUpdate((_el, time) => {
  const second = Math.floor(time)
  if (second !== lastSecond) {
    lastSecond = second
    log(`onTimeUpdate ${second}s`)
  }
})
onTimeUpdateRaf(() => {
  // 该事件按动画帧触发，只记录一次以说明它比 timeupdate 更平滑
  if (!rafLogged) {
    rafLogged = true
    log('onTimeUpdateRaf（按帧触发）')
  }
})

function handlePlay() {
  if (!url.value) {
    console.warn('请先填写音频地址')
    return
  }
  play(url.value).catch((error: unknown) => {
    console.error('播放失败:', error)
  })
}

function jumpTo(time: number) {
  seekTime.value = time
  setCurrentTime(time)
}
</script>

<template>
  <NFlex vertical>
    <NAlert type="info" :bordered="false">
      音量/速率单位为 0-1 与倍速；currentTime / duration 是秒（数值），currentTimeText / durationText 是格式化文本。
      crossOrigin 默认 'anonymous'，跨域音频需服务端返回 Access-Control-Allow-Origin，否则请设为 null。
    </NAlert>

    <NFormItem label="音频地址">
      <NInput v-model:value="url" placeholder="https://example.com/audio.mp3" />
    </NFormItem>

    <NFlex align="center" :wrap="true">
      <NButton type="primary" @click="handlePlay">
        play(url)
      </NButton>
      <NButton @click="() => pause()">
        pause()
      </NButton>
      <NButton @click="() => resume()">
        resume()
      </NButton>
      <NButton @click="() => toggle()">
        toggle()
      </NButton>
      <NButton @click="() => stop()">
        stop()
      </NButton>
      <NButton @click="toggleMute">
        {{ muted ? 'setMuted(false)' : 'toggleMute()' }}
      </NButton>
      <NButton @click="setMuted(true)">
        setMuted(true)
      </NButton>
    </NFlex>

    <NFlex align="center" :wrap="true">
      <NTag>playing: {{ playing }}</NTag>
      <NTag>paused: {{ paused }}</NTag>
      <NTag>ended: {{ ended }}</NTag>
      <NTag>{{ currentTimeText }} / {{ durationText }}</NTag>
      <NTag>缓存 {{ cachedDurationText }}（{{ cachedProgress }}%）</NTag>
    </NFlex>

    <NProgress :percentage="progress" :show-indicator="false" />

    <NFormItem label="进度（setProgress，0-100）">
      <NSlider :value="progress" :min="0" :max="100" @update:value="setProgress" />
    </NFormItem>

    <NFormItem label="跳转（setCurrentTime，秒）">
      <NFlex align="center">
        <NInputNumber v-model:value="seekTime" :min="0" :max="Math.max(duration, 1)" style="width: 140px;" />
        <NButton @click="jumpTo(seekTime ?? 0)">
          setCurrentTime()
        </NButton>
        <NButton @click="jumpTo(0)">
          回到开头
        </NButton>
        <span>当前 {{ currentTime.toFixed(2) }}s</span>
      </NFlex>
    </NFormItem>

    <NFormItem label="音量（setVolume，0-1）">
      <NSlider :value="volume" :step="0.05" :min="0" :max="1" @update:value="setVolume" />
    </NFormItem>

    <NFormItem label="速率（setPlaybackRate，倍速）">
      <NSlider :value="playbackRate" :step="0.1" :min="0.5" :max="2" @update:value="setPlaybackRate" />
    </NFormItem>

    <NFlex vertical>
      <span>事件日志（最近 6 条）：</span>
      <span v-for="(item, index) in events" :key="`${item}-${index}`">{{ item }}</span>
      <span v-if="!events.length">（暂无）</span>
    </NFlex>

    <NAlert type="warning" :bordered="false">
      下方实例使用 loop: false / volume: 0.3 / playbackRate: 1.5 / timeUpdateFormat: Math.round，
      播到结尾会触发 ended 且不会自动重播；时间文本按整秒显示。
    </NAlert>

    <NFlex align="center" :wrap="true">
      <NButton @click="noLoop.play(url).catch((error: unknown) => console.error(error))">
        播放（loop:false）
      </NButton>
      <NButton @click="noLoop.stop">
        停止
      </NButton>
      <NTag>playing: {{ noLoop.playing.value }}</NTag>
      <NTag>ended: {{ noLoop.ended.value }}</NTag>
      <NTag>{{ noLoop.currentTimeText.value }} / {{ noLoop.durationText.value }}</NTag>
      <NTag>volume: {{ noLoop.volume.value }}</NTag>
      <NTag>rate: {{ noLoop.playbackRate.value }}</NTag>
    </NFlex>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
