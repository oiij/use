<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { BadgeProps, StatusTone } from '../../types/badge'
import { computed } from 'vue'
import { useAoraBadgeStyle } from '../../styles/badge'
import { BADGE_MAX } from '../../types/badge'

defineOptions({
  name: 'Badge',
})

const {
  value,
  max = BADGE_MAX,
  dot = false,
  show = true,
  tone,
  color,
  processing = false,
  ring,
  offset,
  label,
} = defineProps<BadgeProps>()

useAoraBadgeStyle()

const RINGED = new Set<StatusTone>(['working', 'attention'])

const hasValue = computed(() => {
  if (dot || value === null || value === undefined || value === '')
    return false
  if (typeof value === 'number')
    return value > 0
  const parsed = Number(value)
  return Number.isNaN(parsed) ? true : parsed > 0
})

const statusMode = computed(() => !hasValue.value && (tone !== undefined || dot))
const visible = computed(() => show && (hasValue.value || statusMode.value))
const ringed = computed(() => ring ?? (tone !== undefined && RINGED.has(tone)))

const display = computed(() => {
  if (!hasValue.value)
    return ''
  if (typeof value === 'number')
    return value > max ? `${max}+` : String(value)
  const parsed = Number(value)
  return !Number.isNaN(parsed) && parsed > max ? `${max}+` : String(value)
})

const ariaLabel = computed(() => {
  if (label)
    return label
  return hasValue.value ? `${value} 条未读消息` : undefined
})

const classes = computed(() => [
  'aora-badge',
  statusMode.value && 'aora-badge-dot',
  processing && 'aora-badge-pulse',
  statusMode.value && ringed.value && 'aora-badge-ring',
])

function toCss(value: string | number): string {
  return typeof value === 'number' ? `${value}px` : value
}

const rootStyle = computed<CSSProperties>(() => {
  const style: Record<string, string> = {}
  if (color)
    style['--aora-badge-ink'] = color
  if (offset)
    style.transform = `translate(${toCss(offset[0])}, ${toCss(offset[1])})`
  return style as CSSProperties
})
</script>

<template>
  <span
    v-if="visible"
    :class="classes"
    :data-tone="tone"
    :role="ariaLabel ? 'img' : undefined"
    :aria-label="ariaLabel"
    :aria-hidden="ariaLabel ? undefined : 'true'"
    :style="rootStyle"
  >
    {{ statusMode ? '' : display }}
  </span>
</template>
