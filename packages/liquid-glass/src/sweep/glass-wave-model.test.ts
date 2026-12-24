import { describe, expect, it } from 'vitest'
import {
  COVER_ZONE,
  LUMPS,
  LIGHT_PALETTES,
  PALETTES,
  bezierEase,
  defaultStyle,
  duration,
  hexToRgb,
  lightPalette,
  lightSinglePalette,
  makeParticles,
  newFront,
  oklab,
  particleAt,
  rgbToHex,
  rimLumps,
  singlePalette,
  smooth,
  waveFront,
} from './glass-wave-model'

const source = { x: 100, y: 200, w: 300, h: 120 }
const page = { w: 1000, h: 700 }

describe('hexToRgb / rgbToHex', () => {
  it('互转回到大写六位', () => {
    expect(rgbToHex(hexToRgb('#ff8800'))).toBe('#FF8800')
    expect(rgbToHex(hexToRgb('3366CC'))).toBe('#3366CC')
    expect(hexToRgb('#000102')).toEqual([0, 1, 2])
  })

  it('补零不丢位', () => {
    expect(rgbToHex([0, 0, 5])).toBe('#000005')
  })
})

describe('smooth', () => {
  it('两端与越界都钳住', () => {
    expect(smooth(0, 1, -3)).toBe(0)
    expect(smooth(0, 1, 0)).toBe(0)
    expect(smooth(0, 1, 1)).toBe(1)
    expect(smooth(0, 1, 9)).toBe(1)
  })

  it('中点 0.5，且单调', () => {
    expect(smooth(0, 1, 0.5)).toBeCloseTo(0.5, 12)
    let prev = -1
    for (let i = 0; i <= 20; i++) {
      const v = smooth(0.2, 0.8, i / 20)
      expect(v).toBeGreaterThanOrEqual(prev)
      prev = v
    }
  })
})

describe('bezierEase', () => {
  const ease = bezierEase(0.22, 1, 0.36, 1)

  it('端点与越界', () => {
    expect(ease(-0.5)).toBe(0)
    expect(ease(0)).toBe(0)
    expect(ease(1)).toBe(1)
    expect(ease(2)).toBe(1)
  })

  it('单调递增，中点过半（这是先快后慢的曲线）', () => {
    let prev = 0
    for (let i = 1; i <= 50; i++) {
      const v = ease(i / 50)
      expect(v).toBeGreaterThanOrEqual(prev - 1e-9)
      prev = v
    }
    expect(ease(0.5)).toBeGreaterThan(0.75)
  })

  it('线性曲线就是恒等', () => {
    const linear = bezierEase(0.333, 0.333, 0.667, 0.667)
    for (const x of [0.1, 0.25, 0.5, 0.9])
      expect(linear(x)).toBeCloseTo(x, 2)
  })
})

describe('duration / defaultStyle', () => {
  it('中心型比竖向更久，且自带一套专属参数', () => {
    const v = defaultStyle('vertical')
    const c = defaultStyle('center')
    expect(duration(c)).toBeGreaterThan(duration(v))
    expect(c.type).toBe('center')
    expect(v.type).toBe('vertical')
    expect(c.palette).toBe(PALETTES.green)
    expect(v.palette).toBe(PALETTES.colorful)
  })

  it('横向与竖向只差类型，其余一致', () => {
    const { type: _a, ...v } = defaultStyle('vertical')
    const { type: _b, ...h } = defaultStyle('horizontal')
    expect(h).toEqual(v)
  })

  it('时长包含预备段', () => {
    const s = defaultStyle('vertical')
    expect(duration(s)).toBeGreaterThan(s.anticipation)
  })
})

