<script setup lang="ts">
import { useStyle } from '@oiij/css-render'
import { cName, glassMenuCssr } from './glass-menu.cssr'

defineOptions({ name: 'GlassMenuSeparator' })

const props = withDefaults(defineProps<{
  /** 出场队列里的位置，从 0 开始 */
  index?: number
}>(), {})

useStyle(cName, glassMenuCssr())
</script>

<template>
  <div
    role="separator"
    data-glass-item
    class="lg-menu__separator"
    :style="props.index === undefined ? undefined : { '--glass-i': props.index }"
  />
</template>
