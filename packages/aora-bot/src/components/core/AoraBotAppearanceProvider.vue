<script setup lang="ts">
import type { AoraBotAppearance } from '../../types/core'
import { computed, provide } from 'vue'
import { AORA_BOT_APPEARANCE_KEY, useAoraBotAppearance } from '../../composables/use-aora-bot-appearance'

defineOptions({
  name: 'AoraBotAppearanceProvider',
})

const props = defineProps<AoraBotAppearance>()
const parent = useAoraBotAppearance()

const value = computed<AoraBotAppearance>(() => {
  const merged: AoraBotAppearance = { ...parent.value }
  if (props.styleId !== undefined)
    merged.styleId = props.styleId
  if (props.variant !== undefined)
    merged.variant = props.variant
  if (props.styleOptions !== undefined)
    merged.styleOptions = props.styleOptions
  if (props.face !== undefined)
    merged.face = props.face
  if (props.nose !== undefined)
    merged.nose = props.nose
  if (props.lineWeight !== undefined)
    merged.lineWeight = props.lineWeight
  return merged
})

provide(AORA_BOT_APPEARANCE_KEY, value)
</script>

<template>
  <slot />
</template>
