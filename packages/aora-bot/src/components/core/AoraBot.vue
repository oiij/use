<script setup lang="ts">
import type { CharacterState } from '@aora-bot/engine'
import type { AoraBotEmits, AoraBotInstance, AoraBotProps } from '../../types/core'
import { useTemplateRef } from 'vue'
import { useAoraBot } from '../../composables/use-aora-bot'

defineOptions({
  name: 'AoraBot',
})

const props = defineProps<AoraBotProps>()
const emit = defineEmits<AoraBotEmits>()

const host = useTemplateRef<HTMLSpanElement>('host')

const {
  controller,
  ready,
  themesReady,
  element,
  state,
  style,
  spin,
  bounce,
  burst,
  pause,
  resume,
  settle,
} = useAoraBot(host, () => ({
  ...props,
  onSettle: (from: CharacterState, to: CharacterState) => emit('settle', from, to),
}))

defineExpose<AoraBotInstance>({
  get controller() {
    return controller.value
  },
  get ready() {
    return ready.value
  },
  get themesReady() {
    return themesReady.value
  },
  get element() {
    return element.value
  },
  get state() {
    return state.value
  },
  get style() {
    return style.value
  },
  spin,
  bounce,
  burst,
  pause,
  resume,
  settle,
})
</script>

<template>
  <span
    ref="host"
    class="aora-bot"
    :style="style"
    :data-state="state"
  />
</template>
