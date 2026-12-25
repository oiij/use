<script setup lang="ts">
import type { ShapeId } from '@aora-bot/engine'
import type { CSSProperties } from 'vue'
import type { CharacterGroupProps } from './types'
import { shapeMaskImage } from '@aora-bot/engine'
import { computed } from 'vue'
import { useAoraBotAppearance } from '../../composables/use-aora-bot-appearance'
import Badge from '../badge/Badge.vue'
import { useAoraCharacterStyle } from './character.cssr'
import { groupMetricsForPx, layoutCharacterGroup, participantsFromMembers } from './group'
import { agentColor, agentFace, agentNose, agentShape } from './identity'
import { stillDataUrl } from './still'

defineOptions({
  name: 'CharacterGroup',
})

const props = withDefaults(defineProps<CharacterGroupProps>(), {
  sizePx: 32,
  showOverflow: true,
})

useAoraCharacterStyle()

// 群组成员画的是静态图，与旁边动画角色共用子树的外观默认值才能风格一致。
const appearance = useAoraBotAppearance()

// “+N” 位置画的是圆形圆盘，挖洞要用圆形，而不是最后一张脸的形状。
const GROUP_OVERFLOW_SHAPE: ShapeId = 'circle'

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

// 整个群组朗读成一句话：逐个圆盘的 `alt` 会把“Ada、Lin、Kai、+2 更多”念成四段，
// 既没有“这是个群组”的信息，也听不出还剩几位。
const ariaLabel = computed(() => {
  if (props.label)
    return props.label
  const total = props.members.length
  const hidden = participants.value.hidden
  return hidden > 0 ? `${total} 位成员，另有 ${hidden} 位未显示` : `${total} 位成员`
})

const overflowStyle = computed<CSSProperties>(() => ({
  left: `${step.value * participants.value.visible.length}px`,
  width: `${props.sizePx}px`,
  height: `${props.sizePx}px`,
  // 字号跟随圆盘尺寸，否则 16px 的圆盘里会溢出、56px 上又偏小。
  fontSize: `${Math.max(9, Math.round(props.sizePx * 0.34))}px`,
}))

const items = computed(() => {
  const visible = participants.value.visible
  return visible.map((member, index) => {
    const next = visible[index + 1]
    // 被下一张脸遮住时挖下一张自己的形状；被 “+N” 遮住时它一定是圆盘，
    // 不能拿最后一张脸的形状去挖。
    const cutShape: ShapeId | undefined = next
      ? agentShape(next)
      : withOverflow.value
        ? GROUP_OVERFLOW_SHAPE
        : undefined
    const style: CSSProperties = {
      left: `${layout.value.offsets[index]}px`,
      width: `${props.sizePx}px`,
      height: `${props.sizePx}px`,
      zIndex: visible.length - index,
    }
    if (cutShape)
      Object.assign(style, holeMask(cutShape, props.sizePx, step.value))
    return {
      member,
      style,
      src: stillDataUrl({
        shape: agentShape(member),
        color: agentColor(member),
        face: props.face ?? agentFace(member),
        nose: props.nose !== undefined
          ? props.nose
          : agentNose({ ...member, face: props.face ?? agentFace(member) }),
        lineWeight: props.lineWeight ?? appearance.value.lineWeight,
        style: appearance.value.styleId,
        variant: appearance.value.variant,
        styleOptions: appearance.value.styleOptions,
      }),
    }
  })
})

function holeMask(shape: ShapeId, sizePx: number, stepPx: number): CSSProperties {
  const mask = shapeMaskImage({ shape, sizePx, inflatePx: 8 })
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
    role="img"
    :aria-label="ariaLabel"
    :style="rootStyle"
  >
    <span
      v-for="item in items"
      :key="item.member.id"
      class="aora-character-group-item"
      :style="item.style"
      aria-hidden="true"
    >
      <img
        :src="item.src"
        alt=""
        :width="sizePx"
        :height="sizePx"
      >
    </span>
    <span
      v-if="withOverflow"
      class="aora-character-group-overflow"
      aria-hidden="true"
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
