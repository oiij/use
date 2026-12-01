import type { PartialSelectionOptions, SelectionEvent } from '@viselect/vanilla'
import type { ComputedRef, MaybeRefOrGetter, ShallowRef } from 'vue'
import SelectionArea from '@viselect/vanilla'
import { computed, getCurrentScope, onScopeDispose, shallowRef, toValue, triggerRef, watch } from 'vue'

/**
 * 可被 `select` / `deselect` 接受的元素选择器
 */
export type ViselectSelectable = string | string[] | Element | Element[]

/**
 * 取消订阅函数
 */
export type EventHookOff = () => void

/**
 * 事件订阅函数，返回 `off` 用于取消订阅
 *
 * 回调为同步执行；返回 `false` 时表示取消本次操作（仅对 `onBeforeStart`、`onBeforeDrag` 生效）。
 */
export type EventHookOn<T> = (fn: (payload: T) => boolean | void) => { off: EventHookOff }

/**
 * `useViselect` 配置项
 *
 * 在 `@viselect/vanilla` 的 `PartialSelectionOptions` 基础上新增 key 提取、选中策略与样式注入配置；
 * `boundaries` 由容器参数接管，因此从配置中排除。
 */
export type UseViselectOptions = Omit<PartialSelectionOptions, 'boundaries'> & {
  /**
   * 从选中元素上读取唯一 key 的方法，优先级高于 `keyAttribute`
   *
   * @default el => el.getAttribute('data-key')
   */
  getKey?: (el: Element) => string | null
  /**
   * 未提供 `getKey` 时用于读取 key 的属性名
   *
   * @default 'data-key'
   */
  keyAttribute?: string
  /**
   * 框选开始时未按住 Ctrl / Meta 时是否清空已有选中
   *
   * @default true
   */
  clearOnStart?: boolean
  /**
   * 是否注入默认选区样式
   *
   * @default true
   */
  injectStyle?: boolean
  /**
   * 自定义选区样式文本，提供后将覆盖默认样式
   */
  style?: string
}

/**
 * `useViselect` 返回值
 */
export type UseViselectReturns = {
  /**
   * 底层 `SelectionArea` 实例的浅层引用
   */
  instanceRef: ShallowRef<SelectionArea | undefined>
  /**
   * 当前选中元素的 key 数组
   */
  selected: ComputedRef<string[]>
  /**
   * 当前选中的元素数组
   */
  selectedElements: ComputedRef<Element[]>
  /**
   * 实例创建完成事件，订阅时会立即收到已存在的实例
   */
  onInit: EventHookOn<SelectionArea>
  /**
   * 框选开始前触发，回调返回 `false` 可取消本次框选
   */
  onBeforeStart: EventHookOn<SelectionEvent>
  /**
   * 拖拽开始前触发，回调返回 `false` 可取消本次拖拽
   */
  onBeforeDrag: EventHookOn<SelectionEvent>
  /**
   * 框选开始时触发
   */
  onStart: EventHookOn<SelectionEvent>
  /**
   * 框选移动过程中触发
   */
  onMove: EventHookOn<SelectionEvent>
  /**
   * 框选结束时触发
   */
  onStop: EventHookOn<SelectionEvent>
  /**
   * 以编程方式选中匹配元素
   */
  select: (query: ViselectSelectable) => Element[]
  /**
   * 以编程方式取消选中匹配元素
   */
  deselect: (query: ViselectSelectable) => void
  /**
   * 清空选中
   */
  clearSelection: (includeStored?: boolean) => void
}

type HookListener<T> = (payload: T) => boolean | void

type Hook<T> = {
  on: EventHookOn<T>
  trigger: (payload: T) => boolean
}

function tryOnScopeDispose(fn: () => void): void {
  if (getCurrentScope())
    onScopeDispose(fn)
}

function createHook<T>(): Hook<T> {
  const listeners = new Set<HookListener<T>>()

  return {
    on(fn) {
      listeners.add(fn)
      const off = () => {
        listeners.delete(fn)
      }
      tryOnScopeDispose(off)
      return { off }
    },
    trigger(payload) {
      let allowed = true
      for (const fn of listeners) {
        if (fn(payload) === false)
          allowed = false
      }
      return allowed
    },
  }
}

function createDefaultStyle(className: string): string {
  return `.${className} {
  background: rgba(46, 115, 252, 0.11);
  border: 1px solid rgba(98, 155, 255, 0.85);
  border-radius: 0.15em;
}
`
}

