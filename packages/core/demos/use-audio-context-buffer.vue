<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useAudioContextBuffer, useSpectrum } from '@oiij/use'
import { NAlert, NButton, NCard, NFlex, NFormItem, NFormItemGi, NGrid, NInput, NInputNumber, NProgress, NSlider, NTag } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

const url = ref('')
const loading = ref(false)

const buffer = useAudioContextBuffer({
  volume: 0.8,
  playbackRate: 1,
  analyser: true,
  fadeOptions: { fade: true, duration: 0.4 },
})

const {
  eqFrequencies,
  audioBuffer,
  bufferSource,
  status,
  volume,
  setVolume,
  playbackRate,
  setPlaybackRate,
  detune,
  setDetune,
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
  playBuffer,
  play,
  pause,
  resume,
  stop,
  toggle,
  getFrequencyData,
  setEQFrequency,
  getEQFrequency,
  getEQFrequencies,
  destroy,
  onPlaying,
  onPaused,
  onEnded,
  onVolumeUpdate,
  onRateUpdate,
  onTimeUpdate,
  onDurationUpdate,
  onByteTimeDomainData,
} = buffer

const spectrum = useSpectrum(useTemplateRef('spectrum-ref'), getFrequencyData, {
  type: 'bar',
  color: '#42b883',
})

const events = ref<string[]>([])
function log(tag: string) {
  events.value = [tag, ...events.value].slice(0, 6)
}

onPlaying(() => log('onPlaying'))
onPaused(() => log('onPaused'))
onEnded(() => log('onEnded'))
onVolumeUpdate(() => log('onVolumeUpdate'))
onRateUpdate(() => log('onRateUpdate'))
onDurationUpdate(() => log(`onDurationUpdate ${durationText.value}`))

let lastSecond = -1
onTimeUpdate(() => {
  const second = Math.floor(currentTime.value)
  if (second !== lastSecond) {
    lastSecond = second
    log(`onTimeUpdate ${second}s`)
  }
})

// ---------- 时域波形：onByteTimeDomainData 推数据，这里画到 canvas ----------
const waveRef = useTemplateRef('wave-ref')

onByteTimeDomainData((data) => {
  const canvas = waveRef.value
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) {
    return
  }
  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)
  ctx.beginPath()
  ctx.strokeStyle = '#409eff'
  ctx.lineWidth = 1
  const slice = width / data.length
  for (let i = 0; i < data.length; i++) {
    const y = (((data[i] ?? 128) / 128) * height) / 2
    if (i === 0) {
      ctx.moveTo(0, y)
    }
    else {
      ctx.lineTo(i * slice, y)
    }
  }
  ctx.stroke()
})

// ---------- EQ ----------
const eqList = ref(getEQFrequencies())
function updateEQ(index: number, value: number) {
  setEQFrequency(index, value)
  eqList.value = getEQFrequencies()
}

const seekTime = ref(0)

async function loadFromUrl() {
  if (!url.value) {
    console.warn('请先填写音频地址')
    return
  }
  loading.value = true
  try {
    const response = await fetch(url.value)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    await playBuffer(new Uint8Array(await response.arrayBuffer()))
    log('playBuffer(url) 完成')
  }
  catch (error) {
    console.error('加载失败:', error)
    log(`加载失败：${(error as Error).message}`)
  }
  finally {
    loading.value = false
  }
}

