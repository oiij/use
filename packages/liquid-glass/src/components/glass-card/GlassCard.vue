<script setup lang="ts">
import type { GlassLevels } from '../../internal/glass-adapt'
import type { GlassLook, GlassMaterial, GlassOptics, GlassSurface } from '../glass-layer/glass-layer-core'
import { useStyle } from '@oiij/css-render'
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useTemplateRef, watch } from 'vue'
import { watchOnGlass } from '../../internal/on-glass'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import { cardRadiusClass, cName, glassCardCssr } from './glass-card.cssr'

defineOptions({ name: 'GlassCard' })

const props = withDefaults(defineProps<{
  /** 玻璃外观，默认 `clear` */
  material?: GlassMaterial
  /** 用哪套玻璃：`frosted` / `hybrid` / `clear`，不写就是这颗引擎本来的清透玻璃（`liquid`）。 */
  surface?: GlassSurface | 'clear'
  /** 磨砂与清透玻璃的微调：磨砂程度 `amount`、染色 `color`、跟随背景 `adaptive` */
  look?: GlassLook
  /** 清透玻璃的底色覆盖程度（0–1） */
  tint?: number
  /** 背景的磨砂程度，单位 px，默认 3 */
  blur?: number
  /** 卡片后面有内容移动时逐帧重绘背景 */
  live?: boolean
  /**
   * 跟着身后的内容调玻璃的实度：压在细节多的内容上（文字、图表、照片）时底色更实，
   * 压在平净处时留更多透。同时卡片文字改用玻璃实测的明暗（`--lg-on-glass`）。
   *
   * 只在 `material="clear"` 时有效——带底色的磨砂玻璃呈现的是自己的颜色，读数与观感无关。
   */
  adaptive?: boolean
  /** 微调玻璃：底色、描边、磨砂、弯曲、光与阴影 */
  optics?: GlassOptics
}>(), {
  material: 'clear',
  blur: 3,
  live: false,
  adaptive: false,
})

const attrs = useAttrs()

useStyle(cName, glassCardCssr())

const hostRef = useTemplateRef<HTMLElement>('host')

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
/** 自适应最多把底色再压实这么多：背后最杂时用到满。 */
const ADAPT = 0.2

const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** 最近一次读数；`null` 表示还没读到（首帧、尺寸为 0、或关了自适应）。 */
const levels = ref<GlassLevels | null>(null)

const adapting = computed(() => props.adaptive && props.material === 'clear')

/** 背后的「杂度」：细节量与对比度各占一半，压在文字照片上时接近 1。 */
const busy = computed(() => levels.value ? clamp(levels.value.detail * 0.6 + levels.value.contrast * 0.4) : 0)

const tintNow = computed(() => {
  const base = props.tint ?? TINT
  return adapting.value ? clamp(base + ADAPT * busy.value) : base
})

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

const cardStyle = computed(() => ({
  '--glass-card-tint': `${clamp(tintNow.value) * 100}%`,
  '--glass-card-tint-dark': `${clamp(props.tint ?? DARK.tint) * 100}%`,
  '--glass-card-blur': `${Math.max(0, props.blur)}px`,
}))

const classes = computed(() => {
  const own = String(attrs.class ?? '')
  return ['lg-card', /(?:^|\s)!?rounded-/.test(own) ? '' : cardRadiusClass]
})

let stopAdapt: (() => void) | null = null

function startAdapt() {
  stopAdapt?.()
  stopAdapt = null
  const host = hostRef.value
  if (!host || !adapting.value)
    return
  stopAdapt = watchOnGlass(host, { onLevels: next => (levels.value = next) })
}

onMounted(startAdapt)
watch(adapting, startAdapt)
onBeforeUnmount(() => {
  stopAdapt?.()
  stopAdapt = null
})
</script>

<template>
  <div ref="host" data-glass-host data-glass-card :data-glass-material="material" :data-glass-adaptive="adapting ? '' : undefined" :class="classes" :style="cardStyle">
    <GlassLayer
      :material="material"
      :surface="surface"
      :look="look"
      :tint="tintNow"
      :blur="blur"
      :live="live"
      :swell="false"
      :optics="glassOptics"
    />
    <span aria-hidden="true" class="lg-card__shadow" />
    <slot />
  </div>
</template>
