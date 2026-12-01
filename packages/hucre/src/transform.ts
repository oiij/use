import type { CellValue, MergeRange } from 'hucre'
import type { SheetColumn, SheetColumns, TransformResult } from './types'

/**
 * 获取嵌套对象的属性值
 *
 * @param obj - 目标对象
 * @param key - 属性路径，支持点号分隔（如 `'profile.gender'`）
 * @returns 属性值，不存在则返回 `null`
 *
 * @example
 * ```ts
 * getNestedValue({ user: { profile: { name: '张三' } } }, 'user.profile.name') // '张三'
 * getNestedValue({ user: {} }, 'user.age') // null
 * ```
 */
export function getNestedValue(obj: Record<string, any>, key: string): unknown {
  if (!key)
    return null
  const result = key.split('.').reduce<unknown>((acc, curr) => {
    if (acc && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[curr]
    }
    return null
  }, obj)
  return result ?? null
}

/**
 * 计算列中某个单元格的实际值
 */
function resolveCellValue<T extends Record<string, any>>(
  column: SheetColumn<T>,
  item: T,
  index: number,
): CellValue | null {
  // 1. 通过 key 取值
  let value: CellValue | null = column.key !== undefined
    ? (item[column.key] as CellValue)
    : null

  // 2. value 函数覆盖
  if (typeof column.value === 'function') {
    value = column.value(item, index)
  }
  // 3. value 字符串（点号路径）覆盖
  else if (typeof column.value === 'string' && column.value.includes('.')) {
    value = getNestedValue(item, column.value) as CellValue
  }

  // 4. transform 转换
  if (typeof column.transform === 'function') {
    value = column.transform(value, item, index)
  }

  return value
}

/**
 * 获取列合并单元格配置
 */
function resolveMerge<T extends Record<string, any>>(
  column: SheetColumn<T>,
  item: T,
  index: number,
): { rowSpan: number, colSpan: number } {
  const rowSpan = typeof column.rowSpan === 'function'
    ? column.rowSpan(item, index)
    : (column.rowSpan ?? 1)
  const colSpan = typeof column.colSpan === 'function'
    ? column.colSpan(item, index)
    : (column.colSpan ?? 1)
  return { rowSpan, colSpan }
}

/**
 * 转换数据为表格格式
 *
 * 从 JSON 数据数组根据列配置生成标题行 + 数据行 + 合并单元格范围。
 *
 * @param columns - 列配置数组
 * @param data - 数据数组
 * @returns 转换结果，包含 headers / cells / rows / merges / data
 *
 * @example
 * ```ts
 * const columns = [
 *   { key: 'name', header: '姓名' },
 *   { key: 'age', header: '年龄' },
 *   {
 *     header: '性别',
 *     value: item => item.sex === 'M' ? '男性' : '女性',
 *   },
 * ]
 *
 * const result = transformData(columns, [
 *   { name: '张三', age: 18, sex: 'M' },
 *   { name: '李四', age: 20, sex: 'F' },
 * ])
 *
 * // result.headers  ['姓名', '年龄', '性别']
 * // result.cells    [['张三', 18, '男性'], ['李四', 20, '女性']]
 * // result.rows     [['姓名', '年龄', '性别'], ['张三', 18, '男性'], ['李四', 20, '女性']]
 * // result.merges   []
 * ```
 */
export function transformData<T extends Record<string, any>>(
  columns: SheetColumns<T>,
  data: T[],
): TransformResult<T> {
  const headers: string[] = columns.map(c => c.header)
  const cells: CellValue[][] = []
  const merges: MergeRange[] = []

  data.forEach((item, rowIndex) => {
    const row: CellValue[] = []
    let colIndex = 0

    columns.forEach((column) => {
      const value = resolveCellValue(column, item, rowIndex)
      row.push(value)

      const { colSpan } = resolveMerge(column, item, rowIndex)

      // colSpan: 向右合并 colSpan - 1 列
      if (colSpan > 1) {
        merges.push({
          startRow: rowIndex + 1,
          endRow: rowIndex + 1,
          startCol: colIndex,
          endCol: colIndex + colSpan - 1,
        })
        // 跳过被当前列 colSpan 占用的后续列索引
        colIndex += colSpan
      }
      else {
        colIndex += 1
      }
    })

    cells.push(row)
  })

  // rowSpan: 每列独立处理（跨块时）
  // rowSpan 语义：当前行向下合并 rowSpan - 1 行 → 覆盖 [rowIndex, rowIndex + rowSpan - 1] 共 rowSpan 行（0-based data index）
  // blockUntil: 0-based data index 上限，用来跳过已被合并覆盖的后续行
  // MergeRange.startRow / endRow: 1-based 行号（包含表头），所以 endRow = rowIndex + rowSpan
  for (let colIndex = 0; colIndex < columns.length; colIndex++) {
    const col = columns[colIndex]!
    let blockUntil = -1 // 0-based data index 上限
    data.forEach((item, rowIndex) => {
      const rowSpan = typeof col.rowSpan === 'function'
        ? col.rowSpan(item, rowIndex)
        : (col.rowSpan ?? 1)
      if (rowSpan > 1 && rowIndex > blockUntil) {
        merges.push({
          startRow: rowIndex + 1, // 1-based
          endRow: rowIndex + rowSpan, // 1-based
          startCol: colIndex,
          endCol: colIndex,
        })
        blockUntil = rowIndex + rowSpan - 1 // 0-based data index 上限
      }
    })
  }

  return {
    headers,
    cells,
    rows: [headers, ...cells],
    merges,
    data,
  }
}
