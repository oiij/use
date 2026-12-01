<script setup lang='ts'>
import type { ScrollbarInst } from 'naive-ui'
import type { CSSProperties } from 'vue'
import type { ConversationListProps } from './index'
import { useStyle } from '@oiij/css-render'
import { NScrollbar, useThemeVars } from 'naive-ui'
import { computed, nextTick, ref, useSlots, watch } from 'vue'
import { NBubble } from '../bubble'
import { cName, conversationListCssr } from './conversation-list.cssr'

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

const items = computed(() => messages.map((message, index) => {
  const placement = message.placement ?? (message.role === 'user' ? 'end' : 'start')
  return {
    message,
    index,
    placement,
    name: message.name ?? (placement === 'end' ? userName : assistantName),
    avatar: message.avatar ?? (placement === 'end' ? userAvatar : assistantAvatar),
    datetime: message.datetime ?? '',
    loading: message.loading ?? false,
    typing: message.typing ?? message.status === 'streaming',
  }
}))

const showEmpty = computed(() => !messages.length && (emptyText !== '' || !!slots.empty))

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

watch(
  () => [messages.length, messages[messages.length - 1]?.content, messages[messages.length - 1]?.status],
  () => {
    if (!autoScroll) {
      return
    }
    nextTick(() => scrollToBottom())
  },
  { immediate: true },
)

defineExpose({ scrollToBottom })
</script>

<template>
  <NScrollbar
    ref="scrollbarRef"
    class="n-conversation-list"
    content-class="n-conversation-list__content"
    :style="style"
  >
    <template v-for="item in items" :key="item.message.id ?? item.index">
      <div v-if="item.message.role === 'system'" class="n-conversation-list__system">
        {{ item.message.content }}
      </div>
      <NBubble
        v-else
        :placement="item.placement"
        :name="item.name"
        :avatar="item.avatar"
        :datetime="item.datetime"
        :loading="item.loading"
        :typing="item.typing"
        :max-width="maxWidth"
      >
        <template v-if="$slots.avatar" #avatar>
          <slot name="avatar" :message="item.message" :index="item.index" :placement="item.placement" />
        </template>
        <slot :message="item.message" :index="item.index" :placement="item.placement">
          {{ item.message.content }}
        </slot>
        <template v-if="$slots.footer" #footer>
          <slot name="footer" :message="item.message" :index="item.index" :placement="item.placement" />
        </template>
      </NBubble>
    </template>
    <div v-if="showEmpty" class="n-conversation-list__empty">
      <slot name="empty">
        {{ emptyText }}
      </slot>
    </div>
  </NScrollbar>
</template>
