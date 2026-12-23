import { describe, expect, it } from 'vitest'
import { computeRetryDelay } from './_realtime'

describe('computeRetryDelay', () => {
  it('指数退避按 2 的幂次增长', () => {
    expect(computeRetryDelay(0, 1000, 30000, true)).toBe(1000)
    expect(computeRetryDelay(1, 1000, 30000, true)).toBe(2000)
    expect(computeRetryDelay(3, 1000, 30000, true)).toBe(8000)
  })

  it('增长受 maxDelay 上限约束', () => {
    expect(computeRetryDelay(10, 1000, 30000, true)).toBe(30000)
  })

  it('关闭退避时使用固定延迟', () => {
    expect(computeRetryDelay(5, 1000, 30000, false)).toBe(1000)
  })

  it('抖动落在 [0, jitter) 区间内', () => {
    expect(computeRetryDelay(0, 1000, 30000, true, 300, () => 0)).toBe(1000)
    expect(computeRetryDelay(0, 1000, 30000, true, 300, () => 0.5)).toBe(1150)
    // 上限约束同样先于抖动叠加
    expect(computeRetryDelay(10, 1000, 30000, true, 300, () => 1)).toBe(30300)
  })
})
