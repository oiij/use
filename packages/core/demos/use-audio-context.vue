<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useAudioContext, useSpectrum } from '@oiij/use'
import { NAlert, NButton, NFlex, NFormItem, NFormItemGi, NGrid, NInput, NInputNumber, NProgress, NSlider, NTag } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

const url = ref('')

const audio = useAudioContext({
  volume: 0.8,
  playbackRate: 1,
  fade: { fade: true, duration: 0.6 },
  timeUpdateFormat: time => Number(time.toFixed(0)),
})

const {
  eqFrequencies,
  audioContext,
  audioElement,
  gainNode,
  analyserNode,
  filters,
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
  durationText,
  progress,
  setProgress,
  cachedDurationText,
  cachedProgress,
  getFrequencyData,
  setEQFrequency,
  getEQFrequency,
  getEQFrequencies,
  play,
  pause,
  resume,
  stop,
  toggle,
  onPlaying,
  onPaused,
  onEnded,
  onVolumeUpdate,
  onMuted,
} = audio

const spectrum = useSpectrum(useTemplateRef('canvas-ref'), getFrequencyData, {
  type: 'bar',
  color: ['#f43f5e', '#ffe4e6'],
})

const events = ref<string[]>([])
function log(tag: string) {
  events.value = [tag, ...events.value].slice(0, 5)
}

onPlaying(() => log('onPlaying'))
onPaused(() => log('onPaused'))
onEnded(() => log('onEnded'))
onMuted(() => log('onMuted'))
onVolumeUpdate((_el, value) => log(`onVolumeUpdate ${value.toFixed(2)}`))

// EQ 增益在内部以数组存，改动后从 getEQFrequencies() 重新取一份用于渲染
const eqList = ref(getEQFrequencies())
function updateEQ(index: number, value: number) {
  setEQFrequency(index, value)
  eqList.value = getEQFrequencies()
  log(`EQ ${eqList.value[index]?.frequency ?? index}Hz → ${value}dB`)
}

const seekTime = ref(0)
const graphInfo = ref<string[]>([])

function inspectGraph() {
  graphInfo.value = [
    `audioContext.state: ${audioContext.state}`,
    `audioElement.currentSrc: ${audioElement.currentSrc || '（空）'}`,
    `gainNode.gain: ${gainNode.gain.value.toFixed(2)}`,
    `analyserNode.fftSize: ${analyserNode.fftSize}`,
    `filters 数量: ${filters.length}`,
  ]
}

function handlePlay() {
  if (!url.value) {
    console.warn('请先填写音频地址')
    return
  }
  play(url.value).catch((error: unknown) => console.error(error))
}

function jumpTo(time: number) {
  seekTime.value = time
  setCurrentTime(time)
}
</script>

