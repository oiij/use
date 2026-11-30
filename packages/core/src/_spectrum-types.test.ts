import { describe, expect, it } from 'vitest'
import { resolveSpectrumOptions } from './_spectrum-types'

describe('resolveSpectrumOptions', () => {
  it('应用默认值', () => {
    const config = resolveSpectrumOptions()

    expect(config.type).toBe('bar')
    expect(config.color).toBe('#00FFAA')
    expect(config.shadow).toBe(true)
    expect(config.smoothing).toBe(0.5)
    expect(config.maxHeightRatio).toBe(0.8)
    expect(config.manual).toBe(false)
    expect(config.bar).toEqual({ width: 8, minHeight: 8, spacing: 2, radius: 4 })
    expect(config.line).toEqual({ width: 1, spacing: 20, smoothness: 0.5, fill: true })
  })

  it('越界数值会被限制在合法范围', () => {
    const config = resolveSpectrumOptions({
      type: 'line',
      smoothing: 2,
      maxHeightRatio: -1,
      lineOptions: { spacing: 0, smoothness: 5 },
    })

    expect(config.smoothing).toBe(1)
    expect(config.maxHeightRatio).toBe(0)
    expect(config.line.spacing).toBe(1)
    expect(config.line.smoothness).toBe(1)
  })

  it('环形半径非正数时回退为 undefined', () => {
    const config = resolveSpectrumOptions({
      type: 'circle-line',
      circleLineOptions: { radius: -10 },
    })

    expect(config.circleLine.radius).toBeUndefined()
    expect(config.circleLine.endAngle).toBeCloseTo(Math.PI * 2)
  })
})
