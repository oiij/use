<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { Spring } from '../../controls/glass/physics'
import type { IconName } from '../icon'
import type { GlassSliderSize, GlassSliderTheme } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue'
import { drawTrack, scaleOptics } from '../../controls/glass/draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring } from '../../controls/glass/physics'
import { useGlassCanvas } from '../../controls/useGlassCanvas'
import { ensureGlassTheme } from '../../internal/theme'
import { GlassIcon } from '../icon'
import { cName, glassSliderCssr } from './glass-slider.cssr'

defineOptions({ name: 'GlassSlider', inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** `v-model:value` 绑定值 */
  value?: number
  /** 非受控模式的初始值，默认 50 */
  defaultValue?: number
  /** 最小值，默认 0 */
  min?: number
  /** 最大值，默认 100 */
  max?: number
  /** 步长，默认 1 */
  step?: number
  /** 标签文字 */
  label?: string
  /** 随表单以该名字提交当前值 */
  name?: string
  /** 局部明暗覆盖，不传时跟随页面 */
  theme?: GlassSliderTheme
  /** 已填充轨道的颜色：hex、rgb() 或颜色名，默认使用主题蓝 */
  color?: string
  /** 尺寸，默认 `md` */
  size?: GlassSliderSize
  /** 起始图标，默认 `none` */
  startIcon?: IconName | 'none'
  /** 结束图标，默认 `none` */
  endIcon?: IconName | 'none'
  /** 在标签右侧显示当前值，默认 `true` */
  showValue?: boolean
  /** 静止时的磨砂程度：1 = 白色药丸，0 = 清透玻璃；按住时始终清透，默认 1 */
  restFrost?: number
  /** 按住时镜片相对完整尺寸的比例（最小 0.57），默认 1 */
  lensScale?: number
  /** 折射强度，默认 37 */
  refraction?: number
  /** 色散强度，默认 0.12 */
  dispersion?: number
  /** 边缘高光强度，默认 0.55 */
  rimIntensity?: number
  /** 放大倍数，默认 0 */
  magnification?: number
  /** 拖动速度带来的拉伸强度，默认 3 */
  motionStretch?: number
  /** 跟随数值的弹簧平滑度，默认 30 */
  motionSmoothing?: number
  /** 按下的弹簧速度，默认 16 */
  pressSpeed?: number
  /** 按下的回弹量（0–1），默认 0.4 */
  pressBounce?: number
  /** 禁用 */
  disabled?: boolean
  /** 镜片是否折射页面背景，默认开启 */
  backdrop?: boolean
}>(), {
  defaultValue: 50,
  min: 0,
  max: 100,
  step: 1,
  size: 'md',
  startIcon: 'none',
  endIcon: 'none',
  showValue: true,
  restFrost: 1,
  lensScale: 1,
  refraction: 37,
  dispersion: 0.12,
  rimIntensity: 0.55,
  magnification: 0,
  motionStretch: 3,
  motionSmoothing: 30,
  pressSpeed: PRESS.omega,
  pressBounce: 1 - PRESS.zeta,
  backdrop: true,
})

const emit = defineEmits<{ change: [value: number], updateValue: [value: number] }>()
const model = defineModel<number>('value')
const attrs = useAttrs()

useStyle(cName, glassSliderCssr())
ensureGlassTheme()

// 主滑杆的设计单位（与 hero slider 的 params / engine 一致）
const TRACK = 32
const LENS = { w: 245, h: 120 }
const REST = { w: 132, h: 68 }
const PRESS_LEAD = 22
const MIN_LENS = REST.h / LENS.h
const MARGIN = { x: 80, top: 80, bottom: 220 }
const HEIGHTS: Record<GlassSliderSize, number> = { sm: 8, md: 12, lg: 18, xl: 26 }

const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

const id = useId()
const inputEl = ref<HTMLInputElement | null>(null)
const areaEl = ref<HTMLElement | null>(null)
const areaW = ref(0)

const inner = ref(model.value ?? props.defaultValue)
const current = computed(() => model.value ?? inner.value)

watch(() => model.value, (next) => {
  if (next !== undefined)
    inner.value = next
})

