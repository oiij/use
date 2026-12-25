import { describe, expect, it } from 'vitest'
import {
  GROUP_MAX_VISIBLE,
  groupMetrics,
  groupMetricsForPx,
  layoutCharacterGroup,
  participantsFromMembers,
  STACK_OVERLAP,
} from './group'
import { CHARACTER_SIZES } from './identity'

describe('layoutCharacterGroup', () => {
  it('按默认重叠比例排出偏移与总宽', () => {
    const layout = layoutCharacterGroup(3, 32)
    expect(layout.overlap).toBe(STACK_OVERLAP)
    expect(layout.offsets).toEqual([0, 32 * (1 - STACK_OVERLAP), 32 * (1 - STACK_OVERLAP) * 2])
    expect(layout.width).toBeCloseTo(32 * (1 - STACK_OVERLAP) * 2 + 32, 6)
  })

  it('预留溢出位时总宽多一个步长', () => {
    const plain = layoutCharacterGroup(3, 32)
    const withOverflow = layoutCharacterGroup(3, 32, { withOverflow: true })
    const step = 32 * (1 - STACK_OVERLAP)
    expect(withOverflow.width).toBeCloseTo(plain.width + step, 6)
    // 偏移不受溢出位影响，溢出位只占末尾一格
    expect(withOverflow.offsets).toEqual(plain.offsets)
  })

  it('接受自定义重叠比例', () => {
    const layout = layoutCharacterGroup(2, 40, { overlap: 0.5 })
    expect(layout.overlap).toBe(0.5)
    expect(layout.offsets).toEqual([0, 20])
    expect(layout.width).toBe(60)
  })

  it('空群组没有偏移也没有宽度', () => {
    expect(layoutCharacterGroup(0, 32)).toEqual({ offsets: [], overlap: STACK_OVERLAP, width: 0 })
    expect(layoutCharacterGroup(-2, 32).offsets).toEqual([])
  })
})

describe('groupMetrics', () => {
  it('每个档位都能取到像素与比例', () => {
    for (const [size, px] of Object.entries(CHARACTER_SIZES)) {
      const metrics = groupMetrics(size as keyof typeof CHARACTER_SIZES)
      expect(metrics.sizePx).toBe(px)
      expect(metrics.overlap).toBeGreaterThan(0)
      expect(metrics.maxVisible).toBeGreaterThanOrEqual(2)
    }
  })

  it('小尺寸重叠更狠、显示更少的脸', () => {
    expect(groupMetrics('xs').maxVisible).toBe(2)
    expect(groupMetrics('xs').overlap).toBeGreaterThan(groupMetrics('md').overlap)
    expect(groupMetrics('xl').overlap).toBeLessThan(groupMetrics('md').overlap)
  })
})

describe('groupMetricsForPx', () => {
  it('取最接近的档位而不是向下取整', () => {
    expect(groupMetricsForPx(34).sizePx).toBe(CHARACTER_SIZES.md)
    expect(groupMetricsForPx(38).sizePx).toBe(CHARACTER_SIZES.lg)
    expect(groupMetricsForPx(18).sizePx).toBe(CHARACTER_SIZES.xs)
  })

  it('40–80 之间的尺寸落到 lg，需要更细的比例时用 sizePx 直传布局', () => {
    expect(groupMetricsForPx(56).sizePx).toBe(CHARACTER_SIZES.lg)
    const layout = layoutCharacterGroup(3, 56, { overlap: groupMetricsForPx(56).overlap })
    expect(layout.width).toBeCloseTo(56 * (1 - groupMetrics('lg').overlap) * 2 + 56, 6)
  })
})

describe('participantsFromMembers', () => {
  const members = Array.from({ length: 5 }, (_, i) => ({ id: `m-${i}` }))

  it('默认最多绘制三张脸', () => {
    const { visible, hidden } = participantsFromMembers(members)
    expect(visible).toHaveLength(GROUP_MAX_VISIBLE)
    expect(hidden).toBe(2)
  })

  it('max 为 0 或负数时全部折叠', () => {
    expect(participantsFromMembers(members, 0)).toEqual({ visible: [], hidden: 5 })
    expect(participantsFromMembers(members, -3)).toEqual({ visible: [], hidden: 5 })
  })

  it('max 超过成员数时没有隐藏项', () => {
    expect(participantsFromMembers(members, 10).hidden).toBe(0)
  })
})