describe('waveFront', () => {
  const style = defaultStyle('vertical')

  it('起点还没发出：半径最小、无能量、无边缘光', () => {
    const f = waveFront(0, source, page.w, page.h, style)
    expect(f.launched).toBe(false)
    expect(f.energy).toBe(0)
    expect(f.rim).toBe(0)
    expect(f.moved).toBe(0)
    expect(f.radius).toBeLessThan(Math.min(source.w, source.h))
  })

  it('终点已经越过整页、边缘光收干净', () => {
    const f = waveFront(1, source, page.w, page.h, style)
    expect(f.launched).toBe(true)
    expect(f.hasCleared).toBe(true)
    expect(f.rim).toBeCloseTo(0, 6)
    expect(f.energy).toBe(0)
    expect(f.radius).toBeGreaterThan(Math.hypot(page.w, page.h) * 0.5)
  })

  it('预备段先吸一口气（半径收小），发出后一路变大', () => {
    const s = defaultStyle('vertical')
    const dur = duration(s)
    const at0 = waveFront(0, source, page.w, page.h, s).radius
    // 吸入完成、还没发出的那一帧
    const inhaled = waveFront((s.anticipation * 0.999) / dur, source, page.w, page.h, s)
    expect(inhaled.launched).toBe(false)
    expect(inhaled.radius).toBeLessThan(at0)
    expect(at0 - inhaled.radius).toBeCloseTo(s.inhale, 0)

    const radii: number[] = []
    for (let i = 0; i <= 20; i++)
      radii.push(waveFront(((s.anticipation + (i / 20) * s.travel) / dur), source, page.w, page.h, s).radius)
    for (let i = 1; i < radii.length; i++)
      expect(radii[i]!).toBeGreaterThanOrEqual(radii[i - 1]! - 1e-9)
  })

  it('给 out 就填同一个对象，不新建', () => {
    const out = newFront()
    const f = waveFront(0.4, source, page.w, page.h, style, null, out)
    expect(f).toBe(out)
    expect(out.moved).toBeGreaterThan(0)
    // 不给 out 则每次都是新对象
    const a = waveFront(0.4, source, page.w, page.h, style)
    const b = waveFront(0.4, source, page.w, page.h, style)
    expect(a).not.toBe(b)
    expect(a.moved).toBe(b.moved)
  })

  it('中心型是环：带 hold、没有脊柱', () => {
    const c = defaultStyle('center')
    const f = waveFront(0.3, source, page.w, page.h, c)
    expect(f.ring).toBe(true)
    expect(f.hold).toBe(Math.min(source.w, source.h) / 2)
    expect(f.spine).toBe(0)
  })

  it('横向型沿 y 走：sideways 为真', () => {
    const f = waveFront(0.3, source, page.w, page.h, defaultStyle('horizontal'))
    expect(f.sideways).toBe(true)
    expect(f.ring).toBe(false)
  })

  it('focus 把前沿朝按下的那侧转过去，但不越 0.45 弧度', () => {
    const mid = waveFront(0.3, source, page.w, page.h, style)
    const left = waveFront(0.3, source, page.w, page.h, style, { x: 0, y: 260 })
    const far = waveFront(0.3, source, page.w, page.h, style, { x: -100000, y: 260 })
    expect(left.tilt).toBeLessThan(mid.tilt)
    expect(Math.abs(far.tilt - mid.tilt)).toBeLessThanOrEqual(0.45 + 1e-9)
  })

  it('cover 区随 swell 一起算进「清透」的判定', () => {
    expect(COVER_ZONE).toBeGreaterThan(0)
    const style2 = { ...style, swell: 0 }
    const early = waveFront(0.4, source, page.w, page.h, style2)
    expect(early.radius).toBeGreaterThan(Math.min(source.w, source.h))
  })
})

