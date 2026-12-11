<script setup lang='ts'>
import type { InputInst } from 'naive-ui'
import type { SearchInputProps } from './index'
import { useTimeoutFn } from '@vueuse/core'
import { NButton, NInput, NInputGroup } from 'naive-ui'
import { computed, ref, useTemplateRef, watch } from 'vue'
import MageSearch from '../icons/MageSearch.vue'

const { value, type, placeholder = 'Type A Search', autoTrigger = true, searchButton, inputProps, buttonProps, loading } = defineProps<SearchInputProps>()
const emit = defineEmits<{
  (e: 'update:value', v: typeof value): void
  (e: 'updateValue', v: typeof value): void
}>()
const inputRef = useTemplateRef<InputInst>('input-ref')
const _value = ref(value ?? null)
const _searchButtonType = computed<'text' | 'icon'>(() => typeof searchButton === 'string' ? searchButton : 'text')
function emitValue(v: typeof value) {
  emit('update:value', v)
  emit('updateValue', v)
}
const { start: startAutoEmit, stop: stopAutoEmit } = useTimeoutFn(() => {
  emitValue(_value.value)
}, typeof autoTrigger === 'number' ? autoTrigger : 500)
watch(() => value, (v) => {
  stopAutoEmit()
  _value.value = v ?? null
})
watch(_value, (v) => {
  if (autoTrigger === false || v === (value ?? null))
    return
  startAutoEmit()
})
watch(() => loading, (v, oldV) => {
  if (oldV && !v && _value.value)
    inputRef.value?.focus()
})
function handleClick() {
  stopAutoEmit()
  emitValue(_value.value)
}
function handleKeyDown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.isComposing)
    handleClick()
}
</script>

<template>
  <NInputGroup>
    <NInput
      ref="input-ref"
      v-model:value="_value"
      clearable
      :placeholder="placeholder"
      v-bind="inputProps"
      @keydown="handleKeyDown"
    >
      <template #prefix>
        <slot name="prefix">
          <slot name="prefix-icon">
            <MageSearch style="width: 18px;height:18px;" />
          </slot>
        </slot>
      </template>
    </NInput>
    <slot name="button" :value :loading>
      <NButton v-if="searchButton" :type="type" :loading="loading" v-bind="buttonProps" @click="handleClick">
        <template v-if="_searchButtonType === 'text'">
          搜索
        </template>
        <template v-if="_searchButtonType === 'icon'" #icon>
          <slot name="button-icon">
            <MageSearch />
          </slot>
        </template>
      </NButton>
    </slot>
  </NInputGroup>
</template>

<style scoped>

</style>
