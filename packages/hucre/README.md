# @oiij/hucre

[![NPM version](https://img.shields.io/npm/v/@oiij/hucre)](https://www.npmjs.com/package/@oiij/hucre)
[![MIT-license](https://img.shields.io/npm/l/@oiij/hucre)](https://github.com/oiij/use/blob/main/packages/hucre/LICENSE)

## 简介

**Hucre** 是基于 `hucre` 的工具库，提供 Excel/CSV 文件的导出和 JSON 数据到表格格式的转换能力，帮助开发者在浏览器端快速构建电子表格文件下载功能。

## 特点

### 📊 多格式导出

- 📋 支持导出 **XLSX**（Excel）和 **CSV** 两种格式
- 🛠️ 封装 `hucre` 的 `writeXlsx` / `writeCsv`，统一异步接口
- 💾 基于 `file-saver` 提供浏览器端一键下载

### 🔄 数据转换

- 🔧 `transformData` 将 JSON 数组转为带表头的二维数组
- 📐 支持 `value` 函数覆盖值、点号路径读取嵌套属性
- ✨ `transform` 函数对值做二次转换（枚举映射、日期格式化等）
- 🧱 行合并 / 列合并单元格自动生成 `MergeRange`

### 🔒 类型安全

- 📝 完整的 TypeScript 类型（`SheetColumn<T>`、`TransformResult<T>`）
- 💡 列配置和数据联动的泛型推断，编辑器智能提示
- 🪄 `key` 可选，完全靠 `value` 也能工作

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/hucre

# 使用 npm
npm install @oiij/hucre

# 使用 yarn
yarn add @oiij/hucre
```

## 依赖

- `hucre`: ^1.1.0
- `file-saver`: ^2.0.5

## 示例

### 基础使用（导出 XLSX）

```ts
import { createSheet, createXlsx, exportWorkbook } from '@oiij/hucre'

const data = [
  { name: '张三', age: 18 },
  { name: '李四', age: 20 },
]

const sheet = createSheet('员工信息', [
  { key: 'name', header: '姓名' },
  { key: 'age', header: '年龄' },
], data)

const workbook = await createXlsx([sheet])
exportWorkbook(workbook, '员工信息', 'xlsx')
```

### 自定义值获取

```ts
import { transformData } from '@oiij/hucre'

const data = [
  { name: '张三', sex: 'M', profile: { gender: '男性' } },
  { name: '李四', sex: 'F', profile: { gender: '女性' } },
]

const result = transformData([
  { key: 'name', header: '姓名' },
  {
    header: '性别',
    value: item => `[${item.sex}]`, // 函数自定义
  },
  {
    header: '嵌套值',
    value: 'profile.gender', // 点号路径读取
  },
  {
    key: 'name',
    header: '姓名大写',
    transform: value => String(value).toUpperCase(), // 二次转换
  },
], data)

// result.headers  ['姓名', '性别', '嵌套值', '姓名大写']
// result.cells     [['张三', '[M]', '男性', 'ZHANG SAN'], ['李四', '[F]', '女性', 'LI SI']]
// result.rows      [['姓名', '性别', '嵌套值', '姓名大写'], ...rows]
// result.merges    []
// result.data      // 透传原始 data
```

### 行合并 & 列合并

```ts
import { createSheet, createXlsx, exportWorkbook } from '@oiij/hucre'

const data = [
  { dept: '技术部', name: '张三', project: 'A' },
  { dept: '技术部', name: '李四', project: 'B' },
  { dept: '产品部', name: '王五', project: 'C' },
]

const sheet = createSheet('部门人员', [
  {
    key: 'dept',
    header: '部门',
    rowSpan: (_, i) => {
      // 部门首行向下合并，技术部占 2 行，产品部占 1 行
      if (i === 0)
        return 2
      return 1
    },
  },
  { key: 'name', header: '姓名' },
  {
    header: '项目/备注',
    key: 'project',
    colSpan: 2, // 向右合并 1 列
  },
], data)

await createXlsx([sheet]).then(wb => exportWorkbook(wb, '部门人员', 'xlsx'))
```

### 导出 CSV

```ts
import { createCsv, exportWorkbook } from '@oiij/hucre'

const data = [
  { name: '张三', age: 18 },
  { name: '李四', age: 20 },
]

const csv = await createCsv([
  { key: 'name', header: '姓名' },
  { key: 'age', header: '年龄' },
], data)

exportWorkbook(csv, '员工信息', 'csv')
```

## API

### `createSheet(name, columns, data, options?)`

根据列配置和原始数据生成 `WriteSheet`。

| 参数      | 类型                  | 说明                                                     |
| --------- | --------------------- | -------------------------------------------------------- |
| `name`    | `string`              | 工作表名称                                               |
| `columns` | `SheetColumns<T>`     | 列配置数组（必填）                                       |
| `data`    | `T[]`                 | 数据数组（必填）                                         |
| `options` | `Partial<WriteSheet>` | 额外 WriteSheet 选项，会覆盖自动生成的 `rows` / `merges` |

**返回** `WriteSheet`

---

### `createXlsx(sheets, options?)`

异步创建 XLSX 工作簿。

| 参数      | 类型           | 说明           |
| --------- | -------------- | -------------- |
| `sheets`  | `WriteSheet[]` | 工作表配置数组 |
| `options` | `WriteOptions` | 写入选项       |

**返回** `Promise<Uint8Array>`

---

### `createCsv(columns, data, options?)`

异步创建 CSV 文件。

| 参数      | 类型                       | 说明         |
| --------- | -------------------------- | ------------ |
| `columns` | `SheetColumns<T>`          | 列配置数组   |
| `data`    | `T[]`                      | 数据数组     |
| `options` | `Partial<CsvWriteOptions>` | CSV 写入选项 |

**返回** `Promise<string>`

---

### `exportWorkbook(workbook, fileName, type)`

触发浏览器下载文件。内部用 `Blob` + `file-saver` 实现。

| 参数       | 类型                   | 说明                                      |
| ---------- | ---------------------- | ----------------------------------------- |
| `workbook` | `Uint8Array \| string` | 文件内容（XLSX 是二进制，CSV 是字符串）   |
| `fileName` | `string`               | 文件名（**不含扩展名**），如 `'员工信息'` |
| `type`     | `'xlsx' \| 'csv'`      | 决定 MIME 类型                            |

**返回** `void`

---

### `transformData(columns, data)`

将 JSON 数据转换为表格格式（带合并单元格），是 `createSheet` / `createCsv` 的底层实现。

| 参数      | 类型              | 说明          |
| --------- | ----------------- | ------------- |
| `columns` | `SheetColumns<T>` | 列配置数组    |
| `data`    | `T[]`             | JSON 数据数组 |

**返回** `TransformResult<T>`

```ts
type TransformResult<T> = {
  headers: string[] // 列标题数组
  cells: CellValue[][] // 数据二维数组（不含标题行）
  rows: CellValue[][] // 完整表格数据（标题 + 数据）
  merges: MergeRange[] // 合并单元格范围（供 WriteSheet 使用）
  data: T[] // 原始数据（透传）
}
```

---

### `getNestedValue(obj, key)`

点号分隔路径取值的小工具。

| 参数  | 类型     | 说明                        |
| ----- | -------- | --------------------------- |
| `obj` | `object` | 目标对象                    |
| `key` | `string` | 路径，如 `'profile.gender'` |

**返回** `unknown`

## SheetColumn 配置

```ts
type SheetColumn<T extends Record<string, any>> = {
  /** 数据键名。省略时必须提供 `value` 字段 */
  key?: keyof T
  /** 列标题 */
  header: string
  /**
   * 自定义值获取方式：
   * - 函数：(item, index) => value
   * - 字符串：点号分隔的嵌套路径，如 `'profile.gender'`
   */
  value?: string | ((item: T, index: number) => CellValue)
  /** 单元格值转换函数（在值获取后调用） */
  transform?: (value: CellValue | null, item: T, index: number) => CellValue
  /** 行合并，> 1 时向下合并 `rowSpan - 1` 行 */
  rowSpan?: number | ((item: T, index: number) => number)
  /** 列合并，> 1 时向右合并 `colSpan - 1` 列 */
  colSpan?: number | ((item: T, index: number) => number)
}
```

## 导出类型重导出

从 `hucre` 重导出，方便 `import type { WriteSheet, WriteOptions } from '@oiij/hucre'`：

- `CellValue`
- `MergeRange`
- `WriteSheet`
- `WriteOptions`
- `CsvWriteOptions`

## 类型定义（完整）

```ts
export type { ExportType, SheetColumn, SheetColumns, TransformResult }

export type { CellValue, CsvWriteOptions, MergeRange, WriteOptions, WriteSheet } from 'hucre'

export function transformData<T extends Record<string, any>>(
  columns: SheetColumns<T>,
  data: T[],
): TransformResult<T>

export function createSheet<T extends Record<string, any>>(
  name: string,
  columns: SheetColumns<T>,
  data: T[],
  options?: Partial<WriteSheet>,
): WriteSheet

export async function createXlsx(
  sheets: WriteSheet[],
  options?: WriteOptions,
): Promise<Uint8Array>

export async function createCsv<T extends Record<string, any>>(
  columns: SheetColumns<T>,
  data: T[],
  options?: Partial<CsvWriteOptions>,
): Promise<string>

export function exportWorkbook(
  workbook: Uint8Array | string,
  fileName: string,
  type: 'xlsx' | 'csv',
): void
```

## 在线文档

[在线文档](https://oiij-use.vercel.app/hucre/hucre)
