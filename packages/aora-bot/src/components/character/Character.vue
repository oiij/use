<script setup lang="ts">
import type { CharacterState } from '@aora-bot/engine'
import type { CharacterProps } from './types'
import { haloBackground, stateForEmotion } from '@aora-bot/engine'
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useAoraBotAppearance } from '../../composables/use-aora-bot-appearance'
import AoraBot from '../aora-bot/AoraBot.vue'
import Badge from '../badge/Badge.vue'
import { useAoraCharacterStyle } from './character.cssr'
import CharacterGroup from './CharacterGroup.vue'
import { groupMetricsForPx, layoutCharacterGroup, participantsFromMembers } from './group'
import { agentColor, agentFace, agentNose, agentShape, CHARACTER_SIZES, hasPicture, isGroup } from './identity'
import { stillDataUrl } from './still'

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
  label: labelProp,
} = defineProps<CharacterProps>()

useAoraCharacterStyle()

// 静态图与群组自己画 SVG，不会经过 `AoraBot` 的选项解析，
// 因此需要显式读取子树的外观默认值，否则会与旁边的动画角色画成两种风格。
const appearance = useAoraBotAppearance()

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

const stillSrc = computed(() => stillDataUrl({
  shape: shape.value,
  color: color.value,
  face: resolvedFace.value,
  nose: resolvedNose.value,
  state: state.value,
  lineWeight: lineWeight ?? appearance.value.lineWeight,
  style: appearance.value.styleId,
  variant: appearance.value.variant,
  styleOptions: appearance.value.styleOptions,
}))

const rootClass = computed(() => [
  'aora-character',
  hasPicture(agent) && 'aora-character-picture',
  isGroup(agent) && 'aora-character-group',
])

// 群组比单角色宽，占位尺寸要跟着群组布局走，否则会画出边界压住邻居。
const box = computed(() => {
  if (!isGroup(agent))
    return { width: px.value, height: px.value }

  const band = groupMetricsForPx(fill.value)
  const participants = participantsFromMembers(agent.members ?? [], band.maxVisible)
  const width = layoutCharacterGroup(participants.visible.length, fill.value, {
    overlap: band.overlap,
    withOverflow: participants.hidden > 0,
  }).width
  return { width, height: fill.value }
})

// 角色比圆形更大时才需要裁剪；常态下形状本身（猫耳、星角）会超出内切圆，
// 一律按圆裁剪会把轮廓削掉。
const oversize = computed(() => fill.value > px.value)

const wrapperStyle = computed(() => ({
  'width': `${box.value.width}px`,
  'height': `${box.value.height}px`,
  '--aora-character-fill': `${fill.value}px`,
  // 群组是一排圆盘，没有单一圆心，色晕会画成方块，因此只对单角色生效。
  ...(halo && !isGroup(agent) ? { background: haloBackground(color.value) } : null),
}))

// 可访问名称只落在"视觉主体"上：单角色读名字，群组由 `CharacterGroup` 统一朗读，
// 否则会出现两个嵌套的 `role="img"`，辅助技术只会念到外层。
const singleLabel = computed(() => labelProp ?? (agent.name?.trim() || undefined))

const groupLabel = computed(() => {
  if (labelProp)
    return labelProp
  const name = agent.name?.trim()
  if (!name)
    return undefined
  return `${name}，${agent.members?.length ?? 0} 位成员`
})
</script>

<template>
  <span
    :class="rootClass"
    :style="wrapperStyle"
  >
    <span
      class="aora-character__media"
      :class="{ 'aora-character__media--clip': oversize }"
      :role="!isGroup(agent) && singleLabel ? 'img' : undefined"
      :aria-label="!isGroup(agent) ? singleLabel : undefined"
      :aria-hidden="!isGroup(agent) && !singleLabel ? 'true' : undefined"
    >
      <img
        v-if="hasPicture(agent)"
        :src="agent.pictureUrl"
        alt=""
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
        :label="groupLabel"
      />
      <img
        v-else-if="still"
        :src="stillSrc || undefined"
        alt=""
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
        auto-pause
      />
    </span>
    <Badge
      v-if="badge"
      v-bind="badge"
      class="aora-character-badge"
    />
  </span>
</template>
