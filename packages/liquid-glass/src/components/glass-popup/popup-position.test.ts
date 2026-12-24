import { describe, expect, it } from 'vitest'
import { MARGIN, placePopup } from './popup-position'

const viewport = { w: 200, h: 160, vw: 1280, vh: 800, gap: 8 }

describe('placePopup', () => {
  it('空间足够时贴着锚点的下沿', () => {
    const placed = placePopup({ ...viewport, anchor: { left: 100, top: 100, width: 80, height: 32 }, side: 'bottom', align: 'start' })
    expect(placed).toEqual({ x: 100, y: 140, side: 'bottom' })
  })

  it('下方放不下、上方放得下时翻到上方', () => {
    const placed = placePopup({ ...viewport, anchor: { left: 100, top: 700, width: 80, height: 32 }, side: 'bottom', align: 'start' })
    expect(placed).toEqual({ x: 100, y: 532, side: 'top' })
  })

  it('两侧都放不下时保持原方位并钳制进视口', () => {
    const placed = placePopup({ ...viewport, vh: 300, anchor: { left: 100, top: 100, width: 80, height: 32 }, side: 'bottom', align: 'start' })
    // 下沿 140 会溢出 300 - 8 - 160 = 132，钳制后贴着底边。
    expect(placed).toEqual({ x: 100, y: 132, side: 'bottom' })
  })

  it('右侧放不下时翻到左侧', () => {
    const placed = placePopup({ ...viewport, vw: 400, anchor: { left: 300, top: 100, width: 80, height: 32 }, side: 'right', align: 'start' })
    expect(placed).toEqual({ x: 92, y: 100, side: 'left' })
  })

  it('左侧放不下时翻到右侧', () => {
    const placed = placePopup({ ...viewport, vw: 400, anchor: { left: 50, top: 100, width: 80, height: 32 }, side: 'left', align: 'start' })
    expect(placed).toEqual({ x: 138, y: 100, side: 'right' })
  })

  it('横向对齐三种方式', () => {
    const anchor = { left: 100, top: 100, width: 80, height: 32 }
    const start = placePopup({ ...viewport, anchor, side: 'bottom', align: 'start' })
    const center = placePopup({ ...viewport, anchor, side: 'bottom', align: 'center' })
    const end = placePopup({ ...viewport, anchor, side: 'bottom', align: 'end' })
    // end 时 x = 锚点右沿 - 200 = -20，被钳到 MARGIN。
    expect([start.x, center.x, end.x]).toEqual([100, 40, 8])
  })

  it('纵向对齐三种方式', () => {
    const anchor = { left: 100, top: 300, width: 80, height: 32 }
    const start = placePopup({ ...viewport, anchor, side: 'right', align: 'start' })
    const center = placePopup({ ...viewport, anchor, side: 'right', align: 'center' })
    const end = placePopup({ ...viewport, anchor, side: 'right', align: 'end' })
    expect([start.y, center.y, end.y]).toEqual([300, 236, 172])
  })

  it('over=center 压在锚点中心并报 bottom', () => {
    const placed = placePopup({ ...viewport, anchor: { left: 600, top: 400, width: 80, height: 40 }, side: 'top', align: 'start', over: 'center' })
    expect(placed).toEqual({ x: 540, y: 340, side: 'bottom' })
  })

  it('over=edge 保持方位，从锚点内侧边缘长出', () => {
    const anchor = { left: 600, top: 400, width: 80, height: 40 }
    const top = placePopup({ ...viewport, anchor, side: 'top', align: 'start', over: 'edge' })
    const left = placePopup({ ...viewport, anchor, side: 'left', align: 'start', over: 'edge' })
    const right = placePopup({ ...viewport, anchor, side: 'right', align: 'start', over: 'edge' })
    const bottom = placePopup({ ...viewport, anchor, side: 'bottom', align: 'start', over: 'edge' })
    expect(top).toEqual({ x: 540, y: 280, side: 'top' })
    expect(left).toEqual({ x: 480, y: 340, side: 'left' })
    expect(right).toEqual({ x: 600, y: 340, side: 'right' })
    expect(bottom).toEqual({ x: 540, y: 400, side: 'bottom' })
  })

  it('浮层比视口还大时钳到左上内边距', () => {
    const placed = placePopup({ anchor: { left: 10, top: 10, width: 20, height: 20 }, w: 2000, h: 1600, vw: 800, vh: 600, side: 'bottom', align: 'start', gap: 8 })
    expect(placed).toEqual({ x: MARGIN, y: MARGIN, side: 'bottom' })
  })
})
