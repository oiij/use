<script setup lang="ts">
import type { CharacterState } from '@aora-bot/engine'
import type { CharacterProps } from '../../types/character'
import { haloBackground, renderAvatarDataUrl, stateForEmotion } from '@aora-bot/engine'
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useAoraCharacterStyle } from '../../styles/character'
import { agentColor, agentFace, agentNose, agentShape, CHARACTER_SIZES, hasPicture, isGroup } from '../../utils/character/identity'
import Badge from '../badge/Badge.vue'
import AoraBot from '../core/AoraBot.vue'
import CharacterGroup from './CharacterGroup.vue'

defineOptions({
  name: 'Character',
})

const {
  agent,
  size = 'md',
  sizePx,
  fillPx,
  face: faceProp,
  nose: noseProp,
  lineWeight,
  state: stateProp,
  emotionId,
  isMorphingShape = false,
  still = false,
  halo = false,
  badge,
} = defineProps<CharacterProps>()

useAoraCharacterStyle()

const isClient = typeof window !== 'undefined' && typeof document !== 'undefined'

const SETTLE_MS = 1400

const px = computed(() => sizePx ?? CHARACTER_SIZES[size])
const fill = computed(() => fillPx ?? px.value)
const color = computed(() => agentColor(agent))
const shape = computed(() => agentShape(agent))
const resolvedFace = computed(() => faceProp ?? agentFace(agent))
const resolvedNose = computed(() => {
  if (noseProp !== undefined)
    return noseProp
  return agentNose({ ...agent, face: resolvedFace.value })
})

const wanted = computed<CharacterState>(() =>
  stateProp ?? (emotionId != null ? stateForEmotion(emotionId) : 'idle'),
)

const settled = ref<CharacterState>(wanted.value)
let timer: ReturnType<typeof setTimeout> | undefined

function clearTimer(): void {
  if (timer === undefined)
    return
  clearTimeout(timer)
  timer = undefined
}

watch([wanted, () => isMorphingShape], ([next, morphing]) => {
  if (!isClient || !morphing) {
    clearTimer()
    settled.value = next
    return
  }
  clearTimer()
  timer = setTimeout(() => {
    settled.value = next
    timer = undefined
  }, SETTLE_MS)
}, { flush: 'post' })

onScopeDispose(clearTimer)

const state = computed<CharacterState>(() =>
  isMorphingShape && isClient ? settled.value : wanted.value,
)

const stillSrc = computed(() =>
  renderAvatarDataUrl(agent.id, {
    shape: shape.value,
    color: color.value,
    face: resolvedFace.value,
    nose: resolvedNose.value,
    state: state.value,
    lineWeight,
  }),
)

const rootClass = computed(() => [
  'aora-character',
  hasPicture(agent) && 'aora-character-picture',
  isGroup(agent) && 'aora-character-group',
])

const wrapperStyle = computed(() => ({
  'width': `${px.value}px`,
  'height': `${px.value}px`,
  '--aora-character-fill': `${fill.value}px`,
  ...(halo ? { background: haloBackground(color.value) } : null),
}))
</script>

<template>
  <span
    :class="rootClass"
    :style="wrapperStyle"
  >
    <img
      v-if="hasPicture(agent)"
      :src="agent.pictureUrl"
      :alt="agent.name ?? ''"
      :width="px"
      :height="px"
    >
    <CharacterGroup
      v-else-if="isGroup(agent)"
      :members="agent.members ?? []"
      :size-px="fill"
      :face="faceProp"
      :nose="noseProp"
      :line-weight="lineWeight"
    />
    <img
      v-else-if="still"
      :src="stillSrc"
      :alt="agent.name ?? ''"
      :width="fill"
      :height="fill"
    >
    <AoraBot
      v-else
      :shape="shape"
      :color="color"
      :face="resolvedFace"
      :nose="resolvedNose"
      :line-weight="lineWeight"
      :state="state"
      :size-px="fill"
    />
    <Badge
      v-if="badge"
      v-bind="badge"
      class="aora-character-badge"
    />
  </span>
</template>
