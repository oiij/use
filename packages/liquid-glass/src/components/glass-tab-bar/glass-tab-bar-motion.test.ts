// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { createTabBarMotion, TAB_BAR } from './glass-tab-bar-motion'

const size = {
  w: 320,
  h: 64,
  slots: [
    { x: 32, w: 64 },
    { x: 96, w: 64 },
    { x: 160, w: 64 },
  ],
}

/** 跑若干帧，返回最后一帧 */
function run(m: ReturnType<typeof createTabBarMotion>, frames = 180, dt = 1 / 60) {
  let frame = m.step(dt)
  for (let i = 1; i < frames; i++)
    frame = m.step(dt)
  return frame
}

describe('createTabBarMotion —— 静止与布局', () => {
  it('初值就是选中的那一格', () => {
    const m = createTabBarMotion(size, 1)
    expect(m.selected).toBe(1)
    expect(m.held).toBe(false)
    expect(m.over).toBe(1)
  })

  it('几帧之后停在原地、不再动', () => {
    const m = createTabBarMotion(size, 1)
    const frame = run(m)
    expect(frame.moving).toBe(false)
    expect(frame.lens.x).toBeCloseTo(96, 1)
    expect(frame.lens.w).toBeCloseTo(64, 0)
    expect(frame.up).toBe(0)
  })

  it('重新量过之后把泡泡摆到新位置', () => {
    const m = createTabBarMotion(size, 1)
    m.layout({ w: 640, h: 64, slots: [{ x: 32, w: 64 }, { x: 160, w: 64 }] })
    const frame = run(m)
    expect(frame.lens.x).toBeCloseTo(160, 1)
  })

  it('槽位缺失时不炸，退回条的中点', () => {
    const m = createTabBarMotion({ w: 300, h: 60, slots: [] }, 0)
    const frame = run(m)
    expect(Number.isFinite(frame.lens.x)).toBe(true)
  })
})

describe('createTabBarMotion —— 按下', () => {
  it('按在格子上：拿着条、抬起透镜', () => {
    const m = createTabBarMotion(size, 0)
    expect(m.press({ x: 96, y: 32 })).toBe(true)
    expect(m.held).toBe(true)
    expect(m.over).toBe(1)
    const frame = run(m, 40)
    expect(frame.size).toBeGreaterThan(0.5)
    expect(frame.up).toBeGreaterThan(0.5)
    expect(frame.lens.grow).toBeGreaterThan(0)
  })

  it('按在格子之间是空的，不接管', () => {
    const m = createTabBarMotion(size, 0)
    expect(m.press({ x: 300, y: 32 })).toBe(false)
    expect(m.held).toBe(false)
  })

  it('禁用的格子按不下', () => {
    const m = createTabBarMotion({ ...size, slots: [{ x: 32, w: 64 }, { x: 96, w: 64, off: true }] }, 0)
    expect(m.press({ x: 96, y: 32 })).toBe(false)
  })
})

describe('createTabBarMotion —— 拖动与松手', () => {
  it('拖动时 over 跟着走，泡泡被夹在条内', () => {
    const m = createTabBarMotion(size, 0)
    m.press({ x: 32, y: 32 })
    m.move({ x: 200, y: 32 })
    expect(m.over).toBe(2)
    const frame = run(m, 30)
    // 中心不会越过最后一格的右边界减半个宽
    expect(frame.lens.x).toBeLessThanOrEqual(size.w - 32)
    expect(frame.lens.x).toBeGreaterThanOrEqual(32)
  })

  it('松手选中的是手指底下那格', () => {
    const m = createTabBarMotion(size, 0)
    m.press({ x: 32, y: 32 })
    m.move({ x: 200, y: 32 })
    expect(m.release(true)).toBe(2)
    expect(m.selected).toBe(2)
    expect(m.held).toBe(false)
    run(m)
    expect(m.step(1 / 60).lens.x).toBeCloseTo(160, 0)
  })

  it('松手不选就回到原来那格', () => {
    const m = createTabBarMotion(size, 0)
    m.press({ x: 32, y: 32 })
    m.move({ x: 200, y: 32 })
    expect(m.release(false)).toBe(0)
    expect(m.selected).toBe(0)
  })

  it('没按就松手，什么也不做', () => {
    const m = createTabBarMotion(size, 1)
    expect(m.release(true)).toBe(1)
    expect(m.selected).toBe(1)
  })

  it('松手后透镜要 hang 那么久才落下去', () => {
    const m = createTabBarMotion(size, 0)
    m.press({ x: 32, y: 32 })
    run(m, 30)
    m.release(true)
    // hang 之内还在上面
    const early = run(m, Math.floor(TAB_BAR.hang * 60 * 0.5))
    expect(early.up).toBeGreaterThan(0.2)
    // 之后落回静止
    const late = run(m, 240)
    expect(late.up).toBe(0)
    expect(late.size).toBe(0)
    expect(late.moving).toBe(false)
  })

  it('从外面选：泡泡滑过去且一直是个药丸', () => {
    const m = createTabBarMotion(size, 0)
    m.select(2)
    expect(m.selected).toBe(2)
    const frame = run(m)
    expect(frame.lens.x).toBeCloseTo(160, 1)
    expect(frame.up).toBe(0)
  })

  it('拿着的时候外面的选择不生效', () => {
    const m = createTabBarMotion(size, 0)
    m.press({ x: 32, y: 32 })
    m.select(2)
    expect(m.selected).toBe(0)
  })
})

describe('createTabBarMotion —— 帧结构', () => {
  it('bar 的缩放永不为 0（画不出负尺寸）', () => {
    const m = createTabBarMotion(size, 0)
    for (let i = 0; i < 120; i++) {
      const f = m.step(1 / 60)
      expect(f.bar.sx).toBeGreaterThan(0)
      expect(f.bar.sy).toBeGreaterThan(0)
      expect(f.up).toBeGreaterThanOrEqual(0)
      expect(f.up).toBeLessThanOrEqual(1)
      expect(f.size).toBeGreaterThanOrEqual(0)
    }
  })

  it('极大的 dt 也不产生 NaN', () => {
    const m = createTabBarMotion(size, 0)
    m.press({ x: 32, y: 32 })
    const f = m.step(1.5)
    for (const v of [f.bar.x, f.bar.y, f.bar.sx, f.bar.sy, f.lens.x, f.lens.w, f.lens.grow, f.lens.sy, f.up, f.size])
      expect(Number.isFinite(v)).toBe(true)
  })
})
