<script setup lang="ts">
import { computed } from 'vue'
import { useToast } from './toast-context'

defineOptions({ name: 'GlassToastDescription' })

/** 标题下面那一行；不给插槽就写 `item.description`，没有就整行不画。 */
const { item } = useToast()
const text = computed(() => item.value.description)
</script>

<template>
  <div v-if="$slots.default || text" class="lg-toast__desc">
    <slot>{{ text }}</slot>
  </div>
</template>
