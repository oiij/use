<script setup lang='ts'>
import type { InputInst } from 'naive-ui'
import type { SearchInputProps } from './index'
import { useStyle } from '@oiij/css-render'
import { useTimeoutFn } from '@vueuse/core'
import { NButton, NInput, NInputGroup } from 'naive-ui'
import { computed, ref, useTemplateRef, watch } from 'vue'
import MageSearch from '../icons/MageSearch.vue'
import { cName, searchInputCssr } from './search-input.cssr'

const { value, type, placeholder = 'Type A Search', autoTrigger = true, searchButton = false, inputProps, buttonProps, loading } = defineProps<SearchInputProps>()

const emit = defineEmits<{
  (e: 'update:value', v: typeof value): void
  (e: 'updateValue', v: typeof value): void
}>()
useStyle(cName, searchInputCssr())
const inputRef = useTemplateRef<InputInst>('input-ref')
const _value = ref(value ?? null)
const _searchButtonType = computed<'text' | 'icon'>(() => typeof searchButton === 'string' ? searchButton : 'text')
function emitValue(v: typeof value) {
  emit('update:value', v)
  emit('updateValue', v)
}
// immediate: false 必须显式传：VueUse 的 useTimeoutFn 默认在 setup 期就启动计时，
// 那会让组件挂载 500ms 后凭空派发一次 update:value
const { start: startAutoEmit, stop: stopAutoEmit } = useTimeoutFn(() => {
  // 计时期间父级已回写成同一个值时不重复派发
  if (_value.value === (value ?? null))
    return
  emitValue(_value.value)
}, typeof autoTrigger === 'number' ? autoTrigger : 500, { immediate: false })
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
            <MageSearch :class="`${cName}__icon`" />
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
