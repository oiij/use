import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { MIN_SMOOTHING_FACTOR } from './_spectrum-math'
import { spectrumRenderers } from './_spectrum-renderers'
import { useSpectrum } from './use-spectrum'

/**
 * `useElementSize` / `useDevicePixelRatio` 依赖 import 时求值的 `defaultWindow`，
 * 因此需要在导入前注入一个可改 `devicePixelRatio` 的假窗口。
 */
const env = vi.hoisted(() => {
  const fakeDocument = {
    visibilityState: 'visible',
    createElement: () => ({ innerHTML: '', content: { firstChild: null, childNodes: [] } }),
    querySelector: () => null,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  }
  const fakeWindow = {
    devicePixelRatio: 1,
    document: fakeDocument,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
  }
  vi.stubGlobal('document', fakeDocument)
  vi.stubGlobal('window', fakeWindow)
  return { fakeWindow }
})

function createFakeContext() {
  const store: Record<string | symbol, unknown> = {}
  return new Proxy(store, {
    get(target, key) {
      if (key === 'createLinearGradient')
        return () => ({ addColorStop: () => {} })
      if (!(key in target))
        target[key] = vi.fn()
      return target[key]
    },
    set(target, key, value) {
      target[key] = value
      return true
    },
  })
}

function createFakeCanvas(width = 100, height = 50) {
  const ctx = createFakeContext()
  return {
    canvas: {
      width: 0,
      height: 0,
      clientWidth: width,
      clientHeight: height,
      style: {},
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement,
    ctx,
  }
}

describe('useSpectrum', () => {
  it('render 按 dpr 同步画布尺寸并清屏', () => {
    env.fakeWindow.devicePixelRatio = 2
    const { canvas, ctx } = createFakeCanvas(100, 50)
    const canvasRef = ref(canvas)
    const dataRef = ref(new Uint8Array([10, 20, 30, 40]))

    const { render } = useSpectrum(canvasRef, dataRef, { manual: true })
    render()

    expect(canvas.width).toBe(200)
    expect(canvas.height).toBe(100)
    expect(ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0)
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 100, 50)
  })

  it('没有频率数据时只清屏、不绘制', () => {
    env.fakeWindow.devicePixelRatio = 1
    const { canvas, ctx } = createFakeCanvas()
    const canvasRef = ref(canvas)
    const dataRef = ref<Uint8Array>()

    const barSpy = vi.spyOn(spectrumRenderers, 'bar')
    const { render } = useSpectrum(canvasRef, dataRef, { manual: true })

    render()

    expect(ctx.clearRect).toHaveBeenCalledTimes(1)
    expect(barSpy).not.toHaveBeenCalled()

    barSpy.mockRestore()
  })

  it('按 type 分发给对应渲染器', () => {
    env.fakeWindow.devicePixelRatio = 1
    // 环形渲染器会构造 Path2D，node 环境需要最小桩
    vi.stubGlobal('Path2D', class Path2D {
      moveTo() {}
      lineTo() {}
      arc() {}
      closePath() {}
      quadraticCurveTo() {}
      bezierCurveTo() {}
    })
    const { canvas } = createFakeCanvas()
    const canvasRef = ref(canvas)
    const dataRef = ref(new Uint8Array([10, 20, 30, 40]))
    const typeRef = ref<'bar' | 'circle-line'>('bar')

    const barSpy = vi.spyOn(spectrumRenderers, 'bar')
    const circleLineSpy = vi.spyOn(spectrumRenderers, 'circle-line')

    const { render } = useSpectrum(canvasRef, dataRef, () => ({ type: typeRef.value }))

    render()
    expect(barSpy).toHaveBeenCalledTimes(1)
    expect(circleLineSpy).not.toHaveBeenCalled()

    typeRef.value = 'circle-line'
    render()
    expect(circleLineSpy).toHaveBeenCalledTimes(1)

    barSpy.mockRestore()
    circleLineSpy.mockRestore()
  })

  it('画布尺寸为 0 时跳过绘制', () => {
    env.fakeWindow.devicePixelRatio = 1
    const { canvas, ctx } = createFakeCanvas(0, 0)
    const canvasRef = ref(canvas)
    const dataRef = ref(new Uint8Array([1, 2, 3]))

    const { render } = useSpectrum(canvasRef, dataRef, { manual: true })
    render()

    expect(ctx.clearRect).not.toHaveBeenCalled()
  })

  it('smoothing 为 1 时首帧直接取用原始数据，之后仍缓慢跟随', () => {
    env.fakeWindow.devicePixelRatio = 1
    const { canvas } = createFakeCanvas(200, 50)
    const dataRef = ref(new Uint8Array([255, 255, 255]))
    const lineSpy = vi.spyOn(spectrumRenderers, 'line')

    const { render } = useSpectrum(ref(canvas), dataRef, { manual: true, type: 'line', smoothing: 1 })
    render()
    const first = Float32Array.from(lineSpy.mock.calls[0]![1] as Float32Array)
    expect(first[0]).toBeCloseTo(1)

    dataRef.value = new Uint8Array([0, 0, 0])
    render()
    const second = lineSpy.mock.calls[1]![1] as Float32Array
    expect(second[0]).toBeCloseTo(1 - MIN_SMOOTHING_FACTOR)

    lineSpy.mockRestore()
  })

  it('circle-line 的填充沿基圆回到起始角后闭合，而不是首尾拉弦', () => {
    env.fakeWindow.devicePixelRatio = 1
    const calls: { name: string, args: number[] }[] = []
    class RecordingPath2D {
      moveTo(...args: number[]) { calls.push({ name: 'moveTo', args }) }
      lineTo(...args: number[]) { calls.push({ name: 'lineTo', args }) }
      quadraticCurveTo(...args: number[]) { calls.push({ name: 'quadraticCurveTo', args }) }
      bezierCurveTo(...args: number[]) { calls.push({ name: 'bezierCurveTo', args }) }
      arc(x: number, y: number, radius: number, startAngle: number, endAngle: number, counterclockwise?: boolean) {
        calls.push({ name: 'arc', args: [x, y, radius, startAngle, endAngle, Number(counterclockwise ?? false)] })
      }

      closePath() { calls.push({ name: 'closePath', args: [] }) }
    }
    vi.stubGlobal('Path2D', RecordingPath2D)

    const { canvas } = createFakeCanvas(200, 200)
    const dataRef = ref(new Uint8Array([255, 200, 150, 100, 50, 20, 10, 5]))
    const startAngle = Math.PI / 2
    const endAngle = Math.PI
    const { render } = useSpectrum(ref(canvas), dataRef, {
      manual: true,
      type: 'circle-line',
      circleLineOptions: { startAngle, endAngle, fill: true, spacing: 6 },
    })
    render()

    // 填充路径是第二段：先是径向降到基圆，再沿基圆回到起始角，最后 closePath
    const arcCall = calls.find(call => call.name === 'arc')
    expect(arcCall).toBeTruthy()
    expect(arcCall!.args[4]).toBeCloseTo(startAngle)
    expect(arcCall!.args[5]).toBe(1)
    expect(calls.at(-1)?.name).toBe('closePath')

    // 部分弧两端高度归零：首点与波形末点都落在基圆上
    const baseRadius = Math.min(200, 200) * 0.3
    const head = calls[0]!
    expect(Math.hypot(head.args[0]! - 100, head.args[1]! - 100)).toBeCloseTo(baseRadius)
    const tails = calls.filter(call => call.name === 'bezierCurveTo')
    const tail = tails.at(-1)!
    expect(Math.hypot(tail.args[4]! - 100, tail.args[5]! - 100)).toBeCloseTo(baseRadius)
  })

  it('bar 按数量等分宽度，左右边距对称铺满', () => {
    env.fakeWindow.devicePixelRatio = 1
    const width = 105
    const height = 50
    const { canvas, ctx } = createFakeCanvas(width, height)
    const dataRef = ref(new Uint8Array(64).fill(200))
    const { render } = useSpectrum(ref(canvas), dataRef, { manual: true, type: 'bar' })
    render()

    const moveTos = (ctx.moveTo as unknown as { mock: { calls: number[][] } }).mock.calls
    expect(moveTos).toHaveLength(10)
    // 圆角半径 4、柱宽默认 8，用首末柱的圆角起点反推左右边距
    const left = moveTos[0]![0]! - 4
    const right = width - (moveTos.at(-1)![0]! - 4 + 8)
    expect(left).toBeCloseTo(right)
    expect(left).toBeLessThan(2)
  })

  it('circle-line 全圆时首尾闭环，末点半径与首点一致', () => {
    env.fakeWindow.devicePixelRatio = 1
    const calls: { name: string, args: number[] }[] = []
    class RecordingPath2D {
      moveTo(...args: number[]) { calls.push({ name: 'moveTo', args }) }
      lineTo(...args: number[]) { calls.push({ name: 'lineTo', args }) }
      quadraticCurveTo() {}
      bezierCurveTo(...args: number[]) { calls.push({ name: 'bezierCurveTo', args }) }
      arc(x: number, y: number, radius: number, startAngle: number, endAngle: number, counterclockwise?: boolean) {
        calls.push({ name: 'arc', args: [x, y, radius, startAngle, endAngle, Number(counterclockwise ?? false)] })
      }

      closePath() { calls.push({ name: 'closePath', args: [] }) }
    }
    vi.stubGlobal('Path2D', RecordingPath2D)

    const { canvas } = createFakeCanvas(200, 200)
    // 首点满值、末点接近 0，验证交叉淡化后接缝处半径仍然连续
    const dataRef = ref(new Uint8Array([255, 255, 10, 10]))
    const { render } = useSpectrum(ref(canvas), dataRef, { manual: true, type: 'circle-line' })
    render()

    const curves = calls.filter(call => call.name === 'bezierCurveTo')
    // 描边 4 段闭环 + 填充 4 段闭环
    expect(curves).toHaveLength(8)
    const head = calls[0]!
    const seam = curves[3]!
    expect(seam.args[4]).toBeCloseTo(head.args[0]!)
    expect(seam.args[5]).toBeCloseTo(head.args[1]!)

    // 填充内环反向整圈回到起始角
    const arcCall = calls.find(call => call.name === 'arc')
    expect(arcCall!.args[3]).toBeCloseTo(0)
    expect(arcCall!.args[4]).toBeCloseTo(Math.PI * 2)
    expect(arcCall!.args[5]).toBe(1)
  })

  it('line 的填充覆盖到画布右缘', () => {
    env.fakeWindow.devicePixelRatio = 1
    const calls: { name: string, args: number[] }[] = []
    class RecordingPath2D {
      moveTo(...args: number[]) { calls.push({ name: 'moveTo', args }) }
      lineTo(...args: number[]) { calls.push({ name: 'lineTo', args }) }
      quadraticCurveTo() {}
      bezierCurveTo(...args: number[]) { calls.push({ name: 'bezierCurveTo', args }) }
      arc() {}

      closePath() { calls.push({ name: 'closePath', args: [] }) }
    }
    vi.stubGlobal('Path2D', RecordingPath2D)

    const width = 100
    const height = 50
    const { canvas } = createFakeCanvas(width, height)
    const dataRef = ref(new Uint8Array(64).fill(128))
    const { render } = useSpectrum(ref(canvas), dataRef, {
      manual: true,
      type: 'line',
      lineOptions: { spacing: 20, fill: true },
    })
    render()

    // 填充收尾先垂直落到基线，再回到起点，第一个落点应在画布右缘
    const baselinePoint = calls.find(call => call.name === 'lineTo' && call.args[1] === height)
    expect(baselinePoint?.args[0]).toBe(width)
  })
})
