// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAdapting, pickOnGlass, readLevels } from './glass-adapt'

/** 读数的「画布内容」：由测试改写，getImageData 照它回填。 */
let paint: { r: number, g: number, b: number } = { r: 255, g: 255, b: 255 }
/** 让 getImageData 抛错，模拟跨站图片。 */
let blocked = false

function stubCanvas() {
  const ctx = {
    canvas: { width: 0, height: 0 },
    fillStyle: '',
    fillRect() {},
    drawImage() {},
    getImageData(_x: number, _y: number, w: number, h: number) {
      if (blocked)
        throw new Error('tainted')
      const data = new Uint8ClampedArray(w * h * 4)
      for (let i = 0; i < w * h; i++) {
        data[i * 4] = paint.r
        data[i * 4 + 1] = paint.g
        data[i * 4 + 2] = paint.b
        data[i * 4 + 3] = 255
      }
      return { data, width: w, height: h }
    },
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
}

beforeEach(() => {
  paint = { r: 255, g: 255, b: 255 }
  blocked = false
  vi.restoreAllMocks()
  stubCanvas()
})

const box = { x: 0, y: 0, w: 64, h: 64 }
const fakePicture = () => document.createElement('canvas')

describe('readLevels', () => {
  it('整块白色：亮度与亮部占比都是 1，没有对比与细节', () => {
    const levels = readLevels(fakePicture(), box, 1, '#fff')
    expect(levels).not.toBeNull()
    expect(levels!.luma).toBeCloseTo(1, 5)
    expect(levels!.bright).toBeCloseTo(1, 5)
    expect(levels!.contrast).toBeCloseTo(0, 5)
    expect(levels!.detail).toBeCloseTo(0, 5)
  })

  it('整块黑色：亮度与亮部占比都是 0', () => {
    paint = { r: 0, g: 0, b: 0 }
    const levels = readLevels(fakePicture(), box, 1, '#000')!
    expect(levels.luma).toBeCloseTo(0, 5)
    expect(levels.bright).toBeCloseTo(0, 5)
  })

  it('读取被跨站图片挡住时返回 null，而不是抛错', () => {
    blocked = true
    expect(readLevels(fakePicture(), box, 1, '#fff')).toBeNull()
  })
})

describe('pickOnGlass', () => {
  it('亮底用深色字', () => {
    expect(pickOnGlass({ luma: 0.85, contrast: 0.1, bright: 0.9, detail: 0.02 })).toBe('dark')
  })

  it('暗底用浅色字', () => {
    expect(pickOnGlass({ luma: 0.25, contrast: 0.1, bright: 0.1, detail: 0.02 })).toBe('light')
  })

  it('文字密集或对比高时按暗页面处理，标签转浅，配合玻璃的暗色层', () => {
    expect(pickOnGlass({ luma: 0.55, contrast: 0.5, bright: 0.4, detail: 0.6 })).toBe('light')
  })

  it('中间地带取两侧中更稳的一侧', () => {
    expect(pickOnGlass({ luma: 0.66, contrast: 0.25, bright: 0.5, detail: 0.1 })).toBe('dark')
    expect(pickOnGlass({ luma: 0.64, contrast: 0.25, bright: 0.5, detail: 0.1 })).toBe('light')
  })
})

describe('createAdapting', () => {
  const bright = { luma: 0.9, contrast: 0.05, bright: 0.95, detail: 0.02 }
  const busy = { luma: 0.5, contrast: 0.4, bright: 0.4, detail: 0.9 }

  function face() {
    return { frost: 0, dim: 0, lift: 1, gain: 1, curve: 1, saturation: 1, shadow: { alpha: 0.4 } }
  }

  it('磨砂面：文字密集处压低抬升与增益、加深投影', () => {
    const flat = createAdapting(false, false)
    flat.read({ luma: 0.9, contrast: 0.02, bright: 0.95, detail: 0 })
    flat.step(0.016, true)
    const a = face()
    flat.apply(a)

    const text = createAdapting(false, false)
    text.read(busy)
    text.step(0.016, true)
    const b = face()
    text.apply(b)

    expect(b.gain).toBeLessThan(a.gain)
    expect(b.curve).toBeLessThan(a.curve)
    expect(b.saturation).toBeLessThan(a.saturation)
    expect(b.shadow.alpha).toBeGreaterThan(a.shadow.alpha)
  })

  it('读数变化很小时不再有事可做', () => {
    const adapting = createAdapting(false, false)
    expect(adapting.read(bright)).toBe(true)
    expect(adapting.read({ ...bright, luma: bright.luma + 0.001 })).toBe(false)
  })

  it('清透面：读过页面之前不给页面明暗，之后给出（tone 说的是页面，不是标签）', () => {
    const adapting = createAdapting(true, false)
    expect(adapting.tone()).toBeNull()
    adapting.read(bright)
    adapting.step(0.016, true)
    // 亮的平页面 → 页面算 light，标签于是取深色（见 pickOnGlass）。
    expect(adapting.tone()).toBe('light')
  })

  it('清透面的暗色层只给暗页面', () => {
    const onBright = createAdapting(true, false)
    onBright.read({ luma: 0.95, contrast: 0.05, bright: 1, detail: 0 })
    onBright.step(0.016, true)
    const a = face()
    onBright.apply(a)

    const onDark = createAdapting(true, true)
    // 中等亮度的页面，且文字密集：页面算暗、标签转浅，才需要那层暗色。
    onDark.read({ luma: 0.55, contrast: 0.4, bright: 0.4, detail: 0.8 })
    onDark.step(0.016, true)
    const b = face()
    onDark.apply(b)

    // 亮页面不要暗层（标签转深）；暗页面才有，且随亮度统计给出。
    expect(a.dim).toBeLessThan(0.01)
    expect(b.dim).toBeGreaterThan(0.1)
  })

  it('steady 收敛后 step 返回 false，读数首帧用 still 立刻到位', () => {
    const adapting = createAdapting(false, false)
    adapting.read(busy)
    expect(adapting.step(0.016, true)).toBe(false)
  })
})
