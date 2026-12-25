<script setup lang="ts">
import type { GlassLook, GlassMaterial, GlassOptics, GlassSurface } from '../glass-layer/glass-layer-core'
import { useStyle } from '@oiij/css-render'
import { computed, useAttrs } from 'vue'
import { injectGlassSurface } from '../glass-layer/glass-surface'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import { cardRadiusClass, cName, glassCardCssr } from './glass-card.cssr'

defineOptions({ name: 'GlassCard' })

const props = withDefaults(defineProps<{
  /** 玻璃外观，默认 `clear`。`tinted` 用卡片自己的底色（`bg-*` 类），不画玻璃。 */
  material?: GlassMaterial
  /**
   * 用哪套玻璃：`frosted` / `hybrid` / `clear`，或者这颗引擎本来的清透玻璃（`liquid`）。
   * 不写时由最近的 `provideGlassSurface()` 决定，再没有就是 `frosted`；
   * 一旦给了 `tint`、`blur` 或 `optics`，就当作 `liquid`——那些是那块玻璃自己的。
   */
  surface?: GlassSurface | 'clear'
  /** 磨砂的量：`clear`（0，背后更透）到 `tinted`（1，更糊更平），也可以直接给 0–1。默认 `default`（0.5）。 */
  tintAmount?: 'clear' | 'default' | 'tinted' | number
  /** 给磨砂与清透玻璃上色：任意 CSS 颜色，它的不透明度就是强度（`#0088ff40` 淡，`#0088ffb3` 浓）。 */
  tintColor?: string
  /** 磨砂与清透玻璃按背后的明暗与杂度调自己，落在上面的字读得清。默认 `true`。 */
  adaptive?: boolean
  /** `liquid` 的底色覆盖程度（0–1）：浅色页上 0.85 的白，深色页上 0.62 的深灰。 */
  tint?: number
  /** `liquid` 背景的磨砂程度，单位 px，默认 3；`0` 是清晰的。 */
  blur?: number
  /** 卡片后面有内容移动时逐帧重绘背景 */
  live?: boolean
  /** 微调玻璃：底色、描边、磨砂、弯曲、光与阴影 */
  optics?: GlassOptics
}>(), {
  material: 'clear',
  tintAmount: 'default',
  adaptive: true,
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
const MEASURE = { clear: 0, default: 0.5, tinted: 1 } as const

const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** 用户给 `tint` / `blur` / `optics` 时，那是 `liquid` 自己的旋钮。 */
const ownsLiquid = computed(() =>
  props.tint !== undefined || props.blur !== undefined || props.optics !== undefined)

/** 最近一层 provider 定的表面（没有就是 `null`）。 */
const provided = injectGlassSurface()

/**
 * 这块玻璃：自己说的，provider 说的，再不然 `frosted`（上游的默认卡片是磨砂的），
 * 例外是给了 `tint` / `blur` / `optics`——那时回到 `liquid`。
 */
const surface = computed<GlassSurface | 'clear'>(() =>
  props.surface === 'clear'
    ? 'clear'
    : props.surface ?? provided ?? (ownsLiquid.value ? 'liquid' : 'frosted'))

const blurNow = computed(() => Math.max(0, props.blur ?? 3))
const tintNow = computed(() => clamp(props.tint ?? TINT))

/** 磨砂与清透玻璃的 look：只由 `tintAmount` / `tintColor` / `adaptive` 三个 props 给（与上游一致）。 */
const madeLook = computed<GlassLook>(() => ({
  amount: clamp(typeof props.tintAmount === 'number' ? props.tintAmount : MEASURE[props.tintAmount]),
  color: props.tintColor,
  adaptive: props.adaptive,
}))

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
  '--glass-card-tint': `${tintNow.value * 100}%`,
  '--glass-card-tint-dark': `${clamp(props.tint ?? DARK.tint) * 100}%`,
  '--glass-card-blur': `${blurNow.value}px`,
}))

/**
 * 卡片外面那层投影。磨砂与清透的「面」自己带投影，不再叠一层；
 * `liquid` / `hybrid` 的卡片要这一层。`hybrid` 在浅色页用的是磨砂的面（不画），
 * 深色页上换成 `liquid`（要画），所以那一支按玻璃实测的色调显隐。
 */
const ownShadow = computed(() =>
  (surface.value !== 'frosted' && surface.value !== 'clear') || props.material !== 'clear')

const shadowTone = computed(() => surface.value === 'hybrid' && props.material === 'clear')

const classes = computed(() => {
  const own = String(attrs.class ?? '')
  return ['lg-card', /(?:^|\s)!?rounded-/.test(own) ? '' : cardRadiusClass]
})
</script>

<template>
  <div data-glass-host data-glass-card :data-glass-material="material" :class="classes" :style="cardStyle">
    <GlassLayer
      :material="material"
      :surface="surface"
      :dark-surface="surface === 'hybrid' ? 'liquid' : undefined"
      :look="madeLook"
      :tint="tintNow"
      :blur="blurNow"
      :live="live"
      :swell="false"
      :optics="glassOptics"
    />
    <span
      v-if="ownShadow"
      aria-hidden="true"
      class="lg-card__shadow"
      :class="{ 'lg-card__shadow--tone': shadowTone }"
    />
    <slot />
  </div>
</template>