async function loadFromFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) {
    return
  }
  loading.value = true
  try {
    const arrayBuffer = await file.arrayBuffer()
    await playBuffer(new Uint8Array(arrayBuffer))
    log(`playBuffer(本地文件：${file.name}) 完成`)
  }
  catch (error) {
    console.error('解码失败:', error)
    log(`解码失败：${(error as Error).message}`)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <NFlex vertical>
    <NAlert type="info" :bordered="false">
      与 useAudioContext 的区别：音频先解码成 AudioBuffer 再播放（播放前需要完整加载），因此支持
      detune 音高偏移与精确 seek；解码由 playBuffer 完成，需自行 fetch 得到 Uint8Array。
    </NAlert>

    <NFormItem label="音频地址（需允许跨域）">
      <NFlex style="width: 100%;">
        <NInput v-model:value="url" placeholder="https://example.com/audio.mp3" />
        <NButton type="primary" :loading="loading" @click="loadFromUrl">
          fetch + playBuffer()
        </NButton>
      </NFlex>
    </NFormItem>

    <NFormItem label="或选择本地音频文件">
      <input type="file" accept="audio/*" @change="loadFromFile">
    </NFormItem>

    <NFlex align="center" :wrap="true">
      <NButton @click="() => play()">
        play()
      </NButton>
      <NButton @click="() => pause()">
        pause()（0.4s 淡出）
      </NButton>
      <NButton @click="pause({ fade: false })">
        pause({ fade: false })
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
      <NButton type="error" ghost @click="() => destroy()">
        destroy()
      </NButton>
    </NFlex>

    <NFlex align="center" :wrap="true">
      <NTag>status: {{ status }}</NTag>
      <NTag>playing: {{ playing }}</NTag>
      <NTag>paused: {{ paused }}</NTag>
      <NTag>ended: {{ ended }}</NTag>
      <NTag>{{ currentTimeText }} / {{ durationText }}</NTag>
      <NTag>缓存 {{ cachedDurationText }}（{{ cachedProgress }}%）</NTag>
    </NFlex>

    <NProgress :percentage="progress" :show-indicator="false" />

    <NFormItem label="进度（setProgress 0-100）">
      <NSlider :value="progress" :min="0" :max="100" @update:value="setProgress" />
    </NFormItem>

    <NFormItem label="跳转（setCurrentTime 秒）">
      <NFlex align="center">
        <NInputNumber v-model:value="seekTime" :min="0" style="width: 140px;" />
        <NButton @click="() => setCurrentTime(seekTime ?? 0)">
          setCurrentTime()
        </NButton>
        <span>当前 {{ currentTime.toFixed(2) }}s</span>
      </NFlex>
    </NFormItem>

    <NGrid :cols="3" :x-gap="10">
      <NFormItemGi label="音量（0-1）">
        <NSlider :value="volume" :step="0.05" :min="0" :max="1" @update:value="setVolume" />
      </NFormItemGi>
      <NFormItemGi label="速率">
        <NSlider :value="playbackRate" :step="0.05" :min="0.5" :max="2" @update:value="setPlaybackRate" />
      </NFormItemGi>
      <NFormItemGi label="音高偏移（音分）">
        <NSlider :value="detune" :step="50" :min="-1200" :max="1200" @update:value="setDetune" />
      </NFormItemGi>
    </NGrid>

    <NFlex :wrap="true">
      <NCard title="时域波形（onByteTimeDomainData）" style="flex: 1; min-width: 320px;">
        <canvas ref="wave-ref" width="600" height="120" style="width: 100%; height: 120px; background: #fafafa;" />
      </NCard>
      <NCard title="频谱（getFrequencyData + useSpectrum）" style="flex: 1; min-width: 320px;">
        <NFlex vertical>
          <canvas ref="spectrum-ref" style="width: 100%; height: 120px;" />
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
      </NCard>
    </NFlex>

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

    <NFlex vertical>
      <span>缓冲状态（audioBuffer / bufferSource 是 shallowRef）：</span>
      <span>audioBuffer: {{ audioBuffer ? `${audioBuffer.numberOfChannels} 声道 / ${audioBuffer.sampleRate}Hz / ${audioBuffer.duration.toFixed(2)}s` : '（未加载）' }}</span>
      <span>bufferSource: {{ bufferSource ? '存在' : '（null）' }}</span>
    </NFlex>

    <NFlex vertical>
      <span>事件日志：</span>
      <span v-for="(item, index) in events" :key="`${item}-${index}`">{{ item }}</span>
      <span v-if="!events.length">（暂无）</span>
    </NFlex>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
