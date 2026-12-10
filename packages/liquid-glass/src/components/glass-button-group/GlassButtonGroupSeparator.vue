<script setup lang="ts">
import { computed, inject } from 'vue'
import { glassButtonGroupKey } from './context'

defineOptions({ name: 'GlassButtonGroupSeparator' })

const group = inject(glassButtonGroupKey, null)
const size = computed(() => group?.size ?? 'md')
const vertical = computed(() => group?.orientation === 'vertical')
</script>

<template>
  <span
    role="separator"
    :aria-orientation="vertical ? 'horizontal' : 'vertical'"
    class="lg-group-sep"
    :class="[
      `lg-group-sep--${size}`,
      vertical ? 'lg-group-sep--vertical' : 'lg-group-sep--horizontal',
    ]"
  />
</template>
