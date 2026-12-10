<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref } from 'vue'
import GlassSwap from '../glass-layer/GlassSwap.vue'
import { glassButtonGroupKey } from './context'

defineOptions({ name: 'GlassButtonGroupItem' })

const props = withDefaults(defineProps<{
  /** 图标旁的词：悬停或键盘聚焦时展开 */
  reveal?: string
  /** 渲染的标签名，默认 `button`，可传 `a` 等 */
  tag?: string
  /** 禁用该项 */
  disabled?: boolean
  /** 按钮类型，仅 `tag="button"` 时生效 */
  type?: 'button' | 'submit' | 'reset'
}>(), {
  tag: 'button',
  type: 'button',
})

const group = inject(glassButtonGroupKey, null)

const size = computed(() => group?.size ?? 'md')
const isDisabled = computed(() => props.disabled === true || group?.disabled === true)

const open = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

function show() {
  clearTimeout(timer)
  open.value = true
  group?.follow()
}

function hide(delay = 0) {
  clearTimeout(timer)
  if (!delay) {
    open.value = false
    return
  }
  timer = setTimeout(() => {
    open.value = false
  }, delay)
}

function onFocus(event: FocusEvent) {
  const target = event.target as HTMLElement | null
  if (target?.matches(':focus-visible'))
    show()
}

function onLeave(event: PointerEvent) {
  // 触屏没有悬停，点过后把词多留一会儿
  hide(event.pointerType === 'touch' ? 1200 : 0)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <component
    :is="tag"
    data-lg-group-item
    tabindex="-1"
    class="lg-group-item"
    :class="[
      `lg-group-item--${size}`,
      reveal ? 'lg-group-item--reveal' : '',
    ]"
    :style="reveal ? { '--lg-open': open ? '1' : '0' } : undefined"
    :type="tag === 'button' ? type : undefined"
    :disabled="tag === 'button' && isDisabled ? true : undefined"
    :aria-disabled="tag !== 'button' && isDisabled ? 'true' : undefined"
    :aria-label="reveal"
    @pointerenter="show"
    @pointerleave="onLeave"
    @focus="onFocus"
    @blur="hide()"
  >
    <template v-if="reveal">
      <slot />
      <span class="lg-group-item__word" :data-open="open ? 'true' : 'false'">
        <span class="lg-group-item__word-inner">{{ reveal }}</span>
      </span>
    </template>
    <GlassSwap v-else>
      <slot />
    </GlassSwap>
  </component>
</template>
