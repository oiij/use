import type { CellValue, MergeRange } from 'hucre'

/**
 * 表格列配置
 *
 * 定义表格中的每一列，包含数据键、列标题、自定义值获取、转换函数以及合并单元格规则。
 */
export type SheetColumn<T extends Record<string, any>> = {
  /**
   * 数据键名，对应数据对象上的字段。省略时必须提供 `value` 字段
   */
  key?: keyof T
  /**
   * 列标题（第一行显示的表头）
   */
  header: string
  /**
   * 自定义值获取方式：函数（接收 item + index）或点号分隔的嵌套路径字符串
   *
   * @example
   * ```ts
   * { value: item => `[${item.sex}]` }
   * { value: 'profile.gender' }
   * ```
   */
  value?: string | ((item: T, index: number) => CellValue)
  /**
   * 单元格值转换函数，在值被获取之后调用
   *
   * @param value - 原始值（可能为 null）
   * @param item - 当前数据行
   * @param index - 行索引
   */
  transform?: (value: CellValue | null, item: T, index: number) => CellValue
  /**
   * 行合并单元格数。大于 1 时向下合并 `rowSpan - 1` 行
   */
  rowSpan?: number | ((item: T, index: number) => number)
  /**
   * 列合并单元格数。大于 1 时向右合并 `colSpan - 1` 列
   */
  colSpan?: number | ((item: T, index: number) => number)
}

/**
 * 表格列配置数组类型
 */
export type SheetColumns<T extends Record<string, any>> = SheetColumn<T>[]

/**
 * transformData 返回结果
 */
export type TransformResult<T extends Record<string, any>> = {
  /** 列标题数组 */
  headers: string[]
  /** 数据单元格二维数组（仅数据行，不含标题） */
  cells: CellValue[][]
  /** 完整表格数据（标题 + 数据） */
  rows: CellValue[][]
  /** 合并单元格范围 */
  merges: MergeRange[]
  /** 原始数据（透传，方便链式调用） */
  data: T[]
}
