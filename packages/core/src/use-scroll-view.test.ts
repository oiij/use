import { describe, expect, it } from 'vitest'
import { resolveScrollPosition } from './use-scroll-view'

describe('resolveScrollPosition', () => {
  it('已在首端且起始方向无隐藏内容时不产生额外间距', () => {
    expect(resolveScrollPosition(0, 500, 10, -400, 24)).toBe(0)
  })

  it('起始方向存在隐藏内容时留出间距', () => {
    expect(resolveScrollPosition(100, 500, 0, -400, 24)).toBe(76)
  })

  it('结束方向存在隐藏内容时留出间距', () => {
    expect(resolveScrollPosition(100, 500, 300, 0, 24)).toBe(124)
  })

  it('已在末端且结束方向无隐藏内容时不越界、不产生额外间距', () => {
    expect(resolveScrollPosition(500, 500, 300, 0, 24)).toBe(500)
  })

  it('元素已完整可见且距两侧足够时保持不动', () => {
    expect(resolveScrollPosition(100, 500, 100, -100, 24)).toBe(100)
  })
})
