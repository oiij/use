<script setup lang='ts'>
import type { BubblePlacement } from '../bubble'
import type { ConversationMessage } from './index'
import { computed } from 'vue'
import { NBubble } from '../bubble'
import { cName } from './conversation-list.cssr'

/**
 * 单条对话消息
 * 按 `message` 引用接收数据，让静止消息在流式输出时跳过重渲染
 */
const props = defineProps<{
  /** 消息数据，按引用传递 */
  message: ConversationMessage
  /** 下标，供插槽透出 */
  index: number
  /** 气泡最大宽度 */
  maxWidth?: string | number
  /** 列表级用户名 */
  userName?: string
  /** 列表级用户头像 */
  userAvatar?: string
  /** 列表级助手名 */
  assistantName?: string
  /** 列表级助手头像 */
  assistantAvatar?: string
}>()

const placement = computed<BubblePlacement>(() => props.message.placement ?? (props.message.role === 'user' ? 'end' : 'start'))
const name = computed(() => props.message.name ?? (placement.value === 'end' ? props.userName : props.assistantName))
const avatar = computed(() => props.message.avatar ?? (placement.value === 'end' ? props.userAvatar : props.assistantAvatar))
const datetime = computed(() => props.message.datetime ?? '')
const loading = computed(() => props.message.loading ?? false)
const typing = computed(() => props.message.typing ?? props.message.status === 'streaming')
</script>

<template>
  <div v-if="message.role === 'system'" :class="`${cName}__system`">
    {{ message.content }}
  </div>
  <NBubble
    v-else
    :placement="placement"
    :name="name"
    :avatar="avatar"
    :datetime="datetime"
    :loading="loading"
    :typing="typing"
    :max-width="maxWidth"
  >
    <template v-if="$slots.avatar" #avatar>
      <slot name="avatar" :message="message" :index="index" :placement="placement" />
    </template>
    <slot :message="message" :index="index" :placement="placement">
      {{ message.content }}
    </slot>
    <template v-if="$slots.footer" #footer>
      <slot name="footer" :message="message" :index="index" :placement="placement" />
    </template>
  </NBubble>
</template>
