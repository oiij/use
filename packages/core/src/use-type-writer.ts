import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'
import { createEventHook, tryOnScopeDispose, useTimeoutFn } from '@vueuse/core'
import { computed, readonly, ref, watch } from 'vue'
import { watchRefOrGetter } from './_utils'

/**
 * 打字机效果配置选项
 *
 * @example
 * const options: TypeWriterOptions = {
 *   step: 2,
 *   interval: 100,
 *   enabled: true,
 *   manual: false
 * }
 */
export type TypeWriterOptions = {
  /**
   * 每次打字的字符步长
   * @default 1
   */
  step?: number
  /**
   * 打字间隔时间（毫秒）
   * @default 50
   */
  interval?: number
  /**
   * 是否启用打字效果，禁用时直接显示完整文本
   * @default true
   */
  enabled?: boolean
  /**
   * 是否手动控制，为 true 时不自动开始
   * @default false
   */
  manual?: boolean
}

/**
 * 打字机更新事件参数
 *
 * @example
 * onUpdate(({ index, value }) => console.log(index, value))
 */
export type TypeWriterUpdatePayload = {
  /** 当前打字的字符索引 */
  index: number
  /** 已打出的文本 */
  value: string
}

/**
 * 打字机效果 composable
 *
 * 创建一个打字机效果，可以逐字显示文本内容
 *
 * @param value 要显示的文本，可以是 ref、getter 或普通字符串
 * @param options 配置选项
 * @returns 打字机效果的控制对象和状态
 *
 * @example
 * ```ts
 * const text = ref('Hello World!')
 * const { typedValue, isTyping, start, stop } = useTypeWriter(text)
 * ```
 *
 * @example
 * ```ts
 * const { typedValue } = useTypeWriter(text, {
 *   step: 2,
 *   interval: 100,
 *   enabled: true,
 *   manual: false
 * })
 * ```
 *
 * @example
 * ```ts
 * const { start, pause, resume, restart, stop } = useTypeWriter(text, { manual: true })
 * start()
 * pause()
 * resume()
 * restart()
 * stop()
 * ```
 */
