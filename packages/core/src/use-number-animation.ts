import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'
import { createEventHook, useRafFn } from '@vueuse/core'
import { computed, ref } from 'vue'
import { watchRefOrGetter } from './_utils'

/**
 * 缓动函数名称
 * - linear: 线性
 * - easeIn: 加速
 * - easeOut: 减速
 * - easeInOut: 先加速后减速
 */
type EasingName = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut'

/**
 * 缓动函数类型
 * 可以是内置名称，也可以是自定义函数，`t` 为 0-1 之间的进度值
 *
 * @example
 * const easing: EasingFunction = (t) => t * t
 */
export type EasingFunction = EasingName | ((t: number) => number)

/**
 * 数字动画配置选项
 *
 * @example
 * const options: NumberAnimationOptions = {
 *   from: 0,
 *   duration: 2000,
 *   precision: 0,
 *   easing: 'easeInOut',
 *   manual: false
 * }
 */
export type NumberAnimationOptions = {
  /**
   * 起始值
   * @default 0
   */
  from?: number
  /**
   * 是否手动控制动画，为 true 时不自动开始
   * @default false
   */
  manual?: boolean
  /**
   * 动画持续时间（毫秒）
   * @default 1000
   */
  duration?: number
  /**
   * 精度，保留小数位数
   * @default 2
   */
  precision?: number
  /**
   * 缓动函数
   * @default 'linear'
   */
  easing?: EasingFunction
}

const easingFns: Record<EasingName, (t: number) => number> = {
  linear: t => t,
  easeIn: t => t * t,
  easeOut: t => 1 - (1 - t) ** 2,
  easeInOut: t => t < 0.5
    ? 2 * t * t
    : 1 - (-2 * t + 2) ** 2 / 2,
}

/**
 * 数字动画组合式函数
 * 用于创建平滑的数字过渡动画效果
 *
 * @param to 目标值，可以是静态数字或响应式引用/计算属性
 * @param options 动画配置选项
 * @returns 动画控制对象
 *
 * @example
 * ```ts
 * // 基本用法
 * const { value: animatedValue } = useNumberAnimation(100)
 * ```
 *
 * @example
 * ```ts
 * // 自定义配置
 * const { value: animatedValue, run, stop } = useNumberAnimation(100, {
 *   from: 0,
 *   duration: 2000,
 *   precision: 0,
 *   easing: 'easeInOut',
 *   manual: false
 * })
 * ```
 *
 * @example
 * ```ts
 * // 手动控制
 * const { value: animatedValue, run, stop } = useNumberAnimation(0, { manual: true })
 * run(50)
 * stop()
 * ```
 */
