import { describe, expect, it } from 'vitest'
import { PRESS, pressedLens, sliderOptics, stepSpring } from './physics'

const rest = { w: 120, h: 40 }
const lens = { w: 260, h: 180 }

describe('stepSpring', () => {
  it('临界阻尼不越冲，停在目标上', () => {
    const s = { x: 0, v: 0 }
    let overshoot = 0
    for (let i = 0; i < 240; i++) {
      stepSpring(s, 1, 16, 1, 1 / 60)
      overshoot = Math.max(overshoot, s.x - 1)
    }
    expect(overshoot).toBeLessThan(1e-9)
    expect(s.x).toBe(1)
    expect(s.v).toBe(0)
  })

  it('欠阻尼会冲过目标再回来', () => {
    const s = { x: 0, v: 0 }
    let peak = 0
    for (let i = 0; i < 60; i++) {
      stepSpring(s, 1, 16, PRESS.zeta, 1 / 60)
      peak = Math.max(peak, s.x)
    }
    expect(peak).toBeGreaterThan(1.01)
  })

  it('收敛后精确吸附并报「不动了」', () => {
    const s = { x: 0, v: 0 }
    let moving = true
    let frames = 0
    while (moving && frames < 600) {
      moving = stepSpring(s, 1, 16, 0.6, 1 / 60)
      frames++
    }
    expect(moving).toBe(false)
    expect(s.x).toBe(1)
    expect(s.v).toBe(0)
    // 吸附后再走也不会漂走
    expect(stepSpring(s, 1, 16, 0.6, 1 / 60)).toBe(false)
    expect(s.x).toBe(1)
  })

  it('目标为 0 时也收敛，且吸附门限按目标量级缩放', () => {
    const s = { x: 30, v: 0 }
    let frames = 0
    while (stepSpring(s, 0, 16, 0.6, 1 / 60) && frames < 600)
      frames++
    expect(s.x).toBe(0)
    expect(frames).toBeLessThan(600)
  })
})

describe('pressedLens', () => {
  it('没按下去时是静止的药丸', () => {
    const l = pressedLens(0, rest, lens, 0, sliderOptics)
    expect(l.hx).toBe(60)
    expect(l.hy).toBe(20)
    expect(l.frost).toBe(0)
    expect(l.blurCenter).toBe(sliderOptics.blurCenter)
  })

  it('按下到底时撑成那块大透镜，圆角收到角落以内', () => {
    const l = pressedLens(1, rest, lens, 0, sliderOptics)
    expect(l.hx).toBe(130)
    expect(l.hy).toBe(90)
    expect(l.radius).toBe(Math.min(sliderOptics.cornerRadius, 89))
    expect(l.bevel).toBe(sliderOptics.bevelWidth)
  })

  it('磨砂随按下化掉：静止是磨砂时按下就清透', () => {
    const atRest = pressedLens(0, rest, lens, 1, sliderOptics)
    expect(atRest.frost).toBe(1)
    expect(atRest.disp).toBe(0)
    // 边缘光不归零：全磨砂也留 4% 底光，否则边会整条消失
    expect(atRest.rim).toBeCloseTo(sliderOptics.rimIntensity * 0.04, 12)
    expect(atRest.caustic).toBe(0)
    expect(atRest.inner).toBe(0)
    expect(atRest.topRefl).toBe(0)
    expect(atRest.shadowOpacity).toBe(0)

    const pressed = pressedLens(1, rest, lens, 1, sliderOptics)
    expect(pressed.frost).toBe(0)
    expect(pressed.disp).toBe(sliderOptics.dispersion)
    expect(pressed.inner).toBe(sliderOptics.innerShading)
    expect(pressed.shadowOpacity).toBeGreaterThan(0)
  })

  it('回弹越冲只放到 1.15，收手只放到 -0.12', () => {
    const over = pressedLens(2, rest, lens, 0, sliderOptics)
    const capped = pressedLens(1.15, rest, lens, 0, sliderOptics)
    expect(over.hx).toBe(capped.hx)
    expect(over.hy).toBe(capped.hy)

    const under = pressedLens(-1, rest, lens, 0, sliderOptics)
    const floor = pressedLens(-0.12, rest, lens, 0, sliderOptics)
    expect(under.hx).toBe(floor.hx)
  })

  it('bevel 不小于 2（矮药丸也留得住边缘光）', () => {
    const thin = pressedLens(0, { w: 40, h: 4 }, lens, 0, sliderOptics)
    expect(thin.bevel).toBe(2)
  })

  it('每个字段都是有限数', () => {
    for (const p of [-0.2, 0, 0.37, 1, 1.3]) {
      const l = pressedLens(p, rest, lens, 0.4, sliderOptics)
      for (const [k, v] of Object.entries(l)) {
        if (typeof v === 'number')
          expect(Number.isFinite(v), `${k} @ press=${p}`).toBe(true)
      }
    }
  })
})
