<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { computed, provide, ref } from 'vue'
import { glassMenuRadioKey } from './context'
import { cName, glassMenuCssr } from './glass-menu.cssr'

defineOptions({ name: 'GlassMenuRadioGroup' })

const props = withDefaults(defineProps<{
  /** 非受控时的初始值 */
  defaultValue?: string
  /** 禁用组内所有选项 */
  disabled?: boolean
}>(), {
  disabled: false,
})

const emit = defineEmits<{
  /** 选中值变化后 */
  change: [value: string]
  /** 选中值变化后（与 v-model:value 同步） */
  updateValue: [value: string]
}>()

defineSlots<{
  /** 组内选项 */
  default?: () => VNodeChild
}>()

useStyle(cName, glassMenuCssr())

const model = defineModel<string>('value')
const inner = ref(props.defaultValue ?? null)
const value = computed(() => model.value ?? inner.value)

provide(glassMenuRadioKey, {
  value: () => value.value,
  disabled: () => props.disabled,
  select: (next) => {
    inner.value = next
    model.value = next
    emit('updateValue', next)
    emit('change', next)
  },
})
</script>

<template>
  <div role="group" class="lg-menu__group">
    <slot />
  </div>
</template>