const unit = computed(() => HEIGHTS[props.size] / TRACK)
const length = computed(() => Math.max(areaW.value / unit.value, 1))
const areaH = computed(() => REST.h * unit.value + 8)
const iconSize = computed(() => Math.max(14, HEIGHTS[props.size] + 4))
const fraction = computed(() => props.max > props.min ? saturate((current.value - props.min) / (props.max - props.min)) : 0)
const displayValue = computed(() => Math.round(current.value))

const scale = computed(() => Math.min(1, Math.max(MIN_LENS, props.lensScale)) || 1)
const fullOptics = computed(() => ({
  ...sliderOptics,
  refraction: props.refraction,
  dispersion: props.dispersion,
  rimIntensity: props.rimIntensity,
  magnification: props.magnification,
}))
const optics = computed(() => scale.value === 1 ? fullOptics.value : scaleOptics(fullOptics.value, scale.value))
const held = computed(() => scale.value === 1 ? LENS : { w: LENS.w * scale.value, h: LENS.h * scale.value })

const sim: {
  value: Spring
  press: Spring
  stretch: number
  pressed: boolean
} = {
  value: { x: fraction.value, v: 0 },
  press: { x: 0, v: 0 },
  stretch: 0,
  pressed: false,
}

function glassCenter() {
  const lens = pressedLens(sim.press.x, REST, held.value, props.restFrost, optics.value)
  const pc = saturate(sim.press.x)
  const inset = lens.hx * (1 - 0.44 * pc)
  return {
    lens,
    x: Math.min(length.value - inset, Math.max(inset, sim.value.x * length.value - PRESS_LEAD * scale.value * pc)),
  }
}

const { canvasRef, invalidate } = useGlassCanvas(() => ({
  width: areaW.value + MARGIN.x * 2 * unit.value,
  height: (MARGIN.top + MARGIN.bottom) * unit.value,
  unit: unit.value,
  cursorLight: true,
  step(dt, reduced) {
    const pressTarget = sim.pressed ? 1 : 0
    if (reduced) {
      sim.value = { x: fraction.value, v: 0 }
      sim.press = { x: pressTarget, v: 0 }
      sim.stretch = 0
      return false
    }
    const moving = stepSpring(sim.value, fraction.value, Math.max(props.motionSmoothing, 0.01), 1, dt)
    // 速度驱动的挤压与拉伸
    const speed = sim.value.v * length.value
    const stretch = Math.max(-0.04, Math.min(0.04, speed * 3e-5 * props.motionStretch))
    sim.stretch += (stretch - sim.stretch) * Math.min(1, dt * 18)
    const zeta = Math.min(1, Math.max(0.05, 1 - props.pressBounce))
    const pressing = stepSpring(sim.press, pressTarget, Math.max(props.pressSpeed, 0.01), zeta, dt)
    return moving || pressing || Math.abs(sim.stretch) > 1e-4
  },
  draw(bg, _fg, tokens) {
    drawTrack(bg, {
      x: MARGIN.x * unit.value,
      y: MARGIN.top * unit.value,
      length: areaW.value,
      height: TRACK * unit.value,
      fillEnd: (MARGIN.x + sim.value.x * length.value) * unit.value,
      track: tokens.track,
      accent: props.color ?? tokens.accent,
    })
    const { lens, x } = glassCenter()
    return {
      ...lens,
      x: MARGIN.x + x,
      y: MARGIN.top,
      stretchX: 1 + Math.abs(sim.stretch),
      stretchY: 1 - Math.abs(sim.stretch) * 0.45,
      shiftX: sim.stretch * -60,
      // 静止的拇指在两种主题下都是白色药丸，按住后才变成玻璃
      frostCenter: '#ffffff',
      frostEdge: '#e9ebef',
    }
  },
}), { backdrop: () => props.backdrop })

function setCanvas(el: Element | ComponentPublicInstance | null) {
  canvasRef.value = el as HTMLCanvasElement | null
}

function setValue(next: number) {
  const clamped = Math.min(props.max, Math.max(props.min, next))
  inner.value = clamped
  model.value = clamped
  emit('updateValue', clamped)
  emit('change', clamped)
}

function setFraction(next: number) {
  const step = props.step > 0 ? props.step : 1
  const raw = props.min + saturate(next) * (props.max - props.min)
  const stepped = Math.round(raw / step) * step
  setValue(stepped)
}

