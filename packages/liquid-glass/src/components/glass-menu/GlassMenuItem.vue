<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { inject } from 'vue'
import { glassPopupListKey } from '../glass-popup/list-context'
import { cName, glassMenuCssr } from './glass-menu.cssr'

defineOptions({ name: 'GlassMenuItem' })

const props = withDefaults(defineProps<{
  /** 出场队列里的位置，从 0 开始；不传时与第一项同时出现 */
  index?: number
  /** 危险操作，用红色显示 */
  destructive?: boolean
  /** 禁用该项 */
  disabled?: boolean
  /** 快捷键文字，显示在行尾 */
  shortcut?: string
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

useStyle(cName, glassMenuCssr())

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
    class="lg-popup__item lg-menu__row"
    :class="{ 'lg-menu__row--destructive': destructive }"
    :style="index === undefined ? undefined : { '--glass-i': index }"
    :disabled="disabled"
    :data-disabled="disabled ? '' : undefined"
    @click="onClick"
  >
    <slot />
    <span v-if="shortcut" class="lg-menu__shortcut" aria-hidden="true">{{ shortcut }}</span>
  </button>
</template>
