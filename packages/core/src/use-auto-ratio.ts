import type { MaybeComputedElementRef } from '@vueuse/core'
import type { ComputedRef } from 'vue'
import { useElementSize, useWindowSize } from '@vueuse/core'
import { computed, toValue, watchEffect } from 'vue'

/**
 * 自动计算元素尺寸，保持指定的宽高比
 *
 * 根据参考目标（默认窗口）的尺寸，在不超过参考范围的前提下，
 * 计算并应用满足目标宽高比的最大宽高
 *
 * @param templateRef 要应用尺寸的元素引用，可以是 ref、computed、组件实例或 getter
 * @param ratio 目标宽高比（宽度 / 高度），默认为 1
 * @param target 参考尺寸的目标元素，默认为窗口
 * @returns 包含计算宽度和高度的对象
 *
 * @example
 * // 保持 16:9 的宽高比，参考容器尺寸
 * const container = ref(null)
 * const targetRef = ref(null)
 * const { width, height } = useAutoRatio(targetRef, 16 / 9, container)
 *
 * @example
 * // 保持 4:3 的宽高比，参考窗口尺寸
 * const { width, height } = useAutoRatio(elRef, 4 / 3)
 */
export function useAutoRatio(templateRef?: MaybeComputedElementRef<HTMLElement>, ratio: number = 1, target?: MaybeComputedElementRef<HTMLElement>): UseAutoRatioReturns {
  // 只在以窗口为参考时监听窗口尺寸，传入 target 时不再额外挂 resize 监听
  const windowSize = target ? null : useWindowSize()
  const targetElementSize = useElementSize(target)

  const targetWidth = computed(() => target ? targetElementSize.width.value : windowSize!.width.value)
  const targetHeight = computed(() => target ? targetElementSize.height.value : windowSize!.height.value)

  const width = computed(() => Math.min(targetWidth.value, targetHeight.value * ratio))
  const height = computed(() => Math.min(targetHeight.value, targetWidth.value / ratio))

  watchEffect(() => {
    const el = toValue(templateRef)
    if (!el) {
      return
    }
    el.style.width = `${width.value}px`
    el.style.height = `${height.value}px`
  })

  return {
    width,
    height,
  }
}

/**
 * useAutoRatio 函数的返回类型
 * 只包含计算后的宽高，元素尺寸由内部直接写入目标元素的 style
 *
 * @example
 * const ratio: UseAutoRatioReturns = useAutoRatio(elRef, 16 / 9)
 */
export type UseAutoRatioReturns = {
  /** 计算后的宽度（px） */
  width: ComputedRef<number>
  /** 计算后的高度（px） */
  height: ComputedRef<number>
}
