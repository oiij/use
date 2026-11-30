import type { MaybeComputedElementRef } from '@vueuse/core'
import type { ComputedRef, TemplateRef } from 'vue'
import { useElementSize, useWindowSize } from '@vueuse/core'
import { computed, watchEffect } from 'vue'

/**
 * 自动计算元素尺寸，保持指定的宽高比
 *
 * 根据参考目标（默认窗口）的尺寸，在不超过参考范围的前提下，
 * 计算并应用满足目标宽高比的最大宽高
 *
 * @param templateRef 要应用尺寸的元素引用，传入后会自动写入宽高样式
 * @param ratio 目标宽高比（宽度 / 高度），默认为 1
 * @param target 参考尺寸的目标元素，默认为窗口
 * @returns 包含元素引用、计算宽度和高度的对象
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
export function useAutoRatio(templateRef?: TemplateRef<HTMLElement>, ratio: number = 1, target?: MaybeComputedElementRef<HTMLElement>): UseAutoRatioReturns {
  const targetElementSize = useElementSize(target)
  const windowSize = useWindowSize()

  const targetWidth = computed(() => target ? targetElementSize.width.value : windowSize.width.value)
  const targetHeight = computed(() => target ? targetElementSize.height.value : windowSize.height.value)

  const width = computed(() => Math.min(targetWidth.value, targetHeight.value * ratio))
  const height = computed(() => Math.min(targetHeight.value, targetWidth.value / ratio))

  watchEffect(() => {
    const el = templateRef?.value
    if (!el) {
      return
    }
    el.style.width = `${width.value}px`
    el.style.height = `${height.value}px`
  })

  return {
    templateRef,
    width,
    height,
  }
}

/**
 * useAutoRatio 函数的返回类型
 * 包含元素引用、计算宽度和高度
 *
 * @example
 * const ratio: UseAutoRatioReturns = useAutoRatio(elRef, 16 / 9)
 */
export type UseAutoRatioReturns = {
  /** 应用尺寸的元素引用 */
  templateRef: TemplateRef<HTMLElement> | undefined
  /** 计算后的宽度（px） */
  width: ComputedRef<number>
  /** 计算后的高度（px） */
  height: ComputedRef<number>
}
