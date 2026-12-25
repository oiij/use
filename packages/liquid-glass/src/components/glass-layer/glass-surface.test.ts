import { describe, expect, it } from 'vitest'
import {
  CLEAR,
  DEFAULT_SURFACE,
  FACE_ROOM,
  faceOf,
  frameOf,
  FROSTED,
  HYBRID,
  labelsOn,
} from './glass-surface'

describe('labelsOn', () => {
  it('太淡的颜色不给字色', () => {
    expect(labelsOn([0, 0, 0], 0.44)).toBeNull()
    expect(labelsOn([0, 0, 0], 0.45)).toBe('light')
  })

  it('深色上给浅字、浅色上给深字', () => {
    expect(labelsOn([0, 0, 0], 1)).toBe('light')
    expect(labelsOn([1, 1, 1], 1)).toBe('dark')
  })

  it('中间地带不猜，交给调用方', () => {
    // luma 落在 0.52…0.78 之间
    expect(labelsOn([0.65, 0.65, 0.65], 1)).toBeNull()
  })

  it('按亮度权重算，不是简单平均', () => {
    // 纯绿 luma 0.7152 → 中间；同样的“平均亮度”放在红上 luma 只有 0.2126 → 浅字
    expect(labelsOn([0, 1, 0], 1)).toBeNull()
    expect(labelsOn([1, 0, 0], 1)).toBe('light')
  })
})

describe('frameOf', () => {
  it('浅色页用 FROSTED.light 的四个值', () => {
    const { shine, sheen, hairline, hairlineCap } = FROSTED.light
    expect(frameOf(false)).toEqual({ shine, sheen, hairline, hairlineCap, body: 1 })
  })

  it('深色页用 FROSTED.dark：外线只在两侧，上下收掉', () => {
    expect(frameOf(true).hairlineCap).toBe(FROSTED.dark.hairlineCap)
    expect(frameOf(true).hairlineCap).toBe(0)
    expect(frameOf(true).shine).toBe(FROSTED.dark.shine)
  })

  it('body 可传，默认 1', () => {
    expect(frameOf(false, 0.4).body).toBe(0.4)
  })
})

describe('faceOf —— clear', () => {
  const face = faceOf('clear', 320, 44, false)

  it('清透面没有磨砂，色调是恒等的', () => {
    expect(face.frost).toBe(0)
    expect(face.lift).toBe(0)
    expect(face.gain).toBe(1)
    expect(face.curve).toBe(0)
    expect(face.saturation).toBe(1)
    expect(face.split).toBe(CLEAR.split)
  })

  it('弯与拉用 CLEAR 的份额，并按短边设上限', () => {
    expect(face.bezel).toBe(Math.min(20, 44 * CLEAR.bezel))
    expect(face.pull).toBe(Math.min(CLEAR.pull, 120 / 44))
  })

  it('光用 CLEAR 的那套', () => {
    expect(face.shine).toBe(CLEAR.light.shine)
    expect(face.hairline).toBe(CLEAR.light.hairline)
  })
})

describe('faceOf —— frosted', () => {
  it('amount 就是材质本来的样子时，frost 缺省；缺省即 FROSTED.frost', () => {
    const face = faceOf('frosted', 320, 44, false, false, 0.5)
    // 它是契约的一部分，不是巧合：引擎读 `face.frost ?? FROSTED.frost`，
    // 画布留白也必须照此兜底，否则默认磨砂卡会被切成硬边。
    expect(face.frost).toBeUndefined()
    expect(face.frost ?? FROSTED.frost).toBe(FROSTED.frost)
    expect(face.gain).toBe(FROSTED.light.gain)
  })

  it('更糊：frost 显式给出来并变大、浅色页提亮跟着涨、gain 与 curve 收、饱和降', () => {
    const more = faceOf('frosted', 320, 44, false, false, 0.8)
    expect(more.frost!).toBeGreaterThan(FROSTED.frost)
    expect(more.gain!).toBeLessThan(FROSTED.light.gain)
    expect(more.curve!).toBeLessThan(FROSTED.light.curve)
    expect(more.saturation!).toBeLessThan(FROSTED.light.saturation)
  })

  it('深色页不被 amount 提亮，只收范围', () => {
    const face = faceOf('frosted', 320, 44, true, false, 0.8)
    expect(face.lift).toBe(FROSTED.dark.lift)
    expect(face.gain).toBeLessThan(FROSTED.dark.gain)
  })
})

describe('faceOf —— hybrid', () => {
  it('浅色页让光跟着指针走，并整体更亮', () => {
    const face = faceOf('hybrid', 320, 44, false)
    expect(face.follow).toBe(HYBRID.follow)
    expect(face.kitLight).toBeUndefined()
    expect(face.shine).toBe(FROSTED.light.shine * HYBRID.shine)
  })

  it('深色页压暗主体，光交给 kit 自己画（同上游 hybrid && !dark）', () => {
    const face = faceOf('hybrid', 320, 44, true)
    expect(face.gain).toBe(HYBRID.dark.gain)
    expect(face.curve).toBe(HYBRID.dark.curve)
    // 暗色页不保留 follow：`kitLight` 一给，引擎就走「光由 kit 画」的那条路（uFaceAim = -1），
    // 面本身不再自己打光、也不在自己周围画线（hairline 归零）。照上游做，否则整个拇指会被面打成亮块。
    expect(face.follow).toBeUndefined()
    expect(face.kitLight).toBe(0.6)
    expect(face.hairline).toBe(0)
    expect(face.shine).toBe(FROSTED.dark.shine * HYBRID.shine)
  })
})

describe('faceOf —— 几何', () => {
  it('条子矮时用控件的投影，宽面板用面板的', () => {
    expect(faceOf('hybrid', 320, 44, false).shadow).toMatchObject(FROSTED.shadow.control)
    expect(faceOf('hybrid', 320, 320, false).shadow).toMatchObject(FROSTED.shadow.panel)
  })

  it('浮起来的玻璃投影更深，深色页再深一档', () => {
    expect(faceOf('hybrid', 320, 44, false, true).shadow).toMatchObject(FROSTED.shadow.floating)
    expect(faceOf('hybrid', 320, 44, true, true).shadow).toMatchObject(FROSTED.shadow.floatingDark)
  })

  it('bezel 不超过 20px，pull 不超过 1（清透面除外）', () => {
    const big = faceOf('frosted', 400, 400, false)
    expect(big.bezel).toBe(20)
    expect(faceOf('frosted', 40, 40, false).pull).toBe(1)
  })

  it('面相同时，尺寸只经由投影与几何影响结果', () => {
    const a = faceOf('frosted', 300, 60, false)
    const b = faceOf('frosted', 600, 60, false)
    expect(a.frost).toBe(b.frost)
    expect(a.bezel).toBe(b.bezel)
    expect(a.shadow).toEqual(b.shadow)
  })
})

describe('常量', () => {
  it('默认表面是 hybrid，吸色留白与引擎的 FACE_REACH 同值', () => {
    expect(DEFAULT_SURFACE).toBe('hybrid')
    expect(FACE_ROOM).toBe(84)
  })
})
