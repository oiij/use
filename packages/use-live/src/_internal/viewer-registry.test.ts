import { describe, expect, it } from 'vitest'
import { createViewerRegistry } from './viewer-registry'

describe('观众表', () => {
  it('按加入顺序列出并去重', () => {
    const registry = createViewerRegistry(3)
    expect(registry.add('p1')).toBe(true)
    expect(registry.add('p2')).toBe(true)
    expect(registry.add('p1')).toBe(false)
    expect(registry.list().map(viewer => viewer.key)).toEqual(['p1', 'p2'])
    expect(registry.size).toBe(2)
  })

  it('空标识不占位', () => {
    const registry = createViewerRegistry(2)
    expect(registry.add('')).toBe(false)
    expect(registry.size).toBe(0)
  })

  it('达到上限后拒绝新观众，满员标记同步翻转', () => {
    const registry = createViewerRegistry(2)
    expect(registry.add('p1')).toBe(true)
    expect(registry.full).toBe(false)
    expect(registry.add('p2')).toBe(true)
    expect(registry.full).toBe(true)
    expect(registry.add('p3')).toBe(false)
    expect(registry.size).toBe(2)
  })

  it('上限为 0 表示不限', () => {
    const registry = createViewerRegistry(0)
    for (let index = 0; index < 50; index += 1) {
      expect(registry.add(`p${index}`)).toBe(true)
    }
    expect(registry.full).toBe(false)
    expect(registry.size).toBe(50)
  })

  it('移除与清空', () => {
    const registry = createViewerRegistry(2)
    registry.add('p1')
    registry.add('p2')
    registry.remove('p1')
    expect(registry.size).toBe(1)
    expect(registry.full).toBe(false)
    registry.clear()
    expect(registry.size).toBe(0)
    expect(registry.list()).toEqual([])
  })

  it('上限可以是函数，配置变化后立即生效', () => {
    let limit = 1
    const registry = createViewerRegistry(() => limit)
    expect(registry.add('p1')).toBe(true)
    expect(registry.add('p2')).toBe(false)
    limit = 2
    expect(registry.add('p2')).toBe(true)
    expect(registry.full).toBe(true)
  })
})
