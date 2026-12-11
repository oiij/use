<script setup lang='ts'>
import type { InputInst, InputProps } from 'naive-ui'
import type { ClassStyle } from '../_utils/types'
import { NInput } from 'naive-ui'
import { nextTick, ref, useTemplateRef, watch } from 'vue'

const { trigger = 'click', inputProps } = defineProps<{
  trigger?: 'click' | 'dblclick'
  inputProps?: InputProps & ClassStyle
}>()
const emit = defineEmits<{
  (e: 'trigger'): void
  (e: 'updateValue', val: string | number | undefined): void
}>()
const value = defineModel<string | number>('value')
const showInput = ref(false)
const inputRef = useTemplateRef<InputInst>('input-ref')
const inputValue = ref(value.value)
watch(value, (v) => {
  if (!showInput.value)
    inputValue.value = v
})
function onTrigger() {
  if (showInput.value)
    return
  inputValue.value = value.value
  showInput.value = true
  emit('trigger')
  nextTick(() => {
    inputRef.value?.focus()
  })
}
function onUpdateValue(val: string | number) {
  inputValue.value = val
}
function hideInput() {
  showInput.value = false
}
function onEmit() {
  hideInput()
  value.value = inputValue.value
  emit('updateValue', inputValue.value)
}
</script>

<template>
  <div @click="trigger === 'click' && onTrigger()" @dblclick="trigger === 'dblclick' && onTrigger()">
    <slot v-if="showInput" name="input" v-bind="{ onUpdateValue, hideInput, onEmit, inputValue }">
      <NInput
        ref="input-ref"
        :value="typeof inputValue === 'string' ? inputValue : inputValue?.toString()"
        v-bind="inputProps"
        @update:value="onUpdateValue"
        @blur="onEmit"
      />
    </slot>
    <slot v-else name="default" v-bind="{ value: inputValue }">
      {{ inputValue }}
    </slot>
  </div>
</template>

<style scoped>

</style>
