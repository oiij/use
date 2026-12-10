<script setup lang="ts">
import type { GlassLayerProps, GlassSurface, GlassSurfaceOptions } from './glass-layer-core'
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { createGlassSurface, ensureGlassStyles } from './glass-layer-core'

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

let surface: GlassSurface | null = null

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
    pulseHold: props.pulseHold,
    pull: props.pull,
    restHeight: props.restHeight,
    optics: props.optics,
  }
}

function mount() {
  const canvas = canvasRef.value
  if (!canvas || typeof window === 'undefined')
    return
  surface = createGlassSurface(canvas, options())
}

function unmount() {
  surface?.dispose()
  surface = null
}

function rebuild() {
  unmount()
  mount()
}

watch(
  () => [props.material, props.backdrop, props.live, roomX.value, roomY.value, fixedWidth.value, props.except, props.trigger, props.disabled, props.swell, props.pull] as const,
  rebuild,
  { flush: 'post' },
)

watch(
  () => [props.tint, props.blur, props.optics, props.restHeight, props.pulseHold] as const,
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
