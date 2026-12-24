<script setup lang="ts">
import type { ComponentPublicInstance, VNodeChild } from 'vue'
import type { Spring } from '../../controls/glass/physics'
import type { GlassSwitchLabelSide, GlassSwitchSize, GlassSwitchTheme } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, ref, useAttrs, useId, useSlots, watch } from 'vue'
import { drawTrack, scaleOptics } from '../../controls/glass/draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring } from '../../controls/glass/physics'
import { useGlassCanvas } from '../../controls/useGlassCanvas'
import { ensureGlassTheme } from '../../internal/theme'
import { cName, glassSwitchCssr } from './glass-switch.cssr'

defineOptions({ name: 'GlassSwitch', inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** `v-model:value` 绑定值 */
  value?: boolean
  /** 非受控模式的初始状态 */
  defaultChecked?: boolean
  /** 文字标签 */
  label?: string
  /** 标签下方的说明文字 */
  description?: string
  /** 局部明暗覆盖，不传时跟随页面 */
  theme?: GlassSwitchTheme
  /** 开启时轨道的填充色：hex、rgb() 或颜色名，默认使用主题蓝 */
  color?: string
  /** 尺寸，默认 `md` */
  size?: GlassSwitchSize
  /** 标签位置，默认 `right` */
  labelSide?: GlassSwitchLabelSide
  /** 禁用 */
  disabled?: boolean
  /** 开启时随表单以该名字提交 */
  name?: string
  /** 按下时镜片相对静止旋钮的放大倍数，默认 1.55 */
  lensScale?: number
  /** 旋钮折射强度，默认 26 */
  refraction?: number
  /** 旋钮回弹量（0–1），默认 0.3 */
  knobBounce?: number
  /** 镜片是否折射页面背景，默认开启 */
  backdrop?: boolean
}>(), {
  size: 'md',
  labelSide: 'right',
  lensScale: 1.55,
  refraction: 26,
  knobBounce: 0.3,
  backdrop: true,
})

const emit = defineEmits<{ change: [checked: boolean], updateValue: [value: boolean] }>()

defineSlots<{
  /** 自定义标签内容 */
  default?: () => VNodeChild
  /** 自定义说明内容 */
  description?: () => VNodeChild
}>()

// 必须显式 `default: undefined`：Boolean 类型的 prop 在未传时会被 Vue 折成 false，
// 那样就分不清「没给 value」和「给了 false」，`defaultChecked` 会永远失效。
// runtime 上「声明了 default」就会跳过 Boolean 折叠（未传即 undefined）；TS 侧
// DefineModelDefault<boolean> 不含 undefined，故用一次 cast 绕过。
const model = defineModel<boolean>('value', { default: undefined as unknown as boolean })
const slots = useSlots()
const attrs = useAttrs()

useStyle(cName, glassSwitchCssr())
ensureGlassTheme()

// 设计单位：60 高的轨道 + 51 高的磨砂旋钮（iOS 比例）
const TRACK = { w: 137, h: 60 }
const KNOB = { w: 81, h: 51 }
const PAD = (TRACK.h - KNOB.h) / 2
const MARGIN = { x: 60, top: 50, bottom: 130 }
const HEIGHTS: Record<GlassSwitchSize, number> = { sm: 22, md: 28, lg: 36 }
const TRAVEL = TRACK.w - KNOB.w - PAD * 2
// 松手时若最近 80ms 的速度超过 0.11 px/ms，就按甩动方向切换
const FLICK = { speed: 0.11, window: 80 }

const controlAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

const id = useId()
const inner = ref(model.value ?? props.defaultChecked ?? false)
const on = computed(() => model.value ?? inner.value)

watch(() => model.value, (next) => {
  if (next !== undefined)
    inner.value = next
})

const unit = computed(() => HEIGHTS[props.size] / TRACK.h)
const w = computed(() => TRACK.w * unit.value)
const h = computed(() => TRACK.h * unit.value)
const canvasW = computed(() => (TRACK.w + MARGIN.x * 2) * unit.value)
const canvasH = computed(() => (TRACK.h + MARGIN.top + MARGIN.bottom) * unit.value)

const sim: {
  pos: Spring
  press: Spring
  pressed: boolean
  dragPos: number | null
} = {
  // 旋钮位置：0 = 关，1 = 开
  pos: { x: on.value ? 1 : 0, v: 0 },
  press: { x: 0, v: 0 },
  pressed: false,
  dragPos: null,
}

// 同一时间只跟踪一个指针
let drag: {
  id: number
  startX: number
  startPos: number
  moved: boolean
  trail: { x: number, t: number }[]
} | null = null
// 指针切换后浏览器会补发 click，记下时间避免重复切换
let pointerHandledAt = 0

