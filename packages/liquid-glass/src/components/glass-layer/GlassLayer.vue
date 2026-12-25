<script setup lang="ts">
import type { GlassLayerProps, GlassSurfaceHandle, GlassSurfaceOptions } from './glass-layer-core'
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { watchOnGlass } from '../../internal/on-glass'
import { createGlassSurface, ensureGlassStyles } from './glass-layer-core'
import { useGlassSurface } from './glass-surface'

defineOptions({ name: 'GlassLayer' })

const props = withDefaults(defineProps<GlassLayerProps>(), {
  material: 'clear',
  droplet: 'none',
  tint: 0.6,
  blur: 0,
  live: false,
  slack: 0,
  disabled: false,
  swell: true,
  pull: true,
})

if (typeof document !== 'undefined')
  ensureGlassStyles()

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')

const roomX = computed(() => Math.max(0, typeof props.slack === 'number' ? props.slack : (props.slack?.x ?? 0)))
const roomY = computed(() => Math.max(0, typeof props.slack === 'number' ? props.slack : (props.slack?.y ?? 0)))
const fixedWidth = computed(() => typeof props.slack === 'object' && !!props.slack.fixedWidth)

// 外面套一层 provider 就是那一套玻璃：自己的 `surface` 优先，没有就用外面的，再没有就是 `liquid`。
const inherited = useGlassSurface()
const ownSurface = computed(() => props.surface ?? inherited)
// `clear` 是「我外面那层是 clear」的写法，自己不长出一层面。
const around = computed(() => (props.surface === 'clear' ? 'clear' : ownSurface.value))
// 只有清透玻璃吃表面：`tinted` 画的是宿主自己的底色，不该再盖一层面。
const surfaced = computed<'frosted' | 'hybrid' | 'clear' | null>(() => {
  if (props.material !== 'clear')
    return null
  const a = around.value
  return a === 'liquid' ? null : a
})
const surfacedDark = computed<'frosted' | 'hybrid' | 'clear' | null>(() => {
  const s = surfaced.value
  if (!s)
    return null
  const d = props.darkSurface ?? s
  return d === 'liquid' ? null : d
})
const look = computed(() => (surfaced.value === 'frosted' || surfaced.value === 'clear' ? props.look : undefined))

let surface: GlassSurfaceHandle | null = null
let stopOnGlass: (() => void) | null = null

function options(): GlassSurfaceOptions {
  return {
    material: props.material,
    droplet: props.droplet,
    tint: props.tint,
    blur: props.blur,
    backdrop: props.backdrop,
    live: props.live,
    roomX: roomX.value,
    roomY: roomY.value,
    fixedWidth: fixedWidth.value,
    except: props.except,
    trigger: props.trigger,
    disabled: props.disabled,
    swell: props.swell,
    flash: props.flash,
    pulseHold: props.pulseHold,
    pull: props.pull,
    restHeight: props.restHeight,
    optics: props.optics,
    surfaced: surfaced.value,
    surfacedDark: surfacedDark.value,
    amount: look.value?.amount,
    dye: look.value?.color,
    squircle: !!look.value,
    adaptive: !!look.value?.adaptive,
    floating: props.floating,
  }
}

function mount() {
  const canvas = canvasRef.value
  if (!canvas || typeof window === 'undefined')
    return
  surface = createGlassSurface(canvas, options())
  // 玻璃上的文字该用深色还是浅色，取决于此刻它背后是什么：写 `--lg-on-glass`，文字色写成 `var(--lg-on-glass, inherit)` 即可。
  const host = canvas.parentElement
  // 重建时先把上一次的结论清掉，避免 disabled 之后宿主还留着上一块玻璃的字色。
  host?.style.removeProperty('--lg-on-glass')
  host?.removeAttribute('data-glass-on-glass')
  // 只有真的画了清透玻璃，背后的读数才等于玻璃的外观；tinted 与 disabled 时宿主是它自己的 CSS 外观。
  // 长了「面」（frosted / clear / hybrid）时也不写：面会把背后提亮或压暗，读数不再等于外观，
  // 那时字色由引擎写在宿主上的 `data-glass-tone` 决定（与上游一致）。
  // `look.adaptive` 要的就是这份读数：同一次取样既写 `--lg-on-glass`，也交给玻璃去调它的面。
  if (host) {
    stopOnGlass = watchOnGlass(host, {
      backdrop: props.backdrop,
      except: props.except,
      clear: props.material === 'clear' && !props.disabled && !surfaced.value,
      tint: props.tint,
      onLevels: levels => surface?.levels(levels),
    })
  }
}

function unmount() {
  stopOnGlass?.()
  stopOnGlass = null
  surface?.dispose()
  surface = null
}

function rebuild() {
  unmount()
  mount()
}

// `frame` 改的是画布的留白（线要画在玻璃外面一点），不是一帧能改的：跟着重建。
watch(
  () => [props.material, props.backdrop, props.live, roomX.value, roomY.value, fixedWidth.value, props.except, props.trigger, props.disabled, props.swell, props.flash, props.pull, !!props.optics?.frame] as const,
  rebuild,
  { flush: 'post' },
)

watch(
  () => [props.tint, props.blur, props.optics, props.restHeight, props.pulseHold, surfaced.value, surfacedDark.value, look.value, props.floating] as const,
  () => {
    surface?.update(options())
    surface?.poke()
  },
  { flush: 'post' },
)

watch(
  () => props.droplet,
  (next, prev) => {
    surface?.update(options())
    surface?.poke()
    if (prev !== 'none' && next !== 'none')
      surface?.nod()
  },
  { flush: 'post' },
)

watch(
  () => props.pulse,
  () => {
    surface?.update(options())
    surface?.pulse()
  },
  { flush: 'post' },
)

onMounted(mount)
onBeforeUnmount(unmount)
</script>

<template>
  <canvas
    ref="canvas"
    aria-hidden="true"
    style="position: absolute; z-index: -1; max-width: none; pointer-events: none; width: 0; height: 0;"
  />
</template>
