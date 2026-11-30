<script setup lang='ts'>
import type { SpectrumColor, SpectrumOptions } from '@oiij/use'
import { useSpectrum } from '@oiij/use'
import { NButton, NFlex, NFormItem, NRadioButton, NRadioGroup, NSlider, NSwitch, NTag } from 'naive-ui'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue'

type DemoType = 'bar' | 'line' | 'circle-bar' | 'circle-line'

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas-ref')
const spectrumType = ref<DemoType>('bar')
const solidColor = ref(false)
const smoothing = ref(0.5)
const manual = ref(false)
const frequencyData = shallowRef(new Uint8Array(128))

const options = computed<SpectrumOptions>(() => {
  const color = (solidColor.value ? '#00FFAA' : ['#f43f5e', '#ffe4e6']) as SpectrumColor
  const common = {
    color,
    smoothing: smoothing.value,
    manual: manual.value,
  }

  switch (spectrumType.value) {
    case 'line':
      return { ...common, type: 'line', lineOptions: { spacing: 12, smoothness: 0.6 } }
    case 'circle-bar':
      return { ...common, type: 'circle-bar', circleBarOptions: { spacing: 2 } }
    case 'circle-line':
      return { ...common, type: 'circle-line', circleLineOptions: { spacing: 6, smoothness: 0.6 } }
    default:
      return { ...common, type: 'bar', barOptions: { width: 6, spacing: 2 } }
  }
})

const { render, pause, resume, isActive } = useSpectrum(canvasRef, frequencyData, options)

let rafId = 0

function generate() {
  const data = frequencyData.value
  const time = performance.now() / 1000
  for (let i = 0; i < data.length; i++) {
    const wave = Math.sin(time * 2.4 + i * 0.18) * 0.5 + 0.5
    const decay = Math.exp(-i / data.length)
    const noise = Math.random() * 0.15
    data[i] = Math.round(Math.min(1, wave * decay + noise * decay) * 255)
  }
  rafId = requestAnimationFrame(generate)
}

onMounted(() => {
  generate()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
})
</script>

<template>
  <NFlex vertical>
    <canvas ref="canvas-ref" class="spectrum-canvas" />
    <NFlex :size="12" align="center" wrap>
      <NFormItem label="类型">
        <NRadioGroup v-model:value="spectrumType">
          <NRadioButton value="bar" label="柱状" />
          <NRadioButton value="line" label="线性" />
          <NRadioButton value="circle-bar" label="环形柱状" />
          <NRadioButton value="circle-line" label="环形线性" />
        </NRadioGroup>
      </NFormItem>
      <NFormItem label="平滑">
        <NSlider v-model:value="smoothing" :min="0" :max="1" :step="0.05" style="width: 160px;" />
      </NFormItem>
      <NFormItem label="单色">
        <NSwitch v-model:value="solidColor" />
      </NFormItem>
      <NFormItem label="手动">
        <NSwitch v-model:value="manual" />
      </NFormItem>
      <NButton @click="render">
        渲染一帧
      </NButton>
      <NButton @click="pause">
        暂停
      </NButton>
      <NButton @click="resume">
        恢复
      </NButton>
      <NTag>{{ isActive ? '运行中' : '已暂停' }}</NTag>
    </NFlex>
  </NFlex>
</template>

<style scoped>
.spectrum-canvas {
  width: 100%;
  height: 300px;
  background: #111;
  border-radius: 8px;
}
</style>
