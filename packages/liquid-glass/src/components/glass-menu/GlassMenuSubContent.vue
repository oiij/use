<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { computed, inject, nextTick, ref, watch, watchEffect } from 'vue'
import GlassCard from '../glass-card/GlassCard.vue'
import GlassPopupList from '../glass-popup/GlassPopupList.vue'
import { glassPopupListKey } from '../glass-popup/list-context'
import { SURFACE_CARD } from '../glass-popup/popup-morph'
import { usePopupPosition } from '../glass-popup/popup-position'
import { glassMenuSubKey } from './context'
import { cName, glassMenuCssr } from './glass-menu.cssr'

defineOptions({ name: 'GlassMenuSubContent' })

defineSlots<{
  /** 子菜单内容；`close()` 关闭整个菜单 */
  default?: (props: { close?: () => void }) => VNodeChild
}>()

useStyle(cName, glassMenuCssr())

const sub = inject(glassMenuSubKey, null)
const list = inject(glassPopupListKey, null)

const anchor = ref<HTMLElement | null>(null)
const cardEl = ref<HTMLElement | null>(null)

watchEffect(() => {
  anchor.value = sub?.trigger.value ?? null
})

const visible = computed(() => sub?.open.value === true)

const position = usePopupPosition({
  anchor,
  content: cardEl,
  side: () => 'right',
  align: () => 'start',
  sideOffset: () => 6,
  over: () => undefined,
})

watch(visible, async (value) => {
  if (!value)
    return
  await nextTick()
  position.update()
})

function cancelHide() {
  sub?.cancelHide()
}

function hideSoon() {
  sub?.hideSoon()
}

function onKeydown(event: KeyboardEvent) {
  if (!sub || event.key !== 'ArrowLeft')
    return
  event.preventDefault()
  sub.open.value = false
  sub.trigger.value?.focus()
}
</script>

<template>
  <div
    v-if="visible"
    ref="cardEl"
    class="lg-menu__subcard"
    :style="{ left: `${position.x.value}px`, top: `${position.y.value}px` }"
    @pointerenter="cancelHide"
    @pointerleave="hideSoon"
    @keydown="onKeydown"
  >
    <GlassCard
      class="lg-menu__subbody"
      :tint="SURFACE_CARD.tint"
      :blur="SURFACE_CARD.blur"
      :optics="SURFACE_CARD.optics"
      data-glass-skip
    >
      <GlassPopupList role="menu" :close="list?.close" :focus-first="false">
        <slot :close="list?.close" />
      </GlassPopupList>
    </GlassCard>
  </div>
</template>
