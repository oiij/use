<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { cName, glassMenuCssr } from './glass-menu.cssr'

defineOptions({ name: 'GlassMenuGroup' })

defineSlots<{
  /** 组内内容 */
  default?: () => VNodeChild
}>()

useStyle(cName, glassMenuCssr())
</script>

<template>
  <div role="group" class="lg-menu__group">
    <slot />
  </div>
</template>
