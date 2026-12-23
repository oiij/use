import type { MaybeRefOrGetter, Ref } from 'vue'
import { ref, toValue, watch } from 'vue'

/**
 * 监听一个 MaybeRefOrGetter 值并返回与之同步的可写 Ref
 *
 * 只用一个 watcher 同时完成「镜像同步」与「回调」：回调仅在源值变化时触发，
 * 写入返回的 Ref 不会反过来触发回调，因此可以安全地把它当作可覆盖的本地目标值
 * @param value 响应式或普通值
 * @param callback 源值变化时的回调（可选）
 * @returns 与源值同步的可写 Ref
 * @example
 * const url = ref('wss://example.com')
 * const urlRef = watchRefOrGetter(url, (val) => {
 *   console.log('url 变化:', val)
 * })
 * urlRef.value = 'wss://other.com' // 不会触发 callback
 */
export function watchRefOrGetter<T>(value: MaybeRefOrGetter<T>, callback?: (value: T) => void): Ref<T> {
  const refValue = ref(toValue(value)) as Ref<T>
  watch(() => toValue(value), (next) => {
    refValue.value = next
    callback?.(next)
  })
  return refValue
}

/**
 * 判断事件目标是否为可编辑控件
 * 用于按键监听时跳过输入框、文本域、下拉框与 contenteditable 区域
 * @param target 事件目标
 * @returns 是否属于可编辑控件
 * @example
 * isEditableElement({ tagName: 'INPUT' }) // true
 * isEditableElement({ tagName: 'DIV' }) // false
 */
export function isEditableElement(target: EventTarget | null | undefined): boolean {
  if (!target || typeof target !== 'object') {
    return false
  }
  const element = target as { isContentEditable?: boolean, tagName?: string }
  if (element.isContentEditable) {
    return true
  }
  const tagName = element.tagName
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT'
}

/**
 * 向数组追加元素并限制最大长度
 * 超过最大长度时移除最早的元素（先进先出）
 * @param arr 目标数组
 * @param item 要追加的元素
 * @param max 最大长度
 * @example
 * const list: number[] = []
 * pushLimited(list, 1, 2) // [1]
 * pushLimited(list, 2, 2) // [1, 2]
 * pushLimited(list, 3, 2) // [2, 3]
 */
export function pushLimited<T>(arr: T[], item: T, max: number) {
  arr.push(item)
  if (arr.length > max) {
    arr.shift()
  }
}

/**
 * 多参数事件钩子
 *
 * VueUse 的 `EventHookOn<T>` 把参数整体当成一个值（回调形如 `(param) => void`），
 * 但 `createEventHook().trigger(...args)` 在运行时是按顺序展开传参的。
 * 因此多参数的钩子对外声明成多参形式，避免类型与运行时不一致。
 *
 * @example
 * const hook = asMultiArgEventHook<[HTMLAudioElement, number]>(createEventHook())
 * hook.on((audioElement, volume) => console.log(audioElement, volume))
 */
export type MultiArgEventHook<Args extends unknown[]> = {
  /** 订阅事件，返回取消订阅函数 */
  on: (fn: (...args: Args) => void) => { off: () => void }
  /** 取消订阅 */
  off: (fn: (...args: Args) => void) => void
  /** 触发事件（内部使用，参数按顺序展开传给订阅者） */
  trigger: (...args: Args) => Promise<unknown[]>
  /** 清空所有订阅 */
  clear: () => void
}

/**
 * 多参数事件订阅函数
 *
 * composable 对外通常只暴露订阅函数（`hook.on`），这里单独给出它的类型
 *
 * @example
 * const { onChunk } = useLLM()
 * const off = onChunk((delta, content, reasoning) => console.log(delta, content, reasoning))
 * off()
 */
export type MultiArgEventOn<Args extends unknown[]> = (fn: (...args: Args) => void) => { off: () => void }

/**
 * 把 VueUse 事件钩子的类型转换成多参数形式
 *
 * 只改变类型声明，运行时对象与 `createEventHook` 的返回值完全相同
 * @param hook createEventHook 的返回值
 * @returns 同一对象，类型按多参数展开
 * @example
 * const onVolumeUpdate = asMultiArgEventHook<[HTMLAudioElement, number]>(createEventHook())
 */
export function asMultiArgEventHook<Args extends unknown[]>(hook: object): MultiArgEventHook<Args> {
  return hook as MultiArgEventHook<Args>
}
