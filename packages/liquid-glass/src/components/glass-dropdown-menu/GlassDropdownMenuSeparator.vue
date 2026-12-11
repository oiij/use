<script setup lang="ts">
import { useStyle } from '@oiij/css-render'
import { cName, glassDropdownMenuCssr } from './glass-dropdown-menu.cssr'

defineOptions({ name: 'GlassDropdownMenuSeparator' })

const props = withDefaults(defineProps<{
  /** 出场队列里的位置，从 0 开始 */
  index?: number
}>(), {})

useStyle(cName, glassDropdownMenuCssr())
</script>

<template>
  <div
    role="separator"
    data-glass-item
    class="lg-dropdown__separator"
    :style="props.index === undefined ? undefined : { '--glass-i': props.index }"
  />
</template>
