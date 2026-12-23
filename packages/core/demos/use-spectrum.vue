<!-- eslint-disable no-console -->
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
const shadow = ref(true)
const maxHeightRatio = ref(0.8)
const manual = ref(false)

// 子选项（按类型生效）
const barWidth = ref(6)
const barSpacing = ref(2)
const barMinHeight = ref(8)
const lineWidth = ref(2)
const sampleSpacing = ref(12)
const fill = ref(true)
const startAngleDeg = ref(0)
const endAngleDeg = ref(360)

/** 模拟频率数据：128 段，正弦 + 噪声，尾部衰减 */
const frequencyData = shallowRef(new Uint8Array(128))

const options = computed<SpectrumOptions>(() => {
  const color = (solidColor.value ? '#00FFAA' : ['#f43f5e', '#ffe4e6']) as SpectrumColor
  const common = {
    color,
    smoothing: smoothing.value,
    shadow: shadow.value,
    maxHeightRatio: maxHeightRatio.value,
    manual: manual.value,
  }
  const startAngle = (startAngleDeg.value * Math.PI) / 180
  const endAngle = (endAngleDeg.value * Math.PI) / 180

  switch (spectrumType.value) {
    case 'line':
      return {
        ...common,
        type: 'line',
        lineOptions: { width: lineWidth.value, spacing: sampleSpacing.value, smoothness: 0.6, fill: fill.value },
      }
    case 'circle-bar':
      return {
        ...common,
        type: 'circle-bar',
        circleBarOptions: {
          width: barWidth.value,
          spacing: barSpacing.value,
          minHeight: barMinHeight.value,
          barRadius: 4,
          startAngle,
          endAngle,
        },
      }
    case 'circle-line':
      return {
        ...common,
        type: 'circle-line',
        circleLineOptions: {
          width: lineWidth.value,
          spacing: sampleSpacing.value,
          smoothness: 0.6,
          fill: fill.value,
          startAngle,
          endAngle,
        },
      }
    default:
      return {
        ...common,
        type: 'bar',
        barOptions: { width: barWidth.value, spacing: barSpacing.value, minHeight: barMinHeight.value, radius: 4 },
      }
  }
})

const { render, pause, resume, isActive } = useSpectrum(canvasRef, frequencyData, options)

// ---------- 用 RAF 自己产生数据（真实场景来自 AnalyserNode.getFrequencyData） ----------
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

/** 手动模式：点一次换一帧数据 */
function randomizeData() {
  const data = frequencyData.value
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.round(Math.random() * 255 * Math.exp(-i / data.length * 2))
  }
  render()
}

onMounted(generate)
onBeforeUnmount(() => cancelAnimationFrame(rafId))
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

      <NFormItem label="平滑（smoothing）">
        <NSlider v-model:value="smoothing" :min="0" :max="1" :step="0.05" style="width: 140px;" />
      </NFormItem>
      <NFormItem label="高度占比（maxHeightRatio）">
        <NSlider v-model:value="maxHeightRatio" :min="0.2" :max="1" :step="0.05" style="width: 140px;" />
      </NFormItem>
      <NFormItem label="阴影">
        <NSwitch v-model:value="shadow" />
      </NFormItem>
      <NFormItem label="单色">
        <NSwitch v-model:value="solidColor" />
      </NFormItem>
      <NFormItem label="手动（manual）">
        <NSwitch v-model:value="manual" />
      </NFormItem>
    </NFlex>

    <NFlex :size="12" align="center" wrap>
      <template v-if="spectrumType === 'bar' || spectrumType === 'circle-bar'">
        <NFormItem label="柱宽">
          <NSlider v-model:value="barWidth" :min="1" :max="20" style="width: 120px;" />
        </NFormItem>
        <NFormItem label="柱间距">
          <NSlider v-model:value="barSpacing" :min="0" :max="12" style="width: 120px;" />
        </NFormItem>
        <NFormItem label="最小柱高">
          <NSlider v-model:value="barMinHeight" :min="0" :max="40" style="width: 120px;" />
        </NFormItem>
      </template>

      <template v-if="spectrumType === 'line' || spectrumType === 'circle-line'">
        <NFormItem label="线宽">
          <NSlider v-model:value="lineWidth" :min="1" :max="8" style="width: 120px;" />
        </NFormItem>
        <NFormItem label="采样间距">
          <NSlider v-model:value="sampleSpacing" :min="2" :max="40" style="width: 120px;" />
        </NFormItem>
        <NFormItem label="填充">
          <NSwitch v-model:value="fill" />
        </NFormItem>
      </template>

      <template v-if="spectrumType === 'circle-bar' || spectrumType === 'circle-line'">
        <NFormItem label="起始角度">
          <NSlider v-model:value="startAngleDeg" :min="0" :max="360" :step="5" style="width: 120px;" />
        </NFormItem>
        <NFormItem label="结束角度">
          <NSlider v-model:value="endAngleDeg" :min="0" :max="360" :step="5" style="width: 120px;" />
        </NFormItem>
      </template>
    </NFlex>

    <NFlex align="center" wrap>
      <NButton @click="render">
        render() 手动渲染一帧
      </NButton>
      <NButton @click="randomizeData">
        换一组随机数据并渲染
      </NButton>
      <NButton @click="() => pause()">
        pause()
      </NButton>
      <NButton @click="() => resume()">
        resume()
      </NButton>
      <NTag :type="isActive ? 'success' : 'default'">
        isActive: {{ isActive }}
      </NTag>
      <span v-if="manual">manual 为 true 时不会自动启动 RAF 循环，只能靠 render() 手动出帧。</span>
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
