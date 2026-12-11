<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { cName, glassMenuCssr } from './glass-menu.cssr'

defineOptions({ name: 'GlassMenuShortcut' })

defineSlots<{
  /** 快捷键文字 */
  default?: () => VNodeChild
}>()

useStyle(cName, glassMenuCssr())
</script>

<template>
  <span class="lg-menu__shortcut" aria-hidden="true">
    <slot />
  </span>
</template>