export function useNumberAnimation(to: MaybeRefOrGetter<number>, options?: NumberAnimationOptions): UseNumberAnimationReturns {
  const { from = 0, manual = false, duration = 1000, precision = 2, easing = 'linear' } = options ?? {}

  const easingFn = typeof easing === 'function' ? easing : easingFns[easing]

  const currentValue = ref(from)
  const targetValue = watchRefOrGetter(to, () => {
    if (!manual) {
      run()
    }
  })

  const startTime = ref(0)
  let animationFrom = from
  let firstFrame = true
  let pausedAt = 0

  const onStartEvent = createEventHook<void>()
  const onEndEvent = createEventHook<void>()
  const onProgressEvent = createEventHook<number>()

  const { pause: pauseRaf, resume: resumeRaf, isActive } = useRafFn(() => {
    if (firstFrame) {
      firstFrame = false
      onStartEvent.trigger()
    }

    const elapsed = performance.now() - startTime.value
    const progress = Math.min(elapsed / duration, 1)
    currentValue.value = animationFrom + (targetValue.value - animationFrom) * easingFn(progress)

    if (progress >= 1) {
      currentValue.value = targetValue.value
      pauseRaf()
      onEndEvent.trigger()
      return
    }

    onProgressEvent.trigger(currentValue.value)
  }, { immediate: false })

  /** 当前值（数值，按 precision 归整） */
  const value = computed(() => Number(currentValue.value.toFixed(precision)))
  /** 当前值的文本形式（按 precision 补零） */
  const valueText = computed(() => currentValue.value.toFixed(precision))

  /**
   * 运行动画
   * @param value 可选，目标值，如果提供则覆盖当前目标值
   *
   * @example
   * ```ts
   * const { run } = useNumberAnimation(100, { manual: true })
   * run()
   * run(50)
   * ```
   */
  function run(value?: number): void {
    if (value !== undefined) {
      targetValue.value = value
    }
    animationFrom = currentValue.value
    startTime.value = performance.now()
    pausedAt = 0
    firstFrame = true
    resumeRaf()
  }

  /**
   * 停止动画
   * 立即将当前值设置为目标值并触发结束事件
   *
   * @example
   * ```ts
   * const { stop } = useNumberAnimation(100)
   * stop()
   * ```
   */
  function stop(): void {
    if (!isActive.value) {
      return
    }
    pauseRaf()
    pausedAt = 0
    currentValue.value = targetValue.value
    onEndEvent.trigger()
  }

  /**
   * 暂停动画
   * 保留当前进度，可通过 `resume` 继续
   *
   * @example
   * ```ts
   * const { pause } = useNumberAnimation(100)
   * pause()
   * ```
   */
  function pause(): void {
    if (!isActive.value) {
      return
    }
    pausedAt = performance.now()
    pauseRaf()
  }

  /**
   * 恢复动画
   * 从暂停处继续，不会重置起始值
   *
   * @example
   * ```ts
   * const { resume } = useNumberAnimation(100)
   * resume()
   * ```
   */
  function resume(): void {
    if (isActive.value) {
      return
    }
    if (pausedAt) {
      startTime.value += performance.now() - pausedAt
      pausedAt = 0
    }
    resumeRaf()
  }

  /**
   * 监听动画开始事件
   * @param fn 动画开始时的回调
   * @returns 取消监听的函数
   * @example
   * const off = onStart(() => console.log('动画开始'))
   */
  function onStart(fn: () => void): () => void {
    const { off } = onStartEvent.on(fn)
    return off
  }

  /**
   * 监听动画结束事件
   * @param fn 动画结束时的回调
   * @returns 取消监听的函数
   * @example
   * const off = onEnd(() => console.log('动画结束'))
   */
  function onEnd(fn: () => void): () => void {
    const { off } = onEndEvent.on(fn)
    return off
  }

  /**
   * 监听动画进度事件
   * @param fn 每一帧更新时的回调，参数为当前值
   * @returns 取消监听的函数
   * @example
   * const off = onProgress((value) => console.log(value))
   */
  function onProgress(fn: (value: number) => void): () => void {
    const { off } = onProgressEvent.on(fn)
    return off
  }

  if (!manual) {
    run()
  }

  return {
    value,
    valueText,
    targetValue,
    isActive,
    run,
    stop,
    pause,
    resume,
    onStart,
    onEnd,
    onProgress,
  }
}

/**
 * useNumberAnimation 函数的返回类型
 * 包含动画状态、控制方法与事件监听
 *
 * @example
 * const animation: UseNumberAnimationReturns = useNumberAnimation(100)
 */
export type UseNumberAnimationReturns = {
  /** 当前值（数值，已按 precision 归整） */
  value: ComputedRef<number>
  /** 当前值的文本形式（按 precision 保留小数位，适合直接渲染） */
  valueText: ComputedRef<string>
  /** 目标值 */
  targetValue: Ref<number>
  /** 动画是否进行中 */
  isActive: Readonly<Ref<boolean>>
  /** 运行（或重新运行）动画 */
  run: (value?: number) => void
  /** 停止动画并直接跳到目标值 */
  stop: () => void
  /** 暂停动画，保留当前进度 */
  pause: () => void
  /** 恢复动画，从暂停处继续 */
  resume: () => void
  /** 监听动画开始事件，返回取消监听函数 */
  onStart: (fn: () => void) => () => void
  /** 监听动画结束事件，返回取消监听函数 */
  onEnd: (fn: () => void) => () => void
  /** 监听动画进度事件，返回取消监听函数 */
  onProgress: (fn: (value: number) => void) => () => void
}
