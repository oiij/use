<script setup lang='ts'>
import type { InputInst } from 'naive-ui'
import type { CSSProperties } from 'vue'
import type { SenderProps } from './index'
import { useStyle } from '@oiij/css-render'
import { NButton, NInput, NSpin, useThemeVars } from 'naive-ui'
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import MageArrowUp from '../icons/MageArrowUp.vue'
import { cName, senderCssr } from './sender.cssr'

const {
  value = '',
  placeholder = '',
  submitType = 'enter',
  loading = false,
  disabled = false,
  maxLength,
  autosize = { minRows: 1, maxRows: 6 },
  inputProps,
  clearOnSubmit = true,
} = defineProps<SenderProps>()

const emit = defineEmits<{
  (e: 'update:value', v: string): void
  (e: 'updateValue', v: string): void
  (e: 'submit', v: string): void
  (e: 'cancel'): void
}>()

useStyle(cName, senderCssr())

const themeVars = useThemeVars()
const inputRef = useTemplateRef<InputInst>('input-ref')
const _value = ref(value)

const style = computed(() => {
  const vars = themeVars.value
  return {
    '--n-sender-bg': vars.baseColor,
    '--n-sender-border-color': vars.borderColor,
    '--n-sender-focus-border-color': vars.primaryColor,
    '--n-sender-disabled-bg': vars.actionColor,
  } as CSSProperties
})

const canSubmit = computed(() => !disabled && !loading && _value.value.trim() !== '')

watch(() => value, (v) => {
  // 只在内容真的变化时覆盖内部值，避免父级未回写时与内部状态来回抖动
  const next = v ?? ''
  if (next !== _value.value)
    _value.value = next
})

function handleUpdateValue(v: string) {
  _value.value = v
  emit('update:value', v)
  emit('updateValue', v)
}

function handleSubmit() {
  if (!canSubmit.value)
    return
  emit('submit', _value.value.trim())
  // clearOnSubmit 为 false 时把清空时机交给父级，内部值保持与用户输入一致
  if (clearOnSubmit)
    handleUpdateValue('')
  nextTick(() => inputRef.value?.focus())
}

function handleCancel() {
  emit('cancel')
}

function handleClick() {
  if (loading) {
    handleCancel()
    return
  }
  handleSubmit()
}

function handleKeydown(e: KeyboardEvent) {
  if (e.isComposing || e.key !== 'Enter')
    return
  const needShift = submitType === 'shiftEnter'
  if (needShift !== e.shiftKey)
    return
  e.preventDefault()
  handleSubmit()
}

/**
 * 聚焦输入框
 * @example
 * const senderRef = ref()
 * senderRef.value?.focus()
 * @returns 无返回值
 */
function focus(): void {
  inputRef.value?.focus()
}

/**
 * 使输入框失焦
 * @example
 * const senderRef = ref()
 * senderRef.value?.blur()
 * @returns 无返回值
 */
function blur(): void {
  inputRef.value?.blur()
}

defineExpose({ focus, blur })
</script>

<template>
  <div :class="[cName, { [`${cName}--disabled`]: disabled }]" :style="style">
    <NInput
      ref="input-ref"
      :class="`${cName}__input`"
      type="textarea"
      :value="_value"
      :placeholder="placeholder"
      :disabled="disabled"
      :maxlength="maxLength"
      :autosize="autosize"
      :resizable="false"
      :bordered="false"
      v-bind="inputProps"
      @update:value="handleUpdateValue"
      @keydown="handleKeydown"
    />
    <div :class="`${cName}__footer`">
      <div :class="`${cName}__actions`">
        <slot name="actions" />
      </div>
      <div :class="`${cName}__submit`">
        <slot name="submit" :loading="loading" :disabled="!canSubmit">
          <NButton
            circle
            type="primary"
            :aria-label="loading ? '停止生成' : '发送'"
            :disabled="disabled || (!loading && !canSubmit)"
            @click="handleClick"
          >
            <template #icon>
              <NSpin v-if="loading" :size="18" stroke="currentColor" />
              <slot v-else name="send-icon">
                <MageArrowUp />
              </slot>
            </template>
          </NButton>
        </slot>
      </div>
    </div>
  </div>
</template>
