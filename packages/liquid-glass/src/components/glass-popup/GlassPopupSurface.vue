<script setup lang="ts">
import type { GlassPopup } from './popup-morph'
import { useStyle } from '@oiij/css-render'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { ensureGlassStyles } from '../glass-layer'
import { cName, glassPopupCssr } from './glass-popup.cssr'
import { ensureGlassPopupStyles } from './popup-morph'

defineOptions({ name: 'GlassPopupSurface', inheritAttrs: false })

const props = defineProps<{
  /** `createGlassPopupMorph` 返回的形变控制器 */
  popup: GlassPopup
}>()

useStyle(cName, glassPopupCssr())

const canvas = ref<HTMLCanvasElement | null>(null)
const hold = ref<HTMLSpanElement | null>(null)
const shadow = ref<HTMLSpanElement | null>(null)
let stop: (() => void) | null = null

onMounted(() => {
  ensureGlassStyles()
  ensureGlassPopupStyles()
  stop = props.popup.setPanel(canvas.value, hold.value, shadow.value)
})

onBeforeUnmount(() => {
  stop?.()
  stop = null
})
</script>

<template>
  <canvas ref="canvas" aria-hidden="true" class="lg-popup__canvas" />
  <span ref="hold" aria-hidden="true" data-glass-hold="" />
  <span ref="shadow" aria-hidden="true" data-glass-card-shadow="" />
</template>
