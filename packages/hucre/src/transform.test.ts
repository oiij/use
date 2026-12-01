import type { SheetColumn } from './types'
import { describe, expect, it, vi } from 'vitest'
import { getNestedValue, transformData } from './transform'

type Row = Record<string, any>

describe('getNestedValue', () => {
  it('单层 key 正常取值', () => {
    expect(getNestedValue({ a: 1 }, 'a')).toBe(1)
  })

  it('点号路径读取嵌套值', () => {
    expect(getNestedValue({ user: { profile: { name: '张三' } } }, 'user.profile.name')).toBe('张三')
  })

  it('中间层不存在时返回 null', () => {
    expect(getNestedValue({ user: {} }, 'user.age')).toBe(null)
    expect(getNestedValue({ user: null }, 'user.age')).toBe(null)
    expect(getNestedValue({}, 'a.b.c')).toBe(null)
  })

  it('空 key 返回 null', () => {
    expect(getNestedValue({ a: 1 }, '')).toBe(null)
  })
})

describe('transformData — 基础取值', () => {
  const columns: SheetColumn<Row>[] = [
    { key: 'name', header: '姓名' },
    { key: 'age', header: '年龄' },
  ]

  it('按 key 直接取值', () => {
    const r = transformData(columns, [{ name: '张三', age: 18 }, { name: '李四', age: 20 }])
    expect(r.headers).toEqual(['姓名', '年龄'])
    expect(r.cells).toEqual([['张三', 18], ['李四', 20]])
    expect(r.rows).toEqual([['姓名', '年龄'], ['张三', 18], ['李四', 20]])
    expect(r.merges).toEqual([])
  })

  it('透传原始 data', () => {
    const data = [{ name: '张三', age: 18 }]
    const r = transformData(columns, data)
    expect(r.data).toBe(data)
  })
})

describe('transformData — value 覆盖', () => {
  it('value 函数优先于 key', () => {
    const r = transformData(
      [{ key: 'name', header: '姓名' }, { header: '性别', value: item => `[${item.sex}]` }],
      [{ name: '张三', sex: '男' }, { name: '李四', sex: '女' }],
    )
    expect(r.cells).toEqual([['张三', '[男]'], ['李四', '[女]']])
  })

  it('value 点号路径读取嵌套值', () => {
    const r = transformData(
      [
        { key: 'name', header: '姓名' },
        { header: '嵌套值', value: 'profile.gender' },
      ],
      [{ name: '张三', profile: { gender: '男性' } }, { name: '李四', profile: {} }],
    )
    expect(r.cells).toEqual([['张三', '男性'], ['李四', null]])
  })

  it('value 字符串不含点号时不做路径解析（值为 null）', () => {
    const r = transformData(
      [{ header: '值', value: 'name' }],
      [{ name: '张三' }],
    )
    expect(r.cells).toEqual([[null]])
  })

  it('完全没有 key，只靠 value 函数', () => {
    const r = transformData(
      [
        { header: '序号', value: (_item, index) => index + 1 },
        { header: '全名', value: item => `${item.first} ${item.last}` },
      ],
      [{ first: '张', last: '三' }, { first: '李', last: '四' }],
    )
    expect(r.cells).toEqual([[1, '张 三'], [2, '李 四']])
  })
})

describe('transformData — transform 转换', () => {
  it('transform 对 key 取值做二次转换', () => {
    const r = transformData(
      [{ key: 'sex', header: '性别', transform: v => v === '男' ? '男性' : '女性' }],
      [{ sex: '男' }, { sex: '女' }],
    )
    expect(r.cells).toEqual([['男性'], ['女性']])
  })

  it('transform 对 value 函数结果做二次转换', () => {
    const r = transformData(
      [
        {
          header: '名大写',
          value: item => item.name,
          transform: v => String(v).toUpperCase(),
        },
      ],
      [{ name: 'zhangsan' }],
    )
    expect(r.cells).toEqual([['ZHANGSAN']])
  })

  it('transform 接收原始值、item、index 三参数', () => {
    const fn = vi.fn().mockReturnValue('x')
    transformData(
      [{ key: 'a', header: 'A', transform: fn }],
      [{ a: 1 }, { a: 2 }],
    )
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenCalledWith(1, { a: 1 }, 0)
    expect(fn).toHaveBeenCalledWith(2, { a: 2 }, 1)
  })
})

describe('transformData — colSpan 列合并', () => {
  it('单行 colSpan=2 生成一个 merge，且后续列索引正确跳过', () => {
    const r = transformData(
      [{ header: 'A' }, { header: 'B+C', colSpan: 2 }],
      [{ a: 1, b: 2, c: 3 }],
    )
    expect(r.merges).toEqual([{ startRow: 1, endRow: 1, startCol: 1, endCol: 2 }])
  })

  it('两列连续 colSpan=2 时不产生重叠（应该是 col 0-1 / col 2-3，不是 0-1 / 1-2）', () => {
    const r = transformData(
      [
        { header: 'A', colSpan: 2 },
        { header: 'B', colSpan: 2 },
        { header: 'C' },
        { header: 'D' },
      ],
      [{}],
    )
    expect(r.merges).toEqual([
      { startRow: 1, endRow: 1, startCol: 0, endCol: 1 },
      { startRow: 1, endRow: 1, startCol: 2, endCol: 3 },
    ])
  })
})