describe('makeParticles / particleAt', () => {
  const style = defaultStyle('vertical')

  it('点数是 particleCount，字段都有限且确定', () => {
    const ps = makeParticles(style)
    expect(ps).toHaveLength(style.particleCount)
    for (const p of ps) {
      for (const [k, v] of Object.entries(p)) {
        if (typeof v === 'number')
          expect(Number.isFinite(v), k).toBe(true)
      }
      expect(Math.abs(p.column)).toBeLessThanOrEqual(0.92)
      expect(p.size).toBeGreaterThan(0)
    }
    expect(makeParticles(style)).toEqual(ps)
  })

  it('发射前从页面外飞进来，发射后散开', () => {
    const ps = makeParticles(style)
    const before = waveFront(0.01, source, page.w, page.h, style)
    const after = waveFront(0.6, source, page.w, page.h, style)
    expect(before.launched).toBe(false)
    expect(after.launched).toBe(true)
    const spot = particleAt(ps[0]!, after, source, style)
    expect(Number.isFinite(spot.x)).toBe(true)
    expect(Number.isFinite(spot.y)).toBe(true)
    expect(spot.a).toBeGreaterThanOrEqual(0)
  })

  it('寿命走完就不亮了', () => {
    const ps = makeParticles(style)
    const f = { ...waveFront(0.99, source, page.w, page.h, style) }
    f.launched = true
    f.flying = style.particleLife * 2
    for (const p of ps.slice(0, 8))
      expect(particleAt(p, f, source, style).a).toBe(0)
  })

  it('给 out 就填同一个，可逐帧复用', () => {
    const ps = makeParticles(style)
    const f = waveFront(0.5, source, page.w, page.h, style)
    const spot = { x: 0, y: 0, a: 0 }
    expect(particleAt(ps[0]!, f, source, style, spot)).toBe(spot)
  })
})

describe('rimLumps', () => {
  it('填的是一块共享缓冲：长度固定、值有限、下一次调用会覆盖', () => {
    const first = rimLumps(0.3, page.w, page.h, 62, 0.6)
    expect(first).toHaveLength(LUMPS * 3)
    const snapshot = Array.from(first)
    expect(snapshot.every(v => Number.isFinite(v))).toBe(true)

    const second = rimLumps(0.9, page.w, page.h, 62, 0.6)
    // 同一块缓冲（帧循环靠这个免掉每帧分配）
    expect(second).toBe(first)
    expect(Array.from(second)).not.toEqual(snapshot)
  })
})

describe('调色与色彩', () => {
  const luma = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!

  it('单色板：原色在两头，前面亮一线、后面深一档', () => {
    const c: [number, number, number] = [10, 20, 30]
    const p = singlePalette(c)
    expect(p.colors[0]).toEqual(c)
    expect(p.colors[2]).toEqual(c)
    expect(luma(p.colors[1]!)).toBeGreaterThan(luma(c))
    expect(luma(p.colors[3]!)).toBeLessThan(luma(c))
    expect(luma(p.ahead)).toBeGreaterThan(luma(c))
    expect(luma(p.behind)).toBeLessThan(luma(c))
  })

  it('浅色版单色板：前方不再提亮（白底上会读成奶白圈）', () => {
    const c: [number, number, number] = [10, 20, 30]
    expect(lightSinglePalette(c).ahead).toEqual(c)
  })

  it('内置板换成它自己的浅色版，自定义板原样返回', () => {
    expect(lightPalette(PALETTES.ocean)).toBe(LIGHT_PALETTES.ocean)
    expect(lightPalette(PALETTES.colorful)).toBe(LIGHT_PALETTES.colorful)
    const custom = singlePalette([1, 2, 3])
    expect(lightPalette(custom)).toBe(custom)
  })

  it('oklab：黑在原点附近，白 L 接近 1', () => {
    const black = oklab([0, 0, 0])
    expect(Math.abs(black[0])).toBeLessThan(1e-6)
    const white = oklab([255, 255, 255])
    expect(white[0]).toBeCloseTo(1, 1)
    expect(Math.abs(white[1])).toBeLessThan(0.02)
    expect(Math.abs(white[2])).toBeLessThan(0.02)
  })
})
