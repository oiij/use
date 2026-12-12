<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { GlassDialogCloseVariant } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, inject, ref } from 'vue'
import { glassDialogKey } from './context'
import { cName, glassDialogCssr } from './glass-dialog.cssr'

defineOptions({ name: 'GlassDialogClose' })

const props = withDefaults(defineProps<{
  /** 样式：`quiet` 浅底、`solid` 蓝底、`destructive` 红字，默认 `quiet` */
  variant?: GlassDialogCloseVariant
  /** 关闭时随 `close` 事件带出的结果值 */
  value?: string
  /** 关闭前先执行的动作；返回 Promise 时等它结束再关，失败则不关 */
  action?: (event: MouseEvent) => unknown
  /** 原生 type；配合 `<form method="dialog">` 时可用 `submit` */
  type?: 'button' | 'submit'
  /** 禁用 */
  disabled?: boolean
}>(), {
  variant: 'quiet',
  type: 'button',
  disabled: false,
})

defineSlots<{
  /** 按钮内容 */
  default?: () => VNodeChild
}>()

useStyle(cName, glassDialogCssr())

const dialog = inject(glassDialogKey, null)
const pending = ref(false)

const actionClass = computed(() => (props.variant === 'quiet' ? undefined : `lg-dialog__action--${props.variant}`))

function onClick(event: MouseEvent) {
  if (props.disabled || pending.value) {
    event.preventDefault()
    return
  }
  if (!props.action) {
    dialog?.close('close', props.value)
    return
  }
  const result = props.action(event)
  // 立即返回就立即关；返回 Promise 时按钮进入 pending，等它有结果再关
  if (!result || typeof (result as PromiseLike<unknown>).then !== 'function') {
    dialog?.close('close', props.value)
    return
  }
  pending.value = true
  Promise.resolve(result).then(
    () => {
      pending.value = false
      dialog?.close('close', props.value)
    },
    () => {
      pending.value = false
    },
  )
}
</script>

<template>
  <button
    :type="type"
    class="lg-dialog__action"
    :class="actionClass"
    :disabled="disabled"
    :data-pending="pending ? '' : undefined"
    :aria-busy="pending || undefined"
    data-glass-pick
    @click="onClick"
  >
    <slot />
  </button>
</template>
