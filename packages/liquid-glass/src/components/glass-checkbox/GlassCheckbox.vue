<script setup lang="ts">
import type { ComponentPublicInstance, VNodeChild } from 'vue'
import type { GlassCheckboxShape, GlassCheckboxSize, GlassCheckboxTheme } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, ref, useId, useSlots, watch } from 'vue'
import { GLASS_CAP_BOX, useGlassCap } from '../../controls/useGlassCap'
import { ensureGlassTheme } from '../../internal/theme'
import { cName, glassCheckboxCssr } from './glass-checkbox.cssr'

defineOptions({ name: 'GlassCheckbox' })

const props = withDefaults(defineProps<{
  /** `v-model:value` 绑定值 */
  value?: boolean
  /** 非受控模式的初始选中状态 */
  defaultChecked?: boolean
  /** 文字标签 */
  label?: string
  /** 标签下方的说明文字 */
  description?: string
  /** 局部明暗覆盖，不传时跟随页面 */
  theme?: GlassCheckboxTheme
  /** 选中填充色：hex、rgb() 或颜色名，默认使用主题蓝 */
  color?: string
  /** 外形，默认 `rounded` */
  shape?: GlassCheckboxShape
  /** 尺寸，默认 `md` */
  size?: GlassCheckboxSize
  /** 禁用 */
  disabled?: boolean
  /** 选中时随表单以该名字提交 */
  name?: string
  /** 按下时的镜片放大倍数，默认 1.18 */
  swell?: number
  /** 镜片是否折射页面背景，默认开启 */
  backdrop?: boolean
}>(), {
  shape: 'rounded',
  size: 'md',
  swell: 1.18,
  backdrop: true,
})

const emit = defineEmits<{ change: [checked: boolean], updateValue: [value: boolean] }>()

defineSlots<{
  /** 自定义标签内容 */
  default?: () => VNodeChild
  /** 自定义说明内容 */
  description?: () => VNodeChild
}>()

const model = defineModel<boolean>('value', { default: undefined as unknown as boolean })

const slots = useSlots()

useStyle(cName, glassCheckboxCssr())
ensureGlassTheme()

const BOX_SIZES: Record<GlassCheckboxSize, number> = { sm: 18, md: 22, lg: 28 }

const id = useId()
const inner = ref(model.value ?? props.defaultChecked ?? false)
const on = computed(() => model.value ?? inner.value)

watch(() => model.value, (next) => {
  if (next !== undefined)
    inner.value = next
})

const box = computed(() => BOX_SIZES[props.size])
const radius = computed(() => props.shape === 'circle' ? GLASS_CAP_BOX / 2 : 30)
const pressed = ref(false)

const { canvasRef, size: canvasSize, offset, invalidate } = useGlassCap({
  box: () => box.value,
  radius: () => radius.value,
  on: () => on.value,
  pressed: () => pressed.value,
  swell: () => props.swell,
  color: () => props.color,
  backdrop: () => props.backdrop,
  drawMark(ctx, progress, cx, cy, size) {
    if (progress <= 0.02)
      return
    // 对勾随填充进度描绘出来
    const p1: [number, number] = [cx - 0.27 * size, cy + 0.02 * size]
    const p2: [number, number] = [cx - 0.08 * size, cy + 0.2 * size]
    const p3: [number, number] = [cx + 0.29 * size, cy - 0.2 * size]
    const l1 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
    const l2 = Math.hypot(p3[0] - p2[0], p3[1] - p2[1])
    ctx.save()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = size * 0.13
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.setLineDash([l1 + l2, l1 + l2])
    ctx.lineDashOffset = (l1 + l2) * (1 - progress)
    ctx.beginPath()
    ctx.moveTo(p1[0], p1[1])
    ctx.lineTo(p2[0], p2[1])
    ctx.lineTo(p3[0], p3[1])
    ctx.stroke()
    ctx.restore()
  },
})

// 选中、按下、尺寸与主题变化时唤醒渲染器
watch([on, pressed], invalidate)
watch(() => [props.size, props.shape, props.color, props.swell, props.theme], invalidate)

function setCanvas(el: Element | ComponentPublicInstance | null) {
  canvasRef.value = el as HTMLCanvasElement | null
}

function setOn(next: boolean) {
  inner.value = next
  model.value = next
  emit('updateValue', next)
  emit('change', next)
}

function onNativeChange(event: Event) {
  setOn((event.target as HTMLInputElement).checked)
}

function press() {
  if (!props.disabled)
    pressed.value = true
}

function release() {
  pressed.value = false
}
</script>

<template>
  <label
    class="lg-checkbox"
    :class="{ 'lg-checkbox--disabled': disabled }"
    :data-theme="theme"
    :for="id"
    @pointerdown="press"
    @pointerup="release"
    @pointerleave="release"
    @pointercancel="release"
  >
    <span
      class="lg-checkbox__control"
      :style="{
        width: `${box}px`,
        height: `${box}px`,
        borderRadius: `${shape === 'circle' ? box / 2 : box * 0.3}px`,
      }"
    >
      <input
        :id="id"
        class="lg-checkbox__input"
        type="checkbox"
        :checked="on"
        :disabled="disabled"
        :name="name"
        @change="onNativeChange"
      >
      <canvas
        :ref="setCanvas"
        aria-hidden="true"
        class="lg-checkbox__canvas"
        :style="{
          left: `${offset.left}px`,
          top: `${offset.top}px`,
          width: `${canvasSize.width}px`,
          height: `${canvasSize.height}px`,
        }"
      />
    </span>

    <span
      v-if="label || slots.default || description || slots.description"
      class="lg-checkbox__body"
      :style="{ minHeight: `${box}px` }"
    >
      <span class="lg-checkbox__label"><slot>{{ label }}</slot></span>
      <span v-if="description || slots.description" class="lg-checkbox__description">
        <slot name="description">{{ description }}</slot>
      </span>
    </span>
  </label>
</template>
