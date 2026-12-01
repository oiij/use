import type { SheetColumn } from './types'
import { describe, expect, it } from 'vitest'
import { createSheet, TYPE_MAP } from './export'

describe('type-map 映射表', () => {
  it('xlsx / csv 映射到正确的 MIME 类型', () => {
    expect(TYPE_MAP.xlsx).toContain('spreadsheetml')
    expect(TYPE_MAP.csv).toBe('text/csv')
  })

  it('只导出 xlsx / csv 两种', () => {
    expect(Object.keys(TYPE_MAP)).toEqual(['xlsx', 'csv'])
  })
})

describe('createSheet', () => {
  it('按列配置和数据生成 WriteSheet', () => {
    const columns: SheetColumn<{ name: string, age: number }>[] = [
      { key: 'name', header: '姓名' },
      { key: 'age', header: '年龄' },
    ]
    const data = [
      { name: '张三', age: 18 },
      { name: '李四', age: 20 },
    ]

    const sheet = createSheet('员工信息', columns, data)

    expect(sheet.name).toBe('员工信息')
    expect(sheet.rows).toEqual([
      ['姓名', '年龄'],
      ['张三', 18],
      ['李四', 20],
    ])
  })

  it('transform / value / rowSpan 列配置生效', () => {
    type Row = { dept: string, first: string, last: string, age: number }

    const columns: SheetColumn<Row>[] = [
      { key: 'dept', header: '部门', rowSpan: (_item, i) => i === 0 ? 2 : 1 },
      { header: '全名', value: item => `${item.first} ${item.last}` },
      { key: 'age', header: '年龄', transform: v => `**${v}**` },
    ]
    const data: Row[] = [
      { dept: '技术部', first: '张', last: '三', age: 18 },
      { dept: '技术部', first: '李', last: '四', age: 20 },
    ]

    const sheet = createSheet('部门', columns, data)

    expect(sheet.name).toBe('部门')
    expect(sheet.rows).toEqual([
      ['部门', '全名', '年龄'],
      ['技术部', '张 三', '**18**'],
      ['技术部', '李 四', '**20**'],
    ])
    expect(sheet.merges).toEqual([
      { startRow: 1, endRow: 2, startCol: 0, endCol: 0 },
    ])
  })

  it('options 会覆盖 transformData 生成的 rows / merges', () => {
    const sheet = createSheet(
      '测试',
      [{ key: 'a', header: 'A' }],
      [{ a: 1 }],
      { rows: [['A'], [999]], merges: [] },
    )
    expect(sheet.rows).toEqual([['A'], [999]])
  })
})
