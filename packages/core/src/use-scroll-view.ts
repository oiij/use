import type { MaybeRefOrGetter } from 'vue'
import { useDebounceFn, useElementSize, useEventListener } from '@vueuse/core'
import { computed, nextTick, toValue, watch } from 'vue'

/**
 * 滚动方向
 * - horizontal: 水平滚动
 * - vertical: 垂直滚动
 */
export type ScrollDirection = 'horizontal' | 'vertical'

/**
 * 滚动视图配置选项
 *
 * @example
 * const options: ScrollViewOptions = {
 *   activeClassName: '.active',
 *   direction: 'vertical',
 *   debounceDelay: 300
 * }
 */
export type ScrollViewOptions = {
  /**
   * 激活元素的 CSS 选择器
   * @default '.active'
   */
  activeClassName?: string
  /**
   * 是否启用滚轮滚动
   * @default true
   */
  enableWheel?: boolean
  /**
   * 滚动方向
   * @default 'vertical'
   */
  direction?: ScrollDirection
  /**
   * 滚轮滚动时的滚动偏移量（px），未设置或小于等于 0 时使用容器尺寸
   */
  scrollOffset?: number
  /**
   * 滚动到元素时与容器边缘保留的间距（px）
   *
   * 仅当对应方向仍有隐藏内容时生效，滚动到首/尾时不会产生额外间距
   * 未设置或小于等于 0 时使用 scrollIntoView 原生对齐
   * @default 0
   */
  edgeGap?: number
  /**
   * 滚动防抖延迟时间（毫秒）
   * @default 500
   */
  debounceDelay?: number
  /**
   * 是否在容器尺寸变化时自动滚动到激活元素
   * @default true
   */
  autoScrollOnResize?: boolean
  /**
   * scrollIntoView 的默认配置选项
   */
  scrollIntoViewOptions?: ScrollIntoViewOptions
}

/**
 * 计算带边缘间距的滚动位置
 *
 * 元素靠近起始边缘时向起始方向留出间距，靠近结束边缘时向结束方向留出间距，
 * 结果会被限制在 `[0, maxScrollPosition]` 内，因此到达首/尾且没有更多内容时不会产生额外间距
 *
 * @param scrollPosition 当前滚动位置
 * @param maxScrollPosition 最大滚动位置
 * @param startDelta 元素起始边缘相对容器起始边缘的偏移
 * @param endDelta 元素结束边缘相对容器结束边缘的偏移
 * @param gap 需要保留的间距（px）
 * @returns 目标滚动位置
 *
 * @example
 * ```ts
 * resolveScrollPosition(0, 500, 10, -400, 24) // 0，已在首端不产生额外间距
 * resolveScrollPosition(100, 500, 0, -400, 24) // 76，左侧仍有内容时留出间距
 * ```
 */
export function resolveScrollPosition(
  scrollPosition: number,
  maxScrollPosition: number,
  startDelta: number,
  endDelta: number,
  gap: number,
): number {
  let position = scrollPosition
  if (startDelta < gap)
    position += startDelta - gap
  else if (endDelta > -gap)
    position += endDelta + gap
  return Math.min(Math.max(position, 0), Math.max(maxScrollPosition, 0))
}

/**
 * 滚动视图 Composable
 * 提供平滑滚动到激活元素的功能，支持滚轮滚动和自动调整
 *
 * @param templateRef 目标滚动容器的模板引用
 * @param options 配置选项
 * @returns 返回包含滚动方法和状态的对象
 *
 * @example
 * ```ts
 * const containerRef = ref<HTMLElement>()
 * const { scrollToView, scrollToNext, scrollToPrevious } = useScrollView(containerRef, {
 *   activeClassName: '.active',
 *   enableWheel: true,
 *   direction: 'vertical'
 * })
 * ```
 */
