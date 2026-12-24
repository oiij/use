import type { Ref } from 'vue'
import { onBeforeUnmount, ref, watch } from 'vue'

/** 浮层相对锚点的方位 */
export type GlassPopupSide = 'top' | 'bottom' | 'left' | 'right'
/** 浮层沿方位轴的对齐方式 */
export type GlassPopupAlign = 'start' | 'center' | 'end'
/** 浮层压在锚点上的方式：`center` 居中盖住，`edge` 贴着锚点内侧边缘长出 */
export type GlassPopupOver = 'center' | 'edge'

/** 离视口边缘的最小距离（px） */
export const MARGIN = 8

/** 摆位计算的输入：锚点矩形、浮层尺寸、视口尺寸与方位偏好 */
export type GlassPopupPlacementInput = {
  anchor: { left: number, top: number, width: number, height: number }
  /** 浮层宽度 */
  w: number
  /** 浮层高度 */
  h: number
  /** 视口宽度 */
  vw: number
  /** 视口高度 */
  vh: number
  side: GlassPopupSide
  align: GlassPopupAlign
  /** 锚点与浮层之间的间距 */
  gap: number
  over?: GlassPopupOver
}

/** 摆位结果：最终坐标与实际落到的方位 */
export type GlassPopupPlacement = { x: number, y: number, side: GlassPopupSide }

/**
 * 浮层摆位的纯计算：默认贴着锚点摆放，空间不够时翻到另一侧，最后钳制在视口内。
 *
 * 与 `usePopupPosition` 的 `update()` 等价，但不读写 ref，便于单测。
 *
 * @example
 * ```ts
 * placePopup({
 *   anchor: { left: 100, top: 700, width: 80, height: 32 },
 *   w: 200,
 *   h: 160,
 *   vw: 1280,
 *   vh: 800,
 *   side: 'bottom',
 *   align: 'start',
 *   gap: 8,
 * })
 * ```
 */
export function placePopup(input: GlassPopupPlacementInput): GlassPopupPlacement {
  const { anchor, w, h, vw, vh, align, gap, over } = input
  let x = 0
  let y = 0
  let side = input.side

  if (over) {
    const cx = anchor.left + anchor.width / 2
    const cy = anchor.top + anchor.height / 2
    const bottom = anchor.top + anchor.height
    const right = anchor.left + anchor.width
    if (over === 'center') {
      side = 'bottom'
      x = cx - w / 2
      y = cy - h / 2
    }
    else {
      side = input.side
      if (side === 'top') {
        x = cx - w / 2
        y = bottom - h
      }
      else if (side === 'left') {
        x = right - w
        y = cy - h / 2
      }
      else if (side === 'right') {
        x = anchor.left
        y = cy - h / 2
      }
      else {
        x = cx - w / 2
        y = anchor.top
      }
    }
  }
  else {
    const ar = { left: anchor.left, top: anchor.top, right: anchor.left + anchor.width, bottom: anchor.top + anchor.height }
    side = input.side
    if (side === 'bottom' && ar.bottom + gap + h > vh - MARGIN && ar.top - gap - h >= MARGIN)
      side = 'top'
    else if (side === 'top' && ar.top - gap - h < MARGIN && ar.bottom + gap + h <= vh - MARGIN)
      side = 'bottom'
    else if (side === 'right' && ar.right + gap + w > vw - MARGIN && ar.left - gap - w >= MARGIN)
      side = 'left'
    else if (side === 'left' && ar.left - gap - w < MARGIN && ar.right + gap + w <= vw - MARGIN)
      side = 'right'
    if (side === 'bottom' || side === 'top') {
      const alignX = align === 'start' ? ar.left : align === 'end' ? ar.right - w : ar.left + anchor.width / 2 - w / 2
      x = alignX
      y = side === 'bottom' ? ar.bottom + gap : ar.top - gap - h
    }
    else {
      const alignY = align === 'start' ? ar.top : align === 'end' ? ar.bottom - h : ar.top + anchor.height / 2 - h / 2
      x = side === 'right' ? ar.right + gap : ar.left - gap - w
      y = alignY
    }
  }

  return {
    x: Math.min(Math.max(x, MARGIN), Math.max(MARGIN, vw - MARGIN - w)),
    y: Math.min(Math.max(y, MARGIN), Math.max(MARGIN, vh - MARGIN - h)),
    side,
  }
}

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
    const placed = placePopup({
      anchor: { left: ar.left, top: ar.top, width: ar.width, height: ar.height },
      w: c.offsetWidth,
      h: c.offsetHeight,
      vw: document.documentElement.clientWidth,
      vh: document.documentElement.clientHeight,
      side: options.side(),
      align: options.align(),
      gap: options.sideOffset(),
      over: options.over(),
    })
    side.value = placed.side
    x.value = placed.x
    y.value = placed.y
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
