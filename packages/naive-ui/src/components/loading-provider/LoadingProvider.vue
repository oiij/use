<script setup lang='ts'>
import type { LoadingProviderProps } from './index'
import { useStyle } from '@oiij/css-render'
import { NEl, NSpin } from 'naive-ui'
import { onScopeDispose, provide, ref, watch } from 'vue'
import { NTransition } from '../transition/index'
import { LOADING_PROVIDER_INJECTION_KEY } from './index'
import { cName, loadingProviderCssr } from './loading-provider.cssr'

const { show, appendTo = 'body', mask = true, blur = true, duration, spinProps } = defineProps<LoadingProviderProps>()
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

useStyle(cName, loadingProviderCssr())

const _show = ref(!!show)
const textRef = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

function clearTimer(): void {
  if (timer !== undefined) {
    clearTimeout(timer)
    timer = undefined
  }
}

// 受控：外部 show 变化时同步内部状态，并丢弃上一轮的自动关闭定时器
watch(() => show, (value) => {
  clearTimer()
  _show.value = !!value
})

// 内部状态主动变化时回抛事件，支持 v-model:show
watch(_show, (value) => {
  if (value !== !!show)
    emit('update:show', value)
})

/**
 * 隐藏加载
 * @example
 * ```ts
 * const loading = useLoading()
 * loading.hide()
 * ```
 * @returns 无返回值
 */
function hideLoading(): void {
  clearTimer()
  _show.value = false
}

/**
 * 显示加载
 * @param options 文本与自动关闭时长
 * @returns 可手动隐藏的句柄
 * @example
 * ```ts
 * const { hide } = loading.show({ text: '加载中', duration: 1000 })
 * hide()
 * ```
 */
function showLoading(options?: {
  /** 加载文本 */
  text?: string
  /** 自动关闭时长（毫秒），优先于组件级 duration */
  duration?: number
}) {
  const { text, duration: _duration } = options ?? {}
  textRef.value = text ?? ''
  // 连续调用时先清掉上一轮的定时器，避免被前一次的倒计时提前关闭
  clearTimer()
  _show.value = true
  const autoClose = _duration ?? duration
  if (autoClose) {
    timer = setTimeout(() => {
      timer = undefined
      _show.value = false
    }, autoClose)
  }
  return { hide: hideLoading }
}

provide(LOADING_PROVIDER_INJECTION_KEY, {
  show: showLoading,
  hide: hideLoading,
})

defineExpose({
  show: showLoading,
  hide: hideLoading,
})

onScopeDispose(clearTimer)
</script>

<template>
  <!-- Transition 必须放在 Teleport 内部：Teleport 会被 Vue 当作 transition root，
       放在外层时进出场 class 落在 teleport 锚点上，遮罩本身不会产生过渡 -->
  <Teleport :to="appendTo">
    <NTransition>
      <NEl
        v-if="_show"
        :class="[cName, { [`${cName}--mask`]: mask }, { [`${cName}--blur`]: blur }]"
        :style="typeof mask === 'object' ? mask : {}"
      >
        <NSpin
          :description="textRef"
          v-bind="spinProps"
        >
          <template v-if="$slots.description" #description>
            <slot name="description" />
          </template>
          <template v-if="$slots.icon" #icon>
            <slot name="icon" />
          </template>
        </NSpin>
      </NEl>
    </NTransition>
  </Teleport>
  <slot />
</template>
