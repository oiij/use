<script setup lang='ts'>
import type { ButtonProps } from 'naive-ui'
import type { ClassStyle } from '../_utils/types'
import type { CopyButtonProps } from './index'
import { useStyle } from '@oiij/css-render'
import { useClipboard } from '@vueuse/core'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import MageCheck from '../icons/MageCheck.vue'
import MageCopyFill from '../icons/MageCopyFill.vue'
import { NTooltipButton } from '../tooltip-button'
import { cName, copyButtonCssr } from './copy-button.cssr'

const {
  value,
  config,
  tooltipProps,
  buttonProps,
  showTooltip = true,
  successIcon = true,
  successDuration = 1500,
  tooltip = '复制',
  successTooltip = '复制成功',
} = defineProps<CopyButtonProps>()
const emit = defineEmits<{
  (e: 'copied', v: typeof value): void
}>()

useStyle(cName, copyButtonCssr())

const { copied, copy } = useClipboard({
  // 必须传 getter：useClipboard 在 copy() 时才读取 source，直接传值会退化成 setup 期的字符串快照
  source: () => value ?? '',
  ...config,
})

const showSuccess = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
function clearTimer() {
  if (timer !== undefined) {
    clearTimeout(timer)
    timer = undefined
  }
}
watch(copied, (v) => {
  if (!v)
    return
  emit('copied', value)
  clearTimer()
  showSuccess.value = true
  // successDuration 为 0 时保持成功态，直到下一次复制或组件卸载
  if (successDuration > 0) {
    timer = setTimeout(() => {
      showSuccess.value = false
      timer = undefined
    }, successDuration)
  }
})
onBeforeUnmount(clearTimer)

// 成功态由本组件的 timer 统一控制，不再依赖 useClipboard 内部的 copiedDuring
const successIconVisible = computed(() => successIcon && showSuccess.value)
const tooltipText = computed(() => (showSuccess.value ? successTooltip : tooltip))
const resolvedTooltipProps = computed(() => ({
  ...tooltipProps,
  disabled: !showTooltip || tooltipProps?.disabled === true,
}))

// 图标按钮需要可读名字；aria-label 走 attrs 透传给 NButton，类型上补充一份
type ResolvedButtonProps = ButtonProps & ClassStyle & { 'aria-label': string }

/**
 * naive-ui 中互斥的两组样式变体
 * 同组内可组合，跨组组合会触发 `[naive/button]` 警告
 */
const VARIANT_PROPS = [
  'secondary',
  'tertiary',
  'quaternary',
  'dashed',
  'ghost',
  'text',
] as const satisfies readonly (keyof ButtonProps)[]

const resolvedButtonProps = computed<ResolvedButtonProps>(() => {
  const userProps = (buttonProps ?? {}) as ButtonProps & ClassStyle & { 'aria-label'?: string }
  // 用户只要显式声明了任意一个样式变体（哪怕是 false），就以用户为准，不再注入默认 quaternary
  const hasOwnVariant = VARIANT_PROPS.some(key => userProps[key] !== undefined)

  const next = {
    'size': 'tiny',
    ...userProps,
    'aria-label': userProps['aria-label'] ?? tooltipText.value,
  } as ResolvedButtonProps

  if (!hasOwnVariant)
    next.quaternary = true

  return next
})

function handleClick(ev: MouseEvent) {
  ev.preventDefault()
  copy()
}
</script>

<template>
  <NTooltipButton
    :tooltip="tooltipText"
    :tooltip-props="resolvedTooltipProps"
    :button-props="resolvedButtonProps"
    @click="handleClick"
  >
    <slot />
    <template #icon>
      <span :class="[`${cName}__icon`, successIconVisible && `${cName}__icon--success`]">
        <slot v-if="successIconVisible" name="success-icon">
          <MageCheck />
        </slot>
        <slot v-else name="icon">
          <MageCopyFill />
        </slot>
      </span>
    </template>
  </NTooltipButton>
</template>
