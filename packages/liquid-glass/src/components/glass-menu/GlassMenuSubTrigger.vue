<script setup lang="ts">
import type { ComponentPublicInstance, VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { computed, inject } from 'vue'
import { glassMenuSubKey } from './context'
import { cName, glassMenuCssr } from './glass-menu.cssr'

defineOptions({ name: 'GlassMenuSubTrigger' })

const props = withDefaults(defineProps<{
  /** 出场队列里的位置，从 0 开始 */
  index?: number
  /** 禁用该项 */
  disabled?: boolean
}>(), {
  disabled: false,
})

defineSlots<{
  /** 行内容 */
  default?: () => VNodeChild
}>()

useStyle(cName, glassMenuCssr())

const sub = inject(glassMenuSubKey, null)
const expanded = computed(() => sub?.open.value === true)

function setTrigger(el: Element | ComponentPublicInstance | null) {
  if (sub)
    sub.trigger.value = el as HTMLElement | null
}

function onPointerEnter() {
  if (!props.disabled)
    sub?.show()
}

function onPointerLeave() {
  sub?.hideSoon()
}

function onClick() {
  if (props.disabled)
    return
  // 悬停已经展开时，点击保持展开；触屏没有悬停，点击即展开
  sub?.show()
}
</script>

<template>
  <button
    :ref="setTrigger"
    type="button"
    role="menuitem"
    class="lg-popup__item lg-menu__row lg-menu__subtrigger"
    :style="index === undefined ? undefined : { '--glass-i': index }"
    aria-haspopup="menu"
    :aria-expanded="expanded"
    :disabled="disabled"
    :data-disabled="disabled ? '' : undefined"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @click="onClick"
  >
    <slot />
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="lg-menu__chevron"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  </button>
</template>
