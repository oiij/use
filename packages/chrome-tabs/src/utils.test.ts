import type { TabsOption } from './types'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import {
  resolveActiveIndex,
  resolveBoolean,
  resolveContent,
  resolveFirstEnabledIndex,
  resolveLastEnabledIndex,
  resolveNextEnabledIndex,
  resolveShowLine,
} from './utils'

const options: TabsOption[] = [
  { key: 'a', label: 'A' },
  { key: 'b', label: 'B', disabled: true },
  { key: 'c', label: 'C' },
]

describe('resolveActiveIndex', () => {
  it('value 为 undefined 或 null 时返回 -1', () => {
    expect(resolveActiveIndex(options, undefined)).toBe(-1)
    expect(resolveActiveIndex(options, null)).toBe(-1)
  })

  it('options 为空时返回 -1', () => {
    expect(resolveActiveIndex(undefined, 'a')).toBe(-1)
    expect(resolveActiveIndex([], 'a')).toBe(-1)
  })

  it('支持 0 / 空字符串等假值键', () => {
    expect(resolveActiveIndex([{ key: 0, label: 'zero' }], 0)).toBe(0)
    expect(resolveActiveIndex([{ key: '', label: 'empty' }], '')).toBe(0)
  })

  it('未命中时返回 -1', () => {
    expect(resolveActiveIndex(options, 'missing')).toBe(-1)
  })

  it('命中时返回对应索引', () => {
    expect(resolveActiveIndex(options, 'c')).toBe(2)
  })
})

describe('resolveBoolean', () => {
  it('布尔值直接返回', () => {
    expect(resolveBoolean(true, 'a', 0)).toBe(true)
    expect(resolveBoolean(false, 'a', 0)).toBe(false)
  })

  it('未提供时返回 false', () => {
    expect(resolveBoolean(undefined, 'a', 0)).toBe(false)
  })

  it('函数形式以 key 与 index 调用', () => {
    expect(resolveBoolean((key, index) => key === 'b' && index === 1, 'b', 1)).toBe(true)
  })
})

describe('resolveContent', () => {
  it('静态内容直接返回', () => {
    expect(resolveContent('label', 'a', 0)).toBe('label')
  })

  it('函数形式以 key 与 index 调用', () => {
    const vnode = h('span', 'label')
    expect(resolveContent(() => vnode, 'a', 0)).toBe(vnode)
  })

  it('未提供时返回 undefined', () => {
    expect(resolveContent(undefined, 'a', 0)).toBeUndefined()
  })
})

describe('resolveShowLine', () => {
  it('无激活项时不展示分隔线', () => {
    expect(resolveShowLine(-1, 0)).toBe(false)
    expect(resolveShowLine(-1, 3)).toBe(false)
  })

  it('激活项与其前一项不展示分隔线', () => {
    expect(resolveShowLine(2, 2)).toBe(false)
    expect(resolveShowLine(2, 1)).toBe(false)
    expect(resolveShowLine(2, 0)).toBe(true)
    expect(resolveShowLine(2, 3)).toBe(true)
  })
})

describe('resolveFirstEnabledIndex / resolveLastEnabledIndex', () => {
  it('返回首个与最后一个可用项', () => {
    expect(resolveFirstEnabledIndex(options)).toBe(0)
    expect(resolveLastEnabledIndex(options)).toBe(2)
  })

  it('全部禁用或为空时返回 -1', () => {
    const allDisabled: TabsOption[] = [
      { key: 'a', label: 'A', disabled: true },
      { key: 'b', label: 'B', disabled: true },
    ]
    expect(resolveFirstEnabledIndex(allDisabled)).toBe(-1)
    expect(resolveLastEnabledIndex(allDisabled)).toBe(-1)
    expect(resolveFirstEnabledIndex(undefined)).toBe(-1)
    expect(resolveLastEnabledIndex([])).toBe(-1)
  })
})

describe('resolveNextEnabledIndex', () => {
  it('跳过禁用项', () => {
    expect(resolveNextEnabledIndex(options, 0, 1)).toBe(2)
  })

  it('支持循环', () => {
    expect(resolveNextEnabledIndex(options, 2, 1)).toBe(0)
    expect(resolveNextEnabledIndex(options, 0, -1)).toBe(2)
  })

  it('全部禁用或为空时返回 -1', () => {
    expect(resolveNextEnabledIndex([{ key: 'a', label: 'A', disabled: true }], 0, 1)).toBe(-1)
    expect(resolveNextEnabledIndex([], 0, 1)).toBe(-1)
  })
})
