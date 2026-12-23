<script setup lang='ts'>
import type { InputInst, InputProps } from 'naive-ui'
import type { ClassStyle } from '../_utils/types'
import { NInput } from 'naive-ui'
import { nextTick, ref, useTemplateRef, watch } from 'vue'

const { trigger = 'click', inputProps, disabled = false } = defineProps<{
  /** 触发进入编辑态的事件 */
  trigger?: 'click' | 'dblclick'
  /** 输入框属性 */
  inputProps?: InputProps & ClassStyle
  /** 是否禁用 */
  disabled?: boolean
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
  if (showInput.value || disabled)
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
/**
 * 键盘入口
 * 只在非编辑态接管 Enter / 空格；编辑态必须放行，否则输入框里打不出空格
 * @param ev 键盘事件
 */
function onKeydown(ev: KeyboardEvent) {
  if (ev.key === 'Escape') {
    if (!showInput.value)
      return
    // 丢弃本次输入：先还原内部值再收起，随后的 blur 只会把原值写回
    inputValue.value = value.value
    hideInput()
    return
  }
  if (showInput.value || disabled)
    return
  if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault()
    onTrigger()
  }
}
</script>

<template>
  <!-- 非编辑态承担按钮语义：可聚焦、可用 Enter / 空格触发，读屏能读出可操作 -->
  <div
    :role="showInput ? undefined : 'button'"
    :tabindex="showInput ? undefined : (disabled ? -1 : 0)"
    :aria-disabled="showInput ? undefined : (disabled ? 'true' : undefined)"
    @click="trigger === 'click' && onTrigger()"
    @dblclick="trigger === 'dblclick' && onTrigger()"
    @keydown="onKeydown"
  >
    <slot v-if="showInput" name="input" v-bind="{ onUpdateValue, hideInput, onEmit, inputValue }">
      <NInput
        ref="input-ref"
        :value="typeof inputValue === 'string' ? inputValue : inputValue?.toString()"
        :disabled="disabled"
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
