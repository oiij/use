<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { cName, glassMenuCssr } from './glass-menu.cssr'

defineOptions({ name: 'GlassMenuLabel' })

defineSlots<{
  /** 分组标题 */
  default?: () => VNodeChild
}>()

useStyle(cName, glassMenuCssr())
</script>

<template>
  <div class="lg-menu__label">
    <slot />
  </div>
</template>
