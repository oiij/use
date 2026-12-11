<script setup lang="ts">
import type { GlassButtonGroupSize } from './types'
import { computed, inject, onBeforeUnmount, ref } from 'vue'
import GlassReveal from '../glass-layer/GlassReveal.vue'
import GlassSwap from '../glass-layer/GlassSwap.vue'
import { glassButtonGroupKey } from './context'

defineOptions({ name: 'GlassButtonGroupItem' })

const props = withDefaults(defineProps<{
  /** 图标旁的词：悬停或键盘聚焦时展开；祖先上的 `--glass-open: 1` 可强制展开 */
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

/** 图标与词之间的间距（px），展开时随词一起出现 */
const GAPS: Record<GlassButtonGroupSize, number> = { sm: 6, md: 8, lg: 8 }

const open = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

function show() {
  clearTimeout(timer)
  open.value = true
  group?.follow()
}

function hide(delay = 0) {
  clearTimeout(timer)
  const close = () => {
    open.value = false
    group?.follow()
  }
  if (!delay)
    return close()
  // 触屏没有悬停，点过后把词多留一会儿
  timer = setTimeout(close, delay)
}

// 展开时内边距与词一起过渡；祖先的 `--glass-open` 同样生效
const itemStyle = computed(() => props.reveal === undefined
  ? undefined
  : {
      '--glass-gap': `${GAPS[size.value]}px`,
      'paddingInline': `calc(var(--lg-pad, 14px) * max(var(--glass-open, 0), ${open.value ? 1 : 0}))`,
    })

function onFocus(event: FocusEvent) {
  const target = event.target as HTMLElement | null
  if (target?.matches(':focus-visible'))
    show()
}

function onLeave(event: PointerEvent) {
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
    :style="itemStyle"
    :type="tag === 'button' ? type : undefined"
    :disabled="tag === 'button' && isDisabled ? true : undefined"
    :aria-disabled="tag !== 'button' && isDisabled ? 'true' : undefined"
    :aria-label="reveal"
    @pointerenter="show"
    @pointerleave="onLeave"
    @focus="onFocus"
    @blur="hide()"
  >
    <GlassReveal v-if="reveal" :shown="open" keep>
      <slot />
      <template #word>
        {{ reveal }}
      </template>
    </GlassReveal>
    <GlassSwap v-else>
      <slot />
    </GlassSwap>
  </component>
</template>