describe('transformData — rowSpan 行合并', () => {
  it('函数声明首行 rowSpan=2，3 行数据 → 1 个 merge', () => {
    const r = transformData(
      [
        { key: 'dept', header: '部门', rowSpan: (_item, i) => i === 0 ? 2 : 1 },
        { key: 'name', header: '姓名' },
      ],
      [
        { dept: '技术部', name: '张三' },
        { dept: '技术部', name: '李四' },
        { dept: '产品部', name: '王五' },
      ],
    )
    expect(r.merges).toEqual([
      { startRow: 1, endRow: 2, startCol: 0, endCol: 0 },
    ])
  })

  it('常量 rowSpan=2（每行都声明），3 行数据 → 2 个 merge（第二个越界但允许）', () => {
    const r = transformData(
      [
        { key: 'dept', header: '部门', rowSpan: 2 },
        { key: 'name', header: '姓名' },
      ],
      [
        { dept: '技术部', name: '张三' },
        { dept: '技术部', name: '李四' },
        { dept: '产品部', name: '王五' },
      ],
    )
    expect(r.merges).toEqual([
      { startRow: 1, endRow: 2, startCol: 0, endCol: 0 },
      { startRow: 3, endRow: 4, startCol: 0, endCol: 0 },
    ])
  })

  it('多块连续 rowSpan（i=0 合并 2，i=2 合并 2）', () => {
    const r = transformData(
      [
        { key: 'dept', header: '部门', rowSpan: (_item, i) => (i === 0 || i === 2) ? 2 : 1 },
        { key: 'name', header: '姓名' },
      ],
      Array.from({ length: 4 }).map((_, i) => ({ dept: `D${i < 2 ? 1 : 2}`, name: `N${i}` })),
    )
    expect(r.merges).toEqual([
      { startRow: 1, endRow: 2, startCol: 0, endCol: 0 },
      { startRow: 3, endRow: 4, startCol: 0, endCol: 0 },
    ])
  })

  it('多列各自独立 rowSpan（不是全局共用 blockUntil）', () => {
    const r = transformData(
      [
        { key: 'dept', header: '部门', rowSpan: (_item, i) => i === 0 ? 2 : 1 },
        { key: 'team', header: '小组', rowSpan: (_item, i) => i === 0 ? 3 : 1 },
        { key: 'name', header: '姓名' },
      ],
      [
        { dept: 'D', team: 'T1', name: 'A' },
        { dept: 'D', team: 'T1', name: 'B' },
        { dept: 'E', team: 'T1', name: 'C' },
      ],
    )
    expect(r.merges).toEqual([
      { startRow: 1, endRow: 2, startCol: 0, endCol: 0 },
      { startRow: 1, endRow: 3, startCol: 1, endCol: 1 },
    ])
  })

  it('rowSpan 超出数据末尾时 MergeRange 允许越界', () => {
    const r = transformData(
      [{ key: 'dept', header: '部门', rowSpan: 5 }, { key: 'name', header: '姓名' }],
      [{ dept: 'D', name: 'A' }],
    )
    expect(r.merges).toEqual([{ startRow: 1, endRow: 5, startCol: 0, endCol: 0 }])
  })

  it('rowSpan<=1 不生成 merge', () => {
    const r = transformData(
      [{ key: 'dept', header: '部门', rowSpan: 0 }, { key: 'name', header: '姓名' }],
      [{ dept: 'D', name: 'A' }],
    )
    expect(r.merges).toEqual([])
  })

  it('6 行常量 rowSpan=2 → 3 个连续 merge 块', () => {
    const r = transformData(
      [{ key: 'g', header: '组', rowSpan: 2 }, { key: 'n', header: '姓名' }],
      Array.from({ length: 6 }).map((_, i) => ({ g: `G${i}`, n: `N${i}` })),
    )
    expect(r.merges).toEqual([
      { startRow: 1, endRow: 2, startCol: 0, endCol: 0 },
      { startRow: 3, endRow: 4, startCol: 0, endCol: 0 },
      { startRow: 5, endRow: 6, startCol: 0, endCol: 0 },
    ])
  })
})

describe('transformData — colSpan + rowSpan L 形', () => {
  it('同一列同时 rowSpan=2 + colSpan=2，2 行数据', () => {
    const r = transformData(
      [
        { header: 'X', colSpan: 2, rowSpan: 2 },
        { header: 'Y' },
        { header: 'Z' },
      ],
      [{}, {}],
    )
    // colSpan 每行都触发（2 行 → 2 个），rowSpan 按列独立（col 0 → 1 个）
    expect(r.merges).toEqual([
      { startRow: 1, endRow: 1, startCol: 0, endCol: 1 },
      { startRow: 2, endRow: 2, startCol: 0, endCol: 1 },
      { startRow: 1, endRow: 2, startCol: 0, endCol: 0 },
    ])
  })
})

describe('transformData — 边界输入', () => {
  it('空 data → 只有 headers，cells 为空', () => {
    const r = transformData([{ key: 'name', header: '姓名' }], [])
    expect(r.headers).toEqual(['姓名'])
    expect(r.cells).toEqual([])
    expect(r.rows).toEqual([['姓名']])
    expect(r.merges).toEqual([])
  })

  it('空 columns → 每行只有空数组', () => {
    const r = transformData([], [{ name: '张三' }])
    expect(r.headers).toEqual([])
    expect(r.cells).toEqual([[]])
    expect(r.rows).toEqual([[], []])
    expect(r.merges).toEqual([])
  })
})
