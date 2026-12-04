<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { CharacterGroupProps } from '../../types/character'
import type { AgentLike } from '../../utils/character/identity'
import { renderAvatarDataUrl, shapeMaskImage } from '@aora-bot/engine'
import { computed } from 'vue'
import { useAoraCharacterStyle } from '../../styles/character'
import { groupMetricsForPx, layoutCharacterGroup, participantsFromMembers } from '../../utils/character/group'
import { agentColor, agentFace, agentNose, agentShape } from '../../utils/character/identity'
import Badge from '../badge/Badge.vue'

defineOptions({
  name: 'CharacterGroup',
})

const props = withDefaults(defineProps<CharacterGroupProps>(), {
  sizePx: 32,
  showOverflow: true,
})

useAoraCharacterStyle()

const band = computed(() => groupMetricsForPx(props.sizePx))
const participants = computed(() =>
  participantsFromMembers(props.members, props.maxVisible ?? band.value.maxVisible),
)
const withOverflow = computed(() => participants.value.hidden > 0 && props.showOverflow)
const layout = computed(() =>
  layoutCharacterGroup(participants.value.visible.length, props.sizePx, {
    overlap: props.overlap ?? band.value.overlap,
    withOverflow: withOverflow.value,
  }),
)
const step = computed(() => props.sizePx * (1 - layout.value.overlap))

const rootStyle = computed<CSSProperties>(() => ({
  width: `${layout.value.width}px`,
  height: `${props.sizePx}px`,
}))

const overflowStyle = computed<CSSProperties>(() => ({
  left: `${step.value * participants.value.visible.length}px`,
  width: `${props.sizePx}px`,
  height: `${props.sizePx}px`,
}))

const items = computed(() => {
  const visible = participants.value.visible
  return visible.map((member, index) => {
    const next = visible[index + 1]
    const cut = next ?? (withOverflow.value ? member : undefined)
    const style: CSSProperties = {
      left: `${layout.value.offsets[index]}px`,
      width: `${props.sizePx}px`,
      height: `${props.sizePx}px`,
      zIndex: visible.length - index,
    }
    if (cut)
      Object.assign(style, holeMask(cut, props.sizePx, step.value))
    return {
      member,
      style,
      src: renderAvatarDataUrl(member.id, {
        shape: agentShape(member),
        color: agentColor(member),
        face: props.face ?? agentFace(member),
        nose: props.nose !== undefined ? props.nose : agentNose(props.face ? { ...member, face: props.face } : member),
        lineWeight: props.lineWeight,
      }),
    }
  })
})

function holeMask(next: AgentLike, sizePx: number, stepPx: number): CSSProperties {
  const mask = shapeMaskImage({ shape: agentShape(next), sizePx, inflatePx: 8 })
  return {
    maskImage: `linear-gradient(#000, #000), ${mask}`,
    maskPosition: `0 0, ${stepPx}px 0`,
    maskSize: `${sizePx}px ${sizePx}px, ${sizePx}px ${sizePx}px`,
    maskRepeat: 'no-repeat, no-repeat',
    maskComposite: 'exclude',
    WebkitMaskImage: `linear-gradient(#000, #000), ${mask}`,
    WebkitMaskPosition: `0 0, ${stepPx}px 0`,
    WebkitMaskSize: `${sizePx}px ${sizePx}px, ${sizePx}px ${sizePx}px`,
    WebkitMaskRepeat: 'no-repeat, no-repeat',
    WebkitMaskComposite: 'xor',
  }
}
</script>

<template>
  <span
    class="aora-character-group"
    :style="rootStyle"
  >
    <span
      v-for="item in items"
      :key="item.member.id"
      class="aora-character-group-item"
      :style="item.style"
    >
      <img
        :src="item.src"
        :alt="item.member.name ?? ''"
        :width="sizePx"
        :height="sizePx"
      >
    </span>
    <span
      v-if="withOverflow"
      class="aora-character-group-overflow"
      role="img"
      :aria-label="`${participants.hidden} 更多`"
      :style="overflowStyle"
    >
      +{{ participants.hidden }}
    </span>
    <Badge
      v-if="props.badge"
      v-bind="props.badge"
      class="aora-character-badge"
    />
  </span>
</template>