function injectSelectionStyle(className: string, style?: string): void {
  if (typeof document === 'undefined' || !document.head)
    return

  if (document.querySelector(`style[data-viselect-style="${className}"]`))
    return

  const styleElement = document.createElement('style')
  styleElement.setAttribute('data-viselect-style', className)
  styleElement.textContent = style ?? createDefaultStyle(className)
  document.head.append(styleElement)
}

function isAdditiveEvent(event: MouseEvent | TouchEvent | null): boolean {
  return !!event && (event.ctrlKey || event.metaKey)
}

/**
 * Vue 3 组合式函数，基于 `@viselect/vanilla` 封装，在指定容器内启用鼠标 / 触摸框选能力。
 *
 * 实例的创建与销毁跟随容器元素的生命周期，容器被替换或卸载时会自动重建 / 销毁；
 * 内部维护响应式选中集合（基于元素 key，默认读取 `data-key`），并通过事件钩子
 * 暴露 beforestart / beforedrag / start / move / stop 全流程事件。
 *
 * 内置约定：
 * - `onBeforeStart` / `onBeforeDrag` 回调返回 `false` 可同步取消本次操作
 * - 框选开始时若未按住 Ctrl / Meta，默认清空已有选中（可通过 `clearOnStart` 关闭）
 * - 事件回调均为同步执行
 * - `onStart` 收到的 `event.store` 为清空前的快照，实时选中请读取 `selected` 或 `selectedElements`
 *
 * @param target - 作为框选边界容器的元素引用、ref 或 getter
 * @param options - 配置项，透传给 `SelectionArea`，并扩展 key 提取与样式注入能力
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { useTemplateRef, watch } from 'vue'
 * import { useViselect } from '@oiij/viselect'
 *
 * const containerRef = useTemplateRef<HTMLDivElement>('container-ref')
 *
 * const { selected, select, onBeforeStart, onStop } = useViselect(containerRef, {
 *   selectables: '.item',
 *   behaviour: { overlap: 'keep' },
 * })
 *
 * watch(selected, (keys) => {
 *   console.log('当前选中的 key：', keys)
 * })
 *
 * // 仅在按住 Alt 时允许开始框选
 * onBeforeStart(({ event }) => !event || (event as MouseEvent).altKey)
 *
 * onStop(() => {
 *   console.log('当前选中：', selected.value)
 * })
 * </script>
 *
 * <template>
 *   <div ref="container-ref" class="container">
 *     <div v-for="i in 20" :key="i" class="item" :data-key="`item-${i}`">
 *       {{ i }}
 *     </div>
 *   </div>
 *   <button @click="select('.item')">全选</button>
 *   <div>当前选中：{{ selected.join(', ') }}</div>
 * </template>
 * ```
 *
 * @example
 * 自定义 key 与样式：
 * ```ts
 * const { selected } = useViselect(containerRef, {
 *   selectables: '.card',
 *   keyAttribute: 'data-id',
 *   injectStyle: false,
 * })
 * ```
 *
 * Returns
 * `instanceRef` 底层实例、`selected` 选中 key、`selectedElements` 选中元素、`onInit` / `onBeforeStart` / `onBeforeDrag` / `onStart` / `onMove` / `onStop` 事件订阅方法，以及 `select`、`deselect`、`clearSelection` 编程式操作方法。
 */