export function useScrollView(templateRef: MaybeRefOrGetter<HTMLElement | undefined>, options?: ScrollViewOptions): UseScrollViewReturns {
  const {
    activeClassName = '.active',
    enableWheel = true,
    direction = 'vertical',
    scrollOffset = 0,
    edgeGap = 0,
    debounceDelay = 500,
    autoScrollOnResize = true,
    scrollIntoViewOptions = {},
  } = options ?? {}

  const { width, height } = useElementSize(templateRef)

  const getScrollOffset = computed(() => {
    if (scrollOffset > 0) {
      return scrollOffset
    }
    return direction === 'vertical' ? height.value : width.value
  })

  function getActiveElement(): Element | null {
    return toValue(templateRef)?.querySelector(activeClassName) ?? null
  }

  function getScrollableElements(): Element[] {
    const container = toValue(templateRef)
    return container ? Array.from(container.children) : []
  }

  function scrollElementIntoView(element: Element, customOptions?: ScrollIntoViewOptions): void {
    const container = toValue(templateRef)
    const mergedOptions: ScrollIntoViewOptions = {
      behavior: 'smooth',
      block: 'nearest',
      inline: 'nearest',
      ...scrollIntoViewOptions,
      ...customOptions,
    }

    if (container && edgeGap > 0) {
      const isHorizontal = direction === 'horizontal'
      const containerRect = container.getBoundingClientRect()
      const elementRect = element.getBoundingClientRect()
      const scrollPosition = isHorizontal ? container.scrollLeft : container.scrollTop
      const maxScrollPosition = isHorizontal
        ? container.scrollWidth - container.clientWidth
        : container.scrollHeight - container.clientHeight
      const target = resolveScrollPosition(
        scrollPosition,
        maxScrollPosition,
        isHorizontal ? elementRect.left - containerRect.left : elementRect.top - containerRect.top,
        isHorizontal ? elementRect.right - containerRect.right : elementRect.bottom - containerRect.bottom,
        edgeGap,
      )
      if (target !== scrollPosition) {
        container.scrollTo({
          ...(isHorizontal ? { left: target } : { top: target }),
          behavior: mergedOptions.behavior,
        })
      }
      return
    }

    element.scrollIntoView(mergedOptions)
  }

  /**
   * 滚动到激活元素
   * 使用 scrollIntoView API 实现平滑滚动
   *
   * @param customOptions 自定义 ScrollIntoView 配置选项
   *
   * @example
   * ```ts
   * const { scrollToView } = useScrollView(containerRef)
   * await scrollToView()
   * scrollToView({ behavior: 'auto', block: 'center' })
   * ```
   */
  async function scrollToView(customOptions?: ScrollIntoViewOptions): Promise<void> {
    await nextTick()
    const activeEl = getActiveElement()
    if (activeEl) {
      scrollElementIntoView(activeEl, customOptions)
    }
  }

  /**
   * 滚动到指定元素
   *
   * @param element 目标元素
   * @param customOptions 自定义 ScrollIntoView 配置选项
   *
   * @example
   * ```ts
   * const { scrollToElement } = useScrollView(containerRef)
   * const element = document.querySelector('.item')
   * if (element) scrollToElement(element)
   * ```
   */
  function scrollToElement(element: Element, customOptions?: ScrollIntoViewOptions): void {
    scrollElementIntoView(element, customOptions)
  }

  /**
   * 滚动到下一个元素
   *
   * @example
   * ```ts
   * const { scrollToNext } = useScrollView(containerRef)
   * scrollToNext()
   * ```
   */
  function scrollToNext(): void {
    const activeEl = getActiveElement()
    if (!activeEl) {
      return
    }

    const elements = getScrollableElements()
    const currentIndex = elements.findIndex(el => el === activeEl || el.contains(activeEl))
    const nextEl = elements[currentIndex + 1]
    if (nextEl) {
      scrollToElement(nextEl)
    }
  }

  /**
   * 滚动到上一个元素
   *
   * @example
   * ```ts
   * const { scrollToPrevious } = useScrollView(containerRef)
   * scrollToPrevious()
   * ```
   */
  function scrollToPrevious(): void {
    const activeEl = getActiveElement()
    if (!activeEl) {
      return
    }

    const elements = getScrollableElements()
    const currentIndex = elements.findIndex(el => el === activeEl || el.contains(activeEl))
    const prevEl = elements[currentIndex - 1]
    if (prevEl) {
      scrollToElement(prevEl)
    }
  }

  function wheelEvent(e: WheelEvent) {
    if (!enableWheel) {
      return
    }

    const container = toValue(templateRef)
    if (!container) {
      return
    }

    e.preventDefault()
    const delta = (e.deltaY > 0 ? 1 : -1) * getScrollOffset.value
    container.scrollBy({
      ...(direction === 'vertical' ? { top: delta } : { left: delta }),
      behavior: 'smooth',
    })
  }

  useEventListener(templateRef, 'wheel', wheelEvent, { passive: false })

  const debouncedScrollToView = useDebounceFn(scrollToView, debounceDelay)

  watch([width, height], () => {
    if (autoScrollOnResize) {
      debouncedScrollToView()
    }
  })

  return {
    scrollToView,
    scrollToElement,
    scrollToNext,
    scrollToPrevious,
    getActiveElement,
    getScrollableElements,
  }
}

/**
 * useScrollView 函数的返回类型
 * 包含滚动方法与元素查询方法
 *
 * @example
 * const scrollView: UseScrollViewReturns = useScrollView(containerRef)
 */
export type UseScrollViewReturns = {
  /** 滚动到当前激活元素（等待 DOM 更新后执行） */
  scrollToView: (customOptions?: ScrollIntoViewOptions) => Promise<void>
  /** 滚动到指定元素 */
  scrollToElement: (element: Element, customOptions?: ScrollIntoViewOptions) => void
  /** 滚动到下一个元素 */
  scrollToNext: () => void
  /** 滚动到上一个元素 */
  scrollToPrevious: () => void
  /** 获取当前激活元素 */
  getActiveElement: () => Element | null
  /** 获取可滚动的子元素列表 */
  getScrollableElements: () => Element[]
}
