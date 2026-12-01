import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { lon2xyz } from './math'

describe('lon2xyz', () => {
  it('经纬度均为 0 时返回 X 轴正方向', () => {
    const result = lon2xyz(1, 0, 0)
    expect(result.x).toBeCloseTo(1)
    expect(result.y).toBeCloseTo(0)
    expect(result.z).toBeCloseTo(0)
  })

  it('纬度为 90 时返回 Y 轴正方向', () => {
    const result = lon2xyz(2, 0, 90)
    expect(result.x).toBeCloseTo(0)
    expect(result.y).toBeCloseTo(2)
    expect(result.z).toBeCloseTo(0)
  })

  it('offset 按比例放大坐标', () => {
    expect(lon2xyz(1, 0, 0, 2).x).toBeCloseTo(2)
  })

  it('返回 Vector3 实例', () => {
    expect(lon2xyz(1, 0, 0)).toBeInstanceOf(Vector3)
  })
})
