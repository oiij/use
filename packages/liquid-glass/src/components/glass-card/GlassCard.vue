<script setup lang="ts">
import type { GlassMaterial, GlassOptics } from '../glass-layer/glass-layer-core'
import { useStyle } from '@oiij/css-render'
import { computed, useAttrs } from 'vue'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import { cardRadiusClass, cName, glassCardCssr } from './glass-card.cssr'

defineOptions({ name: 'GlassCard' })

const props = withDefaults(defineProps<{
  /** 玻璃外观，默认 `clear` */
  material?: GlassMaterial
  /** 清透玻璃的底色覆盖程度（0–1） */
  tint?: number
  /** 背景的磨砂程度，单位 px，默认 3 */
  blur?: number
  /** 卡片后面有内容移动时逐帧重绘背景 */
  live?: boolean
  /** 微调玻璃：底色、描边、磨砂、弯曲、光与阴影 */
  optics?: GlassOptics
}>(), {
  material: 'clear',
  blur: 3,
  live: false,
})

const attrs = useAttrs()

useStyle(cName, glassCardCssr())

const CARD_OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: '#000000',
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
}

const TINT = 0.85
const DARK = { tintColor: '#282828', tint: 0.62, borderColor: '#ffffff', borderAlpha: 0.45, outlineColor: '#000000', outlineAlpha: 0.17 }

const clamp = (value: number) => Math.min(1, Math.max(0, value))

const glassOptics = computed<GlassOptics>(() => ({
  ...CARD_OPTICS,
  ...props.optics,
  dark: {
    tintColor: DARK.tintColor,
    tint: props.tint ?? DARK.tint,
    borderColor: props.optics?.borderColor ?? DARK.borderColor,
    borderAlpha: props.optics?.borderAlpha ?? DARK.borderAlpha,
    outlineColor: props.optics?.outlineColor ?? DARK.outlineColor,
    outlineAlpha: props.optics?.outlineAlpha ?? DARK.outlineAlpha,
    ...props.optics?.dark,
  },
}))

const look = computed(() => ({
  '--glass-card-tint': `${clamp(props.tint ?? TINT) * 100}%`,
  '--glass-card-tint-dark': `${clamp(props.tint ?? DARK.tint) * 100}%`,
  '--glass-card-blur': `${Math.max(0, props.blur)}px`,
}))

const classes = computed(() => {
  const own = String(attrs.class ?? '')
  return ['lg-card', /(?:^|\s)!?rounded-/.test(own) ? '' : cardRadiusClass]
})
</script>

<template>
  <div data-glass-host data-glass-card :data-glass-material="material" :class="classes" :style="look">
    <GlassLayer
      :material="material"
      :tint="tint ?? TINT"
      :blur="blur"
      :live="live"
      :swell="false"
      :optics="glassOptics"
    />
    <span aria-hidden="true" class="lg-card__shadow" />
    <slot />
  </div>
</template>