export function useViselect(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: UseViselectOptions = {},
): UseViselectReturns {
  const {
    getKey,
    keyAttribute = 'data-key',
    clearOnStart = true,
    injectStyle = true,
    style,
    ...selectionOptions
  } = options

  const resolveKey = getKey ?? ((el: Element) => el.getAttribute(keyAttribute))

  const instanceRef = shallowRef<SelectionArea>()
  const selectedSet = shallowRef(new Set<Element>())

  const onInitHook = createHook<SelectionArea>()
  const onBeforeStartHook = createHook<SelectionEvent>()
  const onBeforeDragHook = createHook<SelectionEvent>()
  const onStartHook = createHook<SelectionEvent>()
  const onMoveHook = createHook<SelectionEvent>()
  const onStopHook = createHook<SelectionEvent>()

  const selectedElements = computed(() => Array.from(selectedSet.value))
  const selected = computed(() =>
    selectedElements.value
      .map(resolveKey)
      .filter((key): key is string => key !== null),
  )

  function create(element: HTMLElement): void {
    const selectionAreaClass = selectionOptions.selectionAreaClass ?? 'selection-area'

    if (injectStyle)
      injectSelectionStyle(selectionAreaClass, style)

    const instance = new SelectionArea({
      selectionAreaClass,
      ...selectionOptions,
      boundaries: element,
    })

    // 同步返回钩子结果，vanilla 依赖 `false` 取消操作
    instance.on('beforestart', evt => onBeforeStartHook.trigger(evt))
    instance.on('beforedrag', evt => onBeforeDragHook.trigger(evt))

    instance.on('start', (evt) => {
      if (clearOnStart && !isAdditiveEvent(evt.event)) {
        instance.clearSelection(true, true)
        selectedSet.value = new Set()
      }
      onStartHook.trigger(evt)
    })

    instance.on('move', (evt) => {
      const { added, removed } = evt.store.changed
      for (const el of added)
        selectedSet.value.add(el)
      for (const el of removed)
        selectedSet.value.delete(el)
      triggerRef(selectedSet)
      onMoveHook.trigger(evt)
    })

    instance.on('stop', (evt) => {
      // 仅通知；选中状态以 move 的增量数据为准
      onStopHook.trigger(evt)
    })

    instanceRef.value = instance
    onInitHook.trigger(instance)
  }

  function destroy(): void {
    instanceRef.value?.destroy()
    instanceRef.value = undefined
    selectedSet.value = new Set()
  }

  watch(
    () => toValue(target),
    (element) => {
      destroy()
      if (element)
        create(element)
    },
    { immediate: true, flush: 'post' },
  )

  tryOnScopeDispose(destroy)

  /**
   * 订阅实例创建完成事件
   *
   * 订阅时会立即收到已存在的实例，因此可在组件生命周期的任意时机订阅。
   *
   * @param fn - 事件回调，参数为创建完成的 `SelectionArea` 实例
   *
   * @example
   * ```ts
   * const { onInit } = useViselect(containerRef, { selectables: '.item' })
   *
   * onInit((instance) => {
   *   console.log('选区实例：', instance)
   * })
   * ```
   *
   * Returns
   * 取消订阅的方法对象，调用 `off()` 取消订阅。
   */
  function onInit(fn: HookListener<SelectionArea>): { off: EventHookOff } {
    const handle = onInitHook.on(fn)
    const instance = instanceRef.value
    if (instance)
      fn(instance)
    return handle
  }

  /**
   * 以编程方式选中匹配元素
   *
   * 会触发 `onMove` 与 `onStop`，`selected` / `selectedElements` 自动同步。
   *
   * @param query - CSS 选择器或元素
   *
   * @example
   * ```ts
   * const { select } = useViselect(containerRef, { selectables: '.item' })
   * select('.item')
   * ```
   *
   * Returns
   * 本次新增选中的元素数组。
   */
  function select(query: ViselectSelectable): Element[] {
    return instanceRef.value?.select(query) ?? []
  }

  /**
   * 以编程方式取消选中匹配元素
   *
   * 会触发 `onMove` 与 `onStop`，`selected` / `selectedElements` 自动同步。
   *
   * @param query - CSS 选择器或元素
   *
   * @example
   * ```ts
   * const { deselect } = useViselect(containerRef, { selectables: '.item' })
   * deselect('.item')
   * ```
   *
   * Returns
   * 无返回值。
   */
  function deselect(query: ViselectSelectable): void {
    instanceRef.value?.deselect(query)
  }

  /**
   * 清空选中
   *
   * @param includeStored - 是否同时清空已保存的选中历史，默认 `true`
   *
   * @example
   * ```ts
   * const { clearSelection } = useViselect(containerRef, { selectables: '.item' })
   * clearSelection()
   * ```
   *
   * Returns
   * 无返回值。
   */
  function clearSelection(includeStored = true): void {
    instanceRef.value?.clearSelection(includeStored)
  }

  return {
    instanceRef,
    selected,
    selectedElements,
    onInit,
    onBeforeStart: onBeforeStartHook.on,
    onBeforeDrag: onBeforeDragHook.on,
    onStart: onStartHook.on,
    onMove: onMoveHook.on,
    onStop: onStopHook.on,
    select,
    deselect,
    clearSelection,
  }
}