<template>
  <NFlex vertical>
    <NAlert type="info" :bordered="false">
      实例化选项 fade: { fade: true, duration: 0.6 }，因此 pause() / resume() / toggle() 默认走 0.6s 淡入淡出；
      每次调用也可以临时覆盖：pause({ fade: false })。
    </NAlert>

    <NFormItem label="音频地址">
      <NInput v-model:value="url" placeholder="https://example.com/audio.mp3" />
    </NFormItem>

    <NFlex align="center" :wrap="true">
      <NButton type="primary" @click="handlePlay">
        play(url)
      </NButton>
      <NButton @click="() => pause()">
        pause()（淡出）
      </NButton>
      <NButton @click="pause({ fade: false })">
        pause({ fade: false })
      </NButton>
      <NButton @click="() => resume()">
        resume()（淡入）
      </NButton>
      <NButton @click="() => toggle()">
        toggle()
      </NButton>
      <NButton @click="() => stop()">
        stop()
      </NButton>
      <NButton @click="toggleMute">
        toggleMute()
      </NButton>
      <NButton @click="setMuted(true)">
        setMuted(true)
      </NButton>
    </NFlex>

    <NFlex align="center" :wrap="true">
      <NTag>playing: {{ playing }}</NTag>
      <NTag>paused: {{ paused }}</NTag>
      <NTag>ended: {{ ended }}</NTag>
      <NTag>volume: {{ volume }}</NTag>
      <NTag>muted: {{ muted }}</NTag>
      <NTag>rate: {{ playbackRate }}</NTag>
      <NTag>{{ currentTimeText }} / {{ durationText }}</NTag>
      <NTag>缓存 {{ cachedDurationText }}</NTag>
    </NFlex>

    <NGrid :cols="2" :x-gap="10">
      <NFormItemGi label="音量（setVolume 0-1）">
        <NSlider :value="volume" :step="0.05" :min="0" :max="1" @update:value="setVolume" />
      </NFormItemGi>
      <NFormItemGi label="速率（setPlaybackRate）">
        <NSlider :value="playbackRate" :step="0.1" :min="0.5" :max="2" @update:value="setPlaybackRate" />
      </NFormItemGi>
    </NGrid>

    <NFormItem label="进度（setProgress 0-100）">
      <NFlex vertical style="width: 100%;">
        <NSlider
          :value="progress"
          :min="0"
          :max="100"
          :format-tooltip="() => `${currentTimeText} / ${durationText}`"
          @update:value="setProgress"
        />
        <NProgress type="line" :percentage="progress" :show-indicator="false" />
        <NProgress type="line" :percentage="cachedProgress" :show-indicator="false" status="success" />
      </NFlex>
    </NFormItem>

    <NFormItem label="跳转（setCurrentTime 秒）">
      <NFlex align="center">
        <NInputNumber v-model:value="seekTime" :min="0" style="width: 140px;" />
        <NButton @click="jumpTo(seekTime ?? 0)">
          setCurrentTime()
        </NButton>
        <span>当前 {{ currentTime.toFixed(2) }}s（timeUpdateFormat 取整后文本为 {{ currentTimeText }}）</span>
      </NFlex>
    </NFormItem>

    <NFormItem label="EQ（setEQFrequency / getEQFrequency / getEQFrequencies）">
      <NFlex vertical style="width: 100%;">
        <NGrid :cols="10" :x-gap="6">
          <NFormItemGi v-for="(item, index) in eqList" :key="item.frequency" :label="`${item.frequency}`">
            <NSlider
              vertical
              :step="1"
              :min="-40"
              :max="40"
              :value="item.gain"
              style="height: 100px;"
              @update-value="(value: number) => updateEQ(index, value)"
            />
          </NFormItemGi>
        </NGrid>
        <span>getEQFrequency(0) = {{ getEQFrequency(0) }} dB，eqFrequencies 共 {{ eqFrequencies.length }} 段</span>
      </NFlex>
    </NFormItem>

    <NFormItem label="频谱（useSpectrum + getFrequencyData）">
      <NFlex vertical style="width: 100%;">
        <canvas ref="canvas-ref" style="border: 1px solid #000; width: 100%; height: 220px;" />
        <NFlex>
          <NButton size="small" @click="spectrum.pause">
            pause()
          </NButton>
          <NButton size="small" @click="spectrum.resume">
            resume()
          </NButton>
          <NTag>isActive: {{ spectrum.isActive.value }}</NTag>
        </NFlex>
      </NFlex>
    </NFormItem>

    <NFormItem label="音频图节点（进阶用法）">
      <NFlex vertical>
        <NButton size="small" style="width: 160px;" @click="inspectGraph">
          读取音频图信息
        </NButton>
        <span>注意：audioContext / audioElement 等都是 getter，访问即会创建音频图（需用户手势后才不告警），所以这里不自动读取。</span>
        <span v-for="(line, index) in graphInfo" :key="index">{{ line }}</span>
        <span v-if="!graphInfo.length">（尚未读取）</span>
      </NFlex>
    </NFormItem>

    <NFlex vertical>
      <span>事件日志：</span>
      <span v-for="(item, index) in events" :key="`${item}-${index}`">{{ item }}</span>
      <span v-if="!events.length">（暂无）</span>
    </NFlex>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
