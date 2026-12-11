<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { computed, inject } from 'vue'
import { glassPopupListKey } from '../glass-popup/list-context'
import { glassMenuRadioKey } from './context'
import { cName, glassMenuCssr } from './glass-menu.cssr'

defineOptions({ name: 'GlassMenuRadioItem' })

const props = withDefaults(defineProps<{
  /** 该选项的值 */
  value: string
  /** 出场队列里的位置，从 0 开始 */
  index?: number
  /** 禁用该项 */
  disabled?: boolean
}>(), {
  disabled: false,
})

defineSlots<{
  /** 条目内容 */
  default?: () => VNodeChild
}>()

useStyle(cName, glassMenuCssr())

const group = inject(glassMenuRadioKey, null)
const list = inject(glassPopupListKey, null)

const checked = computed(() => group?.value() === props.value)
const isDisabled = computed(() => props.disabled || group?.disabled() === true)

function onClick() {
  if (isDisabled.value)
    return
  group?.select(props.value)
  list?.close?.()
}
</script>

<template>
  <button
    type="button"
    role="menuitemradio"
    class="lg-popup__item lg-menu__row"
    :style="index === undefined ? undefined : { '--glass-i': index }"
    :aria-checked="checked"
    :data-state="checked ? 'checked' : 'unchecked'"
    :disabled="isDisabled"
    :data-disabled="isDisabled ? '' : undefined"
    @click="onClick"
  >
    <slot />
    <span class="lg-menu__indicator" aria-hidden="true">
      <span v-if="checked" class="lg-menu__dot" />
    </span>
  </button>
</template>
