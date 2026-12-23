<script setup lang='ts'>
import type { ScrollbarInst } from 'naive-ui'
import type { CSSProperties } from 'vue'
import type { ConversationListProps } from './index'
import { useStyle } from '@oiij/css-render'
import { NScrollbar, useThemeVars } from 'naive-ui'
import { computed, nextTick, onScopeDispose, ref, useSlots, watch } from 'vue'
import { cName, conversationListCssr } from './conversation-list.cssr'
import ConversationItem from './ConversationItem.vue'

const {
  messages = [],
  userName = '',
  userAvatar,
  assistantName = '',
  assistantAvatar,
  maxWidth = '80%',
  emptyText = '',
  autoScroll = true,
} = defineProps<ConversationListProps>()

useStyle(cName, conversationListCssr())

const slots = useSlots()
const themeVars = useThemeVars()
const scrollbarRef = ref<ScrollbarInst | null>(null)

const style = computed(() => {
  const vars = themeVars.value
  return {
    '--n-conversation-list-system-bg': vars.actionColor,
    '--n-conversation-list-system-color': vars.textColor3,
  } as CSSProperties
})

const showEmpty = computed(() => !messages.length && (emptyText !== '' || !!slots.empty))

/** 距底部多少像素内仍视为「跟随底部」 */
const STICK_THRESHOLD = 40
const stickToBottom = ref(true)

/**
 * 滚动到列表底部
 * @example
 * const listRef = ref()
 * listRef.value?.scrollToBottom()
 * @returns 无返回值
 */
function scrollToBottom(): void {
  scrollbarRef.value?.scrollTo({ top: Number.MAX_SAFE_INTEGER })
}

function onScroll(event: Event): void {
  const el = event.target as HTMLElement | null
  if (!el || typeof el.scrollHeight !== 'number')
    return
  stickToBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight <= STICK_THRESHOLD
}

// 流式输出时把多次滚动合并到一帧，避免每个 token 都触发一次 scrollTo
let rafId = 0
function scheduleScrollToBottom(): void {
  if (typeof requestAnimationFrame !== 'function') {
    scrollToBottom()
    return
  }
  if (rafId)
    return
  rafId = requestAnimationFrame(() => {
    rafId = 0
    scrollToBottom()
  })
}

onScopeDispose(() => {
  if (rafId && typeof cancelAnimationFrame === 'function')
    cancelAnimationFrame(rafId)
})

// 只在最后一条内容/状态变化时滚动，并且用户已上滑查看历史时不打断
const lastMessage = computed(() => messages[messages.length - 1])
watch(
  () => [lastMessage.value?.content, lastMessage.value?.status, messages.length],
  () => {
    if (!autoScroll || !stickToBottom.value)
      return
    nextTick(() => scheduleScrollToBottom())
  },
  { immediate: true },
)

defineExpose({ scrollToBottom })
</script>

<template>
  <NScrollbar
    ref="scrollbarRef"
    :class="cName"
    :content-class="`${cName}__content`"
    role="log"
    aria-live="polite"
    aria-relevant="additions text"
    :style="style"
    @scroll="onScroll"
  >
    <ConversationItem
      v-for="(message, index) in messages"
      :key="message.id ?? index"
      :message="message"
      :index="index"
      :max-width="maxWidth"
      :user-name="userName"
      :user-avatar="userAvatar"
      :assistant-name="assistantName"
      :assistant-avatar="assistantAvatar"
    >
      <template v-if="$slots.avatar" #avatar="itemProps">
        <slot name="avatar" v-bind="itemProps" />
      </template>
      <template v-if="$slots.default" #default="itemProps">
        <slot v-bind="itemProps" />
      </template>
      <template v-if="$slots.footer" #footer="itemProps">
        <slot name="footer" v-bind="itemProps" />
      </template>
    </ConversationItem>
    <div v-if="showEmpty" :class="`${cName}__empty`">
      <slot name="empty">
        {{ emptyText }}
      </slot>
    </div>
  </NScrollbar>
</template>
