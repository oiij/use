import type { SpectrumPath } from './_spectrum-math'
import { describe, expect, it } from 'vitest'
import { getMeterCount, MIN_SMOOTHING_FACTOR, resampleInto, smoothInto, traceSmoothCurve, traceSmoothRing, traceSmoothRingClosed } from './_spectrum-math'

type PathCall = {
  name: string
  args: number[]
}

function createPathRecorder() {
  const calls: PathCall[] = []
  const path: SpectrumPath = {
    moveTo: (x, y) => calls.push({ name: 'moveTo', args: [x, y] }),
    lineTo: (x, y) => calls.push({ name: 'lineTo', args: [x, y] }),
    quadraticCurveTo: (cpx, cpy, x, y) => calls.push({ name: 'quadraticCurveTo', args: [cpx, cpy, x, y] }),
    bezierCurveTo: (cp1x, cp1y, cp2x, cp2y, x, y) => calls.push({ name: 'bezierCurveTo', args: [cp1x, cp1y, cp2x, cp2y, x, y] }),
    arc: (x, y, radius, startAngle, endAngle, counterclockwise) => calls.push({ name: 'arc', args: [x, y, radius, startAngle, endAngle, Number(counterclockwise ?? true)] }),
    closePath: () => calls.push({ name: 'closePath', args: [] }),
  }
  return { path, calls }
}

describe('smoothInto', () => {
  it('smoothing 为 0 时直接跟随原始数据并归一化', () => {
    const target = new Float32Array(3)
    smoothInto(target, new Uint8Array([0, 128, 255]), 0)
    expect(target[0]).toBe(0)
    expect(target[1]).toBeCloseTo(128 / 255)
    expect(target[2]).toBe(1)
  })

  it('smoothing 为 1 时仍以最小系数跟随，不会完全冻结', () => {
    const target = new Float32Array(2)
    smoothInto(target, new Uint8Array([255, 255]), 1)
    expect(target[0]).toBeCloseTo(MIN_SMOOTHING_FACTOR)
    expect(target[1]).toBeCloseTo(MIN_SMOOTHING_FACTOR)
  })

  it('seed 为 true 时忽略平滑系数直接取用原始数据', () => {
    const target = new Float32Array(3)
    smoothInto(target, new Uint8Array([0, 128, 255]), 1, true)
    expect(target[0]).toBe(0)
    expect(target[1]).toBeCloseTo(128 / 255)
    expect(target[2]).toBe(1)
  })

  it('smoothing 为 0.5 时向目标值靠拢一半', () => {
    const target = new Float32Array(1)
    smoothInto(target, new Uint8Array([255]), 0.5)
    expect(target[0]).toBeCloseTo(0.5)
    smoothInto(target, new Uint8Array([255]), 0.5)
    expect(target[0]).toBeCloseTo(0.75)
  })

  it('目标值衰减到 0', () => {
    const target = new Float32Array([1])
    smoothInto(target, new Uint8Array([0]), 0)
    expect(target[0]).toBe(0)
  })
})

describe('resampleInto', () => {
  it('按目标长度等距取样', () => {
    const target = new Float32Array(2)
    resampleInto(target, new Float32Array([0, 0.5, 1]))
    expect(Array.from(target)).toEqual([0, 0.5])
  })

  it('目标缓冲为空时不做任何事', () => {
    const target = new Float32Array(0)
    expect(() => resampleInto(target, new Float32Array([1, 2]))).not.toThrow()
  })
})

describe('getMeterCount', () => {
  it('按元素宽度与间距计算数量', () => {
    expect(getMeterCount(100, 8, 2)).toBe(10)
    expect(getMeterCount(100, 0, 20)).toBe(5)
  })

  it('长度为 0 或步长为 0 时返回 0', () => {
    expect(getMeterCount(0, 8, 2)).toBe(0)
    expect(getMeterCount(100, 0, 0)).toBe(0)
    expect(getMeterCount(100, -1, 1)).toBe(0)
  })
})

describe('traceSmoothCurve', () => {
  it('从首点开始并以末点结束，不遗漏首段', () => {
    const { path, calls } = createPathRecorder()
    traceSmoothCurve(path, [{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 0 }], 0.5)

    expect(calls[0]).toEqual({ name: 'moveTo', args: [0, 0] })
    const curves = calls.filter(call => call.name === 'bezierCurveTo')
    expect(curves).toHaveLength(2)
    expect(curves[0]?.args.slice(-2)).toEqual([10, 10])
    expect(curves[1]?.args.slice(-2)).toEqual([20, 0])
  })

  it('没有采样点时不产生任何指令', () => {
    const { path, calls } = createPathRecorder()
    traceSmoothCurve(path, [], 0.5)
    expect(calls).toHaveLength(0)
  })
})

describe('traceSmoothRingClosed', () => {
  it('包含首尾相接段，最后一段终点回到首点', () => {
    const { path, calls } = createPathRecorder()
    const points = Array.from({ length: 4 }, (_, index) => ({ angle: index * Math.PI / 2, radius: 10 }))
    traceSmoothRingClosed(path, 0, 0, points, 0.5)

    expect(calls[0]?.name).toBe('moveTo')
    const curves = calls.filter(call => call.name === 'bezierCurveTo')
    expect(curves).toHaveLength(4)
    expect(curves[3]?.args[4]).toBeCloseTo(calls[0]?.args[0] ?? 0)
    expect(curves[3]?.args[5]).toBeCloseTo(calls[0]?.args[1] ?? 0)
  })

  it('采样点不足 3 个时不产生任何指令', () => {
    const { path, calls } = createPathRecorder()
    traceSmoothRingClosed(path, 0, 0, [{ angle: 0, radius: 10 }, { angle: Math.PI, radius: 10 }], 0.5)
    expect(calls).toHaveLength(0)
  })
})

describe('traceSmoothRing', () => {
  it('从首点开始并以末点结束', () => {
    const { path, calls } = createPathRecorder()
    traceSmoothRing(path, 0, 0, [{ angle: 0, radius: 10 }, { angle: Math.PI / 2, radius: 20 }, { angle: Math.PI, radius: 10 }], 0.5)

    expect(calls[0]?.name).toBe('moveTo')
    expect(calls[0]?.args[0]).toBeCloseTo(10)
    expect(calls[0]?.args[1]).toBeCloseTo(0)

    const curves = calls.filter(call => call.name === 'bezierCurveTo')
    expect(curves).toHaveLength(2)
    expect(curves[1]?.args[4]).toBeCloseTo(-10)
    expect(curves[1]?.args[5]).toBeCloseTo(0)
  })
})
