import type { CsvWriteOptions, WriteOptions, WriteSheet } from 'hucre'
import type { SheetColumns } from './types'
import { saveAs } from 'file-saver'
import { writeCsv } from 'hucre/csv'
import { writeXlsx } from 'hucre/xlsx'
import { transformData } from './transform'

/**
 * 文件类型到 MIME 类型的映射
 */
export const TYPE_MAP = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
} as const

/**
 * 支持的文件导出类型
 */
export type ExportType = keyof typeof TYPE_MAP

/**
 * 创建工作表配置
 *
 * 根据列配置和原始数据生成 WriteSheet，可直接传入 `createWorkbook` / `createXlsx`。
 *
 * @param name - 工作表名称
 * @param columns - 列配置数组
 * @param data - 数据数组
 * @param options - 额外的 WriteSheet 选项（会覆盖自动生成的 rows / merges）
 * @returns WriteSheet 配置对象
 *
 * @example
 * ```ts
 * import { createSheet } from '@oiij/hucre'
 *
 * const sheet = createSheet('员工信息', [
 *   { key: 'name', header: '姓名' },
 *   { key: 'age', header: '年龄' },
 * ], [
 *   { name: '张三', age: 18 },
 *   { name: '李四', age: 20 },
 * ])
 * ```
 */
export function createSheet<T extends Record<string, any>>(
  name: string,
  columns: SheetColumns<T>,
  data: T[],
  options?: Partial<WriteSheet>,
): WriteSheet {
  const { rows, merges } = transformData(columns, data)
  return {
    name,
    rows,
    merges,
    ...options,
  }
}

/**
 * 创建 XLSX 工作簿（异步）
 *
 * @param sheets - 工作表配置数组（来自 `createSheet`）
 * @param options - 写入选项
 * @returns XLSX 二进制数据的 Promise
 *
 * @example
 * ```ts
 * import { createSheet, createXlsx, exportWorkbook } from '@oiij/hucre'
 *
 * const sheet = createSheet('员工信息', columns, data)
 * const workbook = await createXlsx([sheet])
 * exportWorkbook(workbook, '员工信息', 'xlsx')
 * ```
 */
export async function createXlsx(
  sheets: WriteSheet[],
  options?: WriteOptions,
): Promise<Uint8Array> {
  return await writeXlsx({ sheets, ...options })
}

/**
 * 创建 CSV 文件（异步）
 *
 * @param columns - 列配置数组
 * @param data - 数据数组
 * @param options - CSV 写入选项
 * @returns CSV 字符串的 Promise
 *
 * @example
 * ```ts
 * import { createCsv, exportWorkbook } from '@oiij/hucre'
 *
 * const csv = await createCsv(columns, data)
 * exportWorkbook(csv, '数据', 'csv')
 * ```
 */
export async function createCsv<T extends Record<string, any>>(
  columns: SheetColumns<T>,
  data: T[],
  options?: Partial<CsvWriteOptions>,
): Promise<string> {
  return await writeCsv(transformData(columns, data).rows, options)
}

/**
 * 下载文件到浏览器
 *
 * @param workbook - 文件内容（二进制或文本）
 * @param fileName - 文件名（不含扩展名）
 * @param type - 文件类型，决定 MIME 类型
 *
 * @example
 * ```ts
 * import { createCsv, createSheet, createXlsx, exportWorkbook } from '@oiij/hucre'
 *
 * // XLSX
 * const sheet = createSheet('员工信息', columns, data)
 * const xlsx = await createXlsx([sheet])
 * exportWorkbook(xlsx, '员工信息', 'xlsx')
 *
 * // CSV
 * const csv = await createCsv(columns, data)
 * exportWorkbook(csv, '员工信息', 'csv')
 * ```
 */
export function exportWorkbook(
  workbook: Uint8Array | string,
  fileName: string,
  type: ExportType,
): void {
  const mime = TYPE_MAP[type] ?? TYPE_MAP.xlsx
  const blob = new Blob([workbook] as BlobPart[], { type: mime })
  saveAs(blob, fileName)
}
