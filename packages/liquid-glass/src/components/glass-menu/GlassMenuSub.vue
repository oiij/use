<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { onBeforeUnmount, provide, ref } from 'vue'
import { glassMenuSubKey } from './context'

defineOptions({ name: 'GlassMenuSub' })

const props = withDefaults(defineProps<{
  /** 非受控时的初始展开状态 */
  defaultOpen?: boolean
}>(), {
  defaultOpen: false,
})

defineSlots<{
  /** 子菜单触发器与内容 */
  default?: () => VNodeChild
}>()

const open = ref(props.defaultOpen)
const trigger = ref<HTMLElement | null>(null)
let timer = 0

function cancelHide() {
  if (!timer)
    return
  clearTimeout(timer)
  timer = 0
}

function show() {
  cancelHide()
  open.value = true
}

function hideSoon() {
  cancelHide()
  timer = window.setTimeout(() => {
    timer = 0
    open.value = false
  }, 160)
}

provide(glassMenuSubKey, { open, trigger, show, hideSoon, cancelHide })

onBeforeUnmount(cancelHide)
</script>

<template>
  <slot />
</template>
