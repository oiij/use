<script setup lang="ts">
import { computed } from 'vue'
import { useToast } from './toast-context'

defineOptions({ name: 'GlassToastTitle' })

/** 提示的标题（一行 div）；不给插槽就写 `item.title`。与描述一起放进一列里。 */
const { item } = useToast()
const text = computed(() => item.value.title)
</script>

<template>
  <div class="lg-toast__title">
    <slot>{{ text }}</slot>
  </div>
</template>
