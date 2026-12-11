import type { Ref } from 'vue'
import { onBeforeUnmount, ref, watch } from 'vue'

/** 浮层相对锚点的方位 */
export type GlassPopupSide = 'top' | 'bottom' | 'left' | 'right'
/** 浮层沿方位轴的对齐方式 */
export type GlassPopupAlign = 'start' | 'center' | 'end'
/** 浮层压在锚点上的方式：`center` 居中盖住，`edge` 贴着锚点内侧边缘长出 */
export type GlassPopupOver = 'center' | 'edge'

/** 离视口边缘的最小距离（px） */
const MARGIN = 8

/**
 * 计算浮层相对锚点的位置：默认贴着锚点摆放，空间不够时翻到另一侧，并限制在视口内。
 *
 * `over` 有值时改为压在锚点上（`morph` 出场）：`center` 居中，`edge` 从锚点内侧边缘向外长。
 *
 * @example
 * ```ts
 * const { x, y, update } = usePopupPosition({
 *   anchor,
 *   content,
 *   side: () => 'bottom',
 *   align: () => 'start',
 *   sideOffset: () => 12,
 *   over: () => undefined,
 * })
 * ```
 *
 * **Returns**
 * 位置、实际落到的方位与手动刷新函数。
 */
export function usePopupPosition(options: {
  anchor: Ref<HTMLElement | null>
  content: Ref<HTMLElement | null>
  side: () => GlassPopupSide
  align: () => GlassPopupAlign
  sideOffset: () => number
  over: () => GlassPopupOver | undefined
}) {
  const side = ref<GlassPopupSide>(options.side())
  const x = ref(0)
  const y = ref(0)
  let frame = 0

  function update() {
    const a = options.anchor.value
    const c = options.content.value
    if (!a || !c)
      return
    const ar = a.getBoundingClientRect()
    const w = c.offsetWidth
    const h = c.offsetHeight
    const vw = document.documentElement.clientWidth
    const vh = document.documentElement.clientHeight
    const gap = options.sideOffset()
    const over = options.over()

    if (over) {
      const cx = ar.left + ar.width / 2
      const cy = ar.top + ar.height / 2
      const wanted = options.side()
      if (over === 'center') {
        side.value = 'bottom'
        x.value = cx - w / 2
        y.value = cy - h / 2
      }
      else {
        side.value = wanted
        if (wanted === 'top') {
          x.value = cx - w / 2
          y.value = ar.bottom - h
        }
        else if (wanted === 'left') {
          x.value = ar.right - w
          y.value = cy - h / 2
        }
        else if (wanted === 'right') {
          x.value = ar.left
          y.value = cy - h / 2
        }
        else {
          x.value = cx - w / 2
          y.value = ar.top
        }
      }
    }
    else {
      let next = options.side()
      if (next === 'bottom' && ar.bottom + gap + h > vh - MARGIN && ar.top - gap - h >= MARGIN)
        next = 'top'
      else if (next === 'top' && ar.top - gap - h < MARGIN && ar.bottom + gap + h <= vh - MARGIN)
        next = 'bottom'
      else if (next === 'right' && ar.right + gap + w > vw - MARGIN && ar.left - gap - w >= MARGIN)
        next = 'left'
      else if (next === 'left' && ar.left - gap - w < MARGIN && ar.right + gap + w <= vw - MARGIN)
        next = 'right'
      side.value = next
      const align = options.align()
      if (next === 'bottom' || next === 'top') {
        const alignX = align === 'start' ? ar.left : align === 'end' ? ar.right - w : ar.left + ar.width / 2 - w / 2
        x.value = alignX
        y.value = next === 'bottom' ? ar.bottom + gap : ar.top - gap - h
      }
      else {
        const alignY = align === 'start' ? ar.top : align === 'end' ? ar.bottom - h : ar.top + ar.height / 2 - h / 2
        x.value = next === 'right' ? ar.right + gap : ar.left - gap - w
        y.value = alignY
      }
    }

    x.value = Math.min(Math.max(x.value, MARGIN), Math.max(MARGIN, vw - MARGIN - w))
    y.value = Math.min(Math.max(y.value, MARGIN), Math.max(MARGIN, vh - MARGIN - h))
  }

  const schedule = () => {
    if (typeof window === 'undefined')
      return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(update)
  }

  // 滚动时立刻跟位：算到下一帧再写，表面会比页面慢一帧，滚动中看起来就是抖动。
  const follow = () => {
    cancelAnimationFrame(frame)
    frame = 0
    update()
  }

  const cleanups: (() => void)[] = []
  const clean = () => {
    while (cleanups.length)
      cleanups.pop()?.()
  }

  watch([options.anchor, options.content], ([a, c]) => {
    clean()
    if (!a || !c)
      return
    const ro = new ResizeObserver(schedule)
    ro.observe(a)
    ro.observe(c)
    const onScroll = () => follow()
    addEventListener('scroll', onScroll, { passive: true, capture: true })
    addEventListener('resize', schedule)
    cleanups.push(() => {
      ro.disconnect()
      removeEventListener('scroll', onScroll, { capture: true })
      removeEventListener('resize', schedule)
    })
    schedule()
  }, { immediate: true })

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    clean()
  })

  return { side, x, y, update, schedule }
}
