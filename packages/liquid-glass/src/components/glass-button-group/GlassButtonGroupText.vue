<script setup lang="ts">
import { computed, inject } from 'vue'
import { glassButtonGroupKey } from './context'

defineOptions({ name: 'GlassButtonGroupText' })

const group = inject(glassButtonGroupKey, null)
const size = computed(() => group?.size ?? 'md')
</script>

<template>
  <span class="lg-group-text" :class="`lg-group-text--${size}`">
    <slot />
  </span>
</template>
