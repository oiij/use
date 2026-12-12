<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { computed, onMounted, onUpdated, ref } from 'vue'
import { cName, glassDialogCssr } from './glass-dialog.cssr'

defineOptions({ name: 'GlassDialogFooter' })

const props = withDefaults(defineProps<{
  /** 竖排堆叠：不传时按直接子元素数量决定（三个及以上堆叠） */
  stack?: boolean
}>(), {
  stack: undefined,
})

defineSlots<{
  /** 操作按钮 */
  default?: () => VNodeChild
}>()

useStyle(cName, glassDialogCssr())

const el = ref<HTMLDivElement | null>(null)
const count = ref(0)

function measure() {
  const next = el.value?.children.length ?? 0
  if (next !== count.value)
    count.value = next
}

onMounted(measure)
onUpdated(measure)

const stacked = computed(() => props.stack ?? count.value > 2)
</script>

<template>
  <div
    ref="el"
    class="lg-dialog__footer"
    :class="{ 'lg-dialog__footer--stacked': stacked }"
  >
    <slot />
  </div>
</template>
