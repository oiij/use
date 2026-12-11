<script setup lang="ts">
import type { GlassPopup } from './popup-morph'
import { useStyle } from '@oiij/css-render'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { ensureGlassStyles } from '../glass-layer'
import { cName, glassPopupCssr } from './glass-popup.cssr'
import { ensureGlassPopupStyles } from './popup-morph'

defineOptions({ name: 'GlassPopupAnchor', inheritAttrs: false })

const props = defineProps<{
  /** `createGlassPopupMorph` 返回的形变控制器 */
  popup: GlassPopup
}>()

useStyle(cName, glassPopupCssr())

const canvas = ref<HTMLCanvasElement | null>(null)
let stop: (() => void) | null = null

onMounted(() => {
  ensureGlassStyles()
  ensureGlassPopupStyles()
  stop = props.popup.setTrigger(canvas.value)
})

onBeforeUnmount(() => {
  stop?.()
  stop = null
})
</script>

<template>
  <canvas ref="canvas" aria-hidden="true" class="lg-popup__canvas" />
</template>
