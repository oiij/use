<script setup lang="ts">
import type { IconName } from './icon'
import { computed } from 'vue'
import { iconShapes } from './icon'

defineOptions({ name: 'GlassIcon' })

const props = withDefaults(defineProps<{
  /** 图标名，默认 `sparkle` */
  name?: IconName
  /** 边长（px），默认 15 */
  size?: number
  /** 描边宽度，默认 2 */
  strokeWidth?: number
}>(), {
  name: 'sparkle',
  size: 15,
  strokeWidth: 2,
})

const shape = computed(() => iconShapes[props.name])
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle v-for="([cx, cy, r], i) in shape.circles ?? []" :key="`c${i}`" :cx="cx" :cy="cy" :r="r" />
    <path v-for="(d, i) in shape.paths" :key="`p${i}`" :d="d" />
  </svg>
</template>
