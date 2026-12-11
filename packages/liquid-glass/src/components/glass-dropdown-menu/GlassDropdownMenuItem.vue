<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { inject } from 'vue'
import { glassPopupListKey } from '../glass-popup/list-context'
import { cName, glassDropdownMenuCssr } from './glass-dropdown-menu.cssr'

defineOptions({ name: 'GlassDropdownMenuItem' })

const props = withDefaults(defineProps<{
  /** 出场队列里的位置，从 0 开始；不传时与第一项同时出现 */
  index?: number
  /** 危险操作，用红色显示 */
  destructive?: boolean
  /** 禁用该项 */
  disabled?: boolean
  /** 点击后保持菜单展开 */
  keepOpen?: boolean
}>(), {
  destructive: false,
  disabled: false,
  keepOpen: false,
})

defineSlots<{
  /** 条目内容 */
  default?: () => VNodeChild
}>()

useStyle(cName, glassDropdownMenuCssr())

const list = inject(glassPopupListKey, null)

function onClick() {
  if (props.disabled || props.keepOpen)
    return
  list?.close?.()
}
</script>

<template>
  <button
    type="button"
    role="menuitem"
    class="lg-popup__item lg-dropdown__item"
    :class="{ 'lg-dropdown__item--destructive': destructive }"
    :style="index === undefined ? undefined : { '--glass-i': index }"
    :disabled="disabled"
    :data-disabled="disabled ? '' : undefined"
    @click="onClick"
  >
    <slot />
  </button>
</template>