export function useTypeWriter(value: MaybeRefOrGetter<string>, options?: TypeWriterOptions): UseTypeWriterReturns {
  const { step = 1, interval = 50, enabled = true, manual = false } = options ?? {}

  const valueRef = watchRefOrGetter(value)

  const typeIndex = ref(0)
  const paused = ref(false)
  const ended = ref(false)
  const isTyping = ref(false)

  const typedValue = computed(() => enabled ? valueRef.value.slice(0, typeIndex.value) : valueRef.value)
  const progress = computed(() => {
    const total = valueRef.value.length
    return total ? Number(Math.min((typeIndex.value / total) * 100, 100).toFixed(2)) : 0
  })

  const onStartEvent = createEventHook<void>()
  const onStopEvent = createEventHook<string>()
  const onUpdateEvent = createEventHook<TypeWriterUpdatePayload>()

  // 逐字推进的调度统一交由 useTimeoutFn 管理，避免手写定时器句柄
  const { start: startTimer, stop: stopTimer } = useTimeoutFn(() => run(), interval, { immediate: false })

  /**
   * 输出下一个字符
   * 到达文本末尾时收尾，否则继续排队下一帧
   */
  function run(): void {
    typeIndex.value = Math.min(typeIndex.value + step, valueRef.value.length)
    onUpdateEvent.trigger({ index: typeIndex.value, value: typedValue.value })

    if (typeIndex.value >= valueRef.value.length) {
      isTyping.value = false
      ended.value = true
      onStopEvent.trigger(typedValue.value)
      return
    }

    startTimer()
  }

  watch(valueRef, (newValue, oldValue) => {
    if (!oldValue || !newValue.startsWith(oldValue)) {
      typeIndex.value = 0
    }
    start()
  }, {
    immediate: !manual,
  })

  /**
   * 开始打字
   * 清除之前的定时器，重置状态，从当前索引开始逐字显示文本
   *
   * @example
   * ```ts
   * const { start } = useTypeWriter(text)
   * start()
   * ```
   */
  function start(): void {
    stopTimer()
    paused.value = false
    ended.value = false

    if (!enabled) {
      typeIndex.value = valueRef.value.length
      isTyping.value = false
      onStopEvent.trigger(typedValue.value)
      return
    }

    isTyping.value = true
    onStartEvent.trigger()
    startTimer()
  }

  /**
   * 暂停打字
   * 清除定时器，保留当前打字进度
   *
   * @example
   * ```ts
   * const { pause } = useTypeWriter(text)
   * pause()
   * ```
   */
  function pause(): void {
    if (!isTyping.value) {
      return
    }
    stopTimer()
    paused.value = true
    isTyping.value = false
  }

  /**
   * 恢复打字
   * 从暂停处继续打字
   *
   * @example
   * ```ts
   * const { resume } = useTypeWriter(text)
   * resume()
   * ```
   */
  function resume(): void {
    if (!paused.value) {
      return
    }
    start()
  }

  /**
   * 重新开始打字
   * 清除定时器，重置索引到 0，然后重新开始打字
   *
   * @example
   * ```ts
   * const { restart } = useTypeWriter(text)
   * restart()
   * ```
   */
  function restart(): void {
    stopTimer()
    typeIndex.value = 0
    start()
  }

  /**
   * 停止打字
   * 清除定时器，显示完整文本，标记为已结束
   *
   * @example
   * ```ts
   * const { stop } = useTypeWriter(text)
   * stop()
   * ```
   */
  function stop(): void {
    stopTimer()
    isTyping.value = false
    paused.value = false
    ended.value = true
    typeIndex.value = valueRef.value.length
    onStopEvent.trigger(typedValue.value)
  }

  /**
   * 销毁打字机实例
   * 清除定时器，重置所有状态到初始值
   *
   * @example
   * ```ts
   * const { destroy } = useTypeWriter(text)
   * destroy()
   * ```
   */
  function destroy(): void {
    stopTimer()
    isTyping.value = false
    paused.value = false
    ended.value = false
    typeIndex.value = 0
  }

  /**
   * 监听开始打字事件
   * @param fn 开始时的回调
   * @returns 取消监听的函数
   * @example
   * const off = onStart(() => console.log('开始打字'))
   */
  function onStart(fn: () => void): () => void {
    const { off } = onStartEvent.on(fn)
    return off
  }

  /**
   * 监听停止打字事件
   * @param fn 停止时的回调，参数为完整文本
   * @returns 取消监听的函数
   * @example
   * const off = onStop((value) => console.log('结束:', value))
   */
  function onStop(fn: (value: string) => void): () => void {
    const { off } = onStopEvent.on(fn)
    return off
  }

  /**
   * 监听打字更新事件
   * @param fn 每次更新时的回调，参数包含当前索引与已打出的文本
   * @returns 取消监听的函数
   * @example
   * const off = onUpdate(({ index, value }) => console.log(index, value))
   */
  function onUpdate(fn: (payload: TypeWriterUpdatePayload) => void): () => void {
    const { off } = onUpdateEvent.on(fn)
    return off
  }

  tryOnScopeDispose(destroy)

  // 只暴露消费者需要的状态：源文本不回传（写入它不会回写源），其余内部状态只读
  return {
    typeIndex: readonly(typeIndex),
    paused: readonly(paused),
    ended: readonly(ended),
    isTyping: readonly(isTyping),
    typedValue,
    progress,
    start,
    pause,
    resume,
    restart,
    stop,
    destroy,
    onStart,
    onStop,
    onUpdate,
  }
}

/**
 * useTypeWriter 函数的返回类型
 * 包含打字机状态、控制方法与事件监听
 *
 * @example
 * const typeWriter: UseTypeWriterReturns = useTypeWriter(text)
 */
export type UseTypeWriterReturns = {
  /** 当前打字的字符索引（只读） */
  typeIndex: Readonly<Ref<number>>
  /** 是否处于暂停状态（只读） */
  paused: Readonly<Ref<boolean>>
  /** 是否已完成打字（只读） */
  ended: Readonly<Ref<boolean>>
  /** 是否正在打字（只读） */
  isTyping: Readonly<Ref<boolean>>
  /** 已打出的文本 */
  typedValue: ComputedRef<string>
  /** 打字进度（0-100） */
  progress: ComputedRef<number>
  /** 开始打字 */
  start: () => void
  /** 暂停打字 */
  pause: () => void
  /** 恢复打字 */
  resume: () => void
  /** 重新开始打字 */
  restart: () => void
  /** 停止打字并显示完整文本 */
  stop: () => void
  /** 销毁实例并重置状态 */
  destroy: () => void
  /** 监听开始打字事件，返回取消监听函数 */
  onStart: (fn: () => void) => () => void
  /** 监听停止打字事件，返回取消监听函数 */
  onStop: (fn: (value: string) => void) => () => void
  /** 监听打字更新事件，返回取消监听函数 */
  onUpdate: (fn: (payload: TypeWriterUpdatePayload) => void) => () => void
}
