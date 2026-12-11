<script setup lang="ts">
import { useStyle } from '@oiij/css-render'
import { computed } from 'vue'
import { cName, glassPopupCssr } from './glass-popup.cssr'

defineOptions({ name: 'GlassPopupText' })

const props = withDefaults(defineProps<{
  /** 要显示的文字；玻璃收回后逐字回来 */
  text: string
  /** 开始前额外等待的时间（秒），默认 0 */
  delay?: number
}>(), {
  delay: 0,
})

useStyle(cName, glassPopupCssr())

const chars = computed(() => Array.from(props.text))
</script>

<template>
  <span class="lg-popup__text">
    <span class="lg-popup__sr">{{ text }}</span>
    <span aria-hidden="true" :style="{ '--glass-at': `${delay}s` }">
      <span
        v-for="(char, index) in chars"
        :key="index"
        data-glass-char
        :style="{ '--glass-c': index }"
      >{{ char }}</span>
    </span>
  </span>
</template>