const { canvasRef, invalidate } = useGlassCanvas(() => ({
  width: canvasW.value,
  height: canvasH.value,
  unit: unit.value,
  cursorLight: true,
  step(dt, reduced) {
    const target = sim.dragPos ?? (on.value ? 1 : 0)
    if (reduced) {
      sim.pos = { x: target, v: 0 }
      sim.press = { x: sim.pressed ? 1 : 0, v: 0 }
      return false
    }
    // 旋钮横穿轨道时膨胀成清透镜片，落位后回缩
    const travelling = sim.dragPos === null && Math.abs(sim.pos.x - target) > 0.08
    const a = sim.dragPos !== null
      ? stepSpring(sim.pos, target, 40, 1, dt)
      : stepSpring(sim.pos, target, 15, 1 - props.knobBounce, dt)
    const b = stepSpring(sim.press, sim.pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt)
    return a || b
  },
  draw(bg, _fg, tokens) {
    const u = unit.value
    drawTrack(bg, {
      x: MARGIN.x * u,
      y: (MARGIN.top + TRACK.h / 2) * u,
      length: w.value,
      height: h.value,
      fillEnd: (MARGIN.x + TRACK.w) * u,
      track: tokens.track,
      accent: props.color ?? tokens.accent,
      fillOpacity: saturate(sim.pos.x),
    })
    const k = (KNOB.h * props.lensScale) / 120
    const o = { ...scaleOptics(sliderOptics, k), refraction: props.refraction, cornerRadius: 999 }
    const lens = pressedLens(
      sim.press.x,
      KNOB,
      { w: KNOB.w * props.lensScale, h: KNOB.h * props.lensScale },
      1,
      o,
    )
    return {
      ...lens,
      x: MARGIN.x + PAD + KNOB.w / 2 + sim.pos.x * TRAVEL,
      y: MARGIN.top + TRACK.h / 2,
      stretchX: 1,
      stretchY: 1,
      shiftX: 0,
      // 静止的旋钮在两种主题下都保持白色
      frostCenter: '#ffffff',
      frostEdge: '#e9ebef',
    }
  },
}), { backdrop: () => props.backdrop })

function setCanvas(el: Element | ComponentPublicInstance | null) {
  canvasRef.value = el as HTMLCanvasElement | null
}

function setOn(next: boolean) {
  inner.value = next
  model.value = next
  emit('updateValue', next)
  emit('change', next)
}

function localX(event: PointerEvent) {
  return event.clientX - (event.currentTarget as HTMLElement).getBoundingClientRect().left
}

function onPointerDown(event: PointerEvent) {
  if (props.disabled || event.button !== 0 || drag)
    return
  const el = event.currentTarget as HTMLElement
  el.setPointerCapture(event.pointerId)
  sim.pressed = true
  const x = localX(event)
  drag = {
    id: event.pointerId,
    startX: x,
    startPos: on.value ? 1 : 0,
    moved: false,
    trail: [{ x, t: event.timeStamp }],
  }
  invalidate()
}

function onPointerMove(event: PointerEvent) {
  const d = drag
  if (!d || event.pointerId !== d.id)
    return
  const x = localX(event)
  d.trail.push({ x, t: event.timeStamp })
  while (d.trail.length > 2 && event.timeStamp - (d.trail[0]?.t ?? event.timeStamp) > FLICK.window)
    d.trail.shift()
  const dx = x - d.startX
  if (!d.moved && Math.abs(dx) < 3)
    return
  d.moved = true
  sim.dragPos = saturate(d.startPos + dx / (TRAVEL * unit.value))
  invalidate()
}

function onPointerUp(event: PointerEvent) {
  const d = drag
  if (d && event.pointerId !== d.id)
    return
  drag = null
  sim.pressed = false
  if (!d) {
    invalidate()
    return
  }
  // 被浏览器接管的滚动或系统手势：不切换
  if (event.type === 'pointercancel') {
    sim.dragPos = null
    invalidate()
    return
  }
  const first = d.trail[0]
  const span = first ? event.timeStamp - first.t : 0
  const speed = first && span > 0 && span <= FLICK.window * 2 ? (localX(event) - first.x) / span : 0
  const next = !d.moved
    ? !on.value
    : Math.abs(speed) >= FLICK.speed
      ? speed > 0
      : (sim.dragPos ?? 0) > 0.5
  sim.dragPos = null
  // 指针已经处理过这次切换，随后浏览器补发的 click 不再重复
  pointerHandledAt = performance.now()
  setOn(next)
  invalidate()
}

function onClick() {
  if (performance.now() - pointerHandledAt < 500)
    return
  if (!props.disabled)
    setOn(!on.value)
}

watch(on, invalidate)
watch(() => [props.size, props.color, props.lensScale, props.refraction, props.knobBounce, props.theme], invalidate)
</script>

<template>
  <div
    class="lg-switch"
    :class="[{ 'lg-switch--left': labelSide === 'left' }, attrs.class]"
    :style="attrs.style"
    :data-theme="theme"
  >
    <button
      :id="id"
      v-bind="controlAttrs"
      type="button"
      role="switch"
      class="lg-switch__control"
      :style="{ width: `${w}px`, height: `${h}px` }"
      :aria-checked="on"
      :disabled="disabled"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @click="onClick"
    >
      <canvas
        :ref="setCanvas"
        aria-hidden="true"
        class="lg-switch__canvas"
        :style="{
          left: `${-MARGIN.x * unit}px`,
          top: `${-MARGIN.top * unit}px`,
          width: `${canvasW}px`,
          height: `${canvasH}px`,
        }"
      />
    </button>

    <input
      v-if="name"
      class="lg-switch__input"
      type="checkbox"
      :name="name"
      :checked="on"
      :disabled="disabled"
      tabindex="-1"
      aria-hidden="true"
    >

    <label
      v-if="label || slots.default || description || slots.description"
      :for="id"
      class="lg-switch__body"
    >
      <span class="lg-switch__label"><slot>{{ label }}</slot></span>
      <span v-if="description || slots.description" class="lg-switch__description">
        <slot name="description">{{ description }}</slot>
      </span>
    </label>
  </div>
</template>
