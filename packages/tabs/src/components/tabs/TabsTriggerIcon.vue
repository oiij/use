<script setup lang="ts">
import type { TabsTriggerIconProps } from './types'
import { motion } from 'motion-v'
import { computed } from 'vue'
import { useTabsContext } from './context'
import { VNodeChildRender } from './render'

defineOptions({
  name: 'TabsTriggerIcon',
})

const { icon, active = false } = defineProps<TabsTriggerIconProps>()

const ctx = useTabsContext()

const SPRING = { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 } as const

const selectedOnly = computed(() => ctx.iconMode() === 'selected')
const initial = computed(() => selectedOnly.value ? { opacity: 0, scale: 0.6 } : false)
const animate = computed(() => selectedOnly.value ? { opacity: 1, scale: 1 } : undefined)
</script>

<template>
  <motion.span
    v-if="icon && (!selectedOnly || active)"
    class="o-tabs__icon"
    :initial="initial"
    :animate="animate"
    :transition="ctx.isReducedMotion() ? { duration: 0 } : SPRING"
  >
    <span
      v-if="typeof icon === 'string'"
      class="o-tabs__icon-inner"
      :class="icon"
    />
    <span
      v-else
      class="o-tabs__icon-inner"
    >
      <VNodeChildRender :content="icon" />
    </span>
  </motion.span>
</template>