let observer: ResizeObserver | undefined

onMounted(() => {
  const el = areaEl.value
  if (!el)
    return
  areaW.value = el.offsetWidth
  observer = new ResizeObserver(() => {
    areaW.value = el.offsetWidth
    invalidate()
  })
  observer.observe(el)
})

onBeforeUnmount(() => observer?.disconnect())

function localX(event: PointerEvent) {
  return event.clientX - (event.currentTarget as HTMLElement).getBoundingClientRect().left
}

// 同一时间只跟踪一个指针；before 用于 pointercancel 时还原
let drag: {
  id: number
  startX: number
  startFraction: number
  before: number
  moved: boolean
} | null = null

function onPointerDown(event: PointerEvent) {
  if (props.disabled || event.button !== 0 || drag || areaW.value <= 0)
    return
  const el = event.currentTarget as HTMLElement
  el.setPointerCapture(event.pointerId)
  inputEl.value?.focus()
  sim.pressed = true
  const x = localX(event)
  const { lens, x: gx } = glassCenter()
  let start = fraction.value
  // 点的是轨道而不是玻璃拇指：先跳到该处，再相对它拖动
  if (Math.abs(x / unit.value - gx) > lens.hx + 8) {
    start = x / areaW.value
    setFraction(start)
  }
  drag = { id: event.pointerId, startX: x, startFraction: start, before: current.value, moved: false }
  event.preventDefault()
  invalidate()
}

function onPointerMove(event: PointerEvent) {
  const d = drag
  if (!d || event.pointerId !== d.id || areaW.value <= 0)
    return
  const dx = localX(event) - d.startX
  if (Math.abs(dx) > 3)
    d.moved = true
  setFraction(d.startFraction + dx / areaW.value)
  invalidate()
}

function onPointerUp(event: PointerEvent) {
  const d = drag
  if (d && event.pointerId !== d.id)
    return
  // 被页面当作滚动接管的触摸，恢复按下前的值
  if (d && event.type === 'pointercancel' && !d.moved)
    setValue(d.before)
  drag = null
  sim.pressed = false
  invalidate()
}

function onNativeInput(event: Event) {
  setValue(Number((event.target as HTMLInputElement).value))
}

watch(fraction, invalidate)
watch(() => [
  props.size,
  props.color,
  props.restFrost,
  props.lensScale,
  props.refraction,
  props.dispersion,
  props.rimIntensity,
  props.magnification,
  props.motionStretch,
  props.motionSmoothing,
  props.pressSpeed,
  props.pressBounce,
  props.theme,
], invalidate)
</script>

<template>
  <div
    class="lg-slider"
    :class="[{ 'lg-slider--disabled': disabled }, attrs.class]"
    :style="attrs.style"
    :data-theme="theme"
  >
    <div v-if="label || showValue" class="lg-slider__header">
      <label v-if="label" :for="id" class="lg-slider__label">{{ label }}</label>
      <span v-if="showValue" class="lg-slider__value">{{ displayValue }}</span>
    </div>

    <div class="lg-slider__row">
      <GlassIcon v-if="startIcon !== 'none'" :name="startIcon" :size="iconSize" class="lg-slider__icon" />

      <div
        ref="areaEl"
        class="lg-slider__track"
        :style="{ height: `${areaH}px` }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <canvas
          :ref="setCanvas"
          aria-hidden="true"
          class="lg-slider__canvas"
          :style="{
            left: `${-MARGIN.x * unit}px`,
            top: `${areaH / 2 - MARGIN.top * unit}px`,
            width: `${areaW + MARGIN.x * 2 * unit}px`,
            height: `${(MARGIN.top + MARGIN.bottom) * unit}px`,
          }"
        />
        <input
          :id="id"
          ref="inputEl"
          v-bind="inputAttrs"
          class="lg-slider__input"
          type="range"
          :min="min"
          :max="max"
          :step="step"
          :value="current"
          :name="name"
          :disabled="disabled"
          @input="onNativeInput"
        >
      </div>

      <GlassIcon v-if="endIcon !== 'none'" :name="endIcon" :size="iconSize" class="lg-slider__icon" />
    </div>
  </div>
</template>
