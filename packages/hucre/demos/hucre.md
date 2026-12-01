# Hucre Utils

## 功能描述

**Hucre Utils** 是 `@oiij/hucre` 的使用文档，提供 XLSX / CSV 导出、JSON 转表格、合并单元格等能力，适配 Excel 导出的常用场景。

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

## 基本使用

<demo vue="./hucre.vue" title="Hucre Utils" />

## API

### `transformData(columns, data)`

将 JSON 数据转换为表格格式（带合并单元格），是 `createSheet` / `createCsv` 的底层实现。

#### 参数

| 参数      | 类型              | 说明          |
| --------- | ----------------- | ------------- |
| `columns` | `SheetColumns<T>` | 列配置数组    |
| `data`    | `T[]`             | JSON 数据数组 |

#### 返回值 `TransformResult<T>`

| 属性      | 类型            | 说明                                 |
| --------- | --------------- | ------------------------------------ |
| `headers` | `string[]`      | 列标题数组                           |
| `cells`   | `CellValue[][]` | 数据二维数组（不含标题行）           |
| `rows`    | `CellValue[][]` | 完整表格数据（标题 + 数据）          |
| `merges`  | `MergeRange[]`  | 合并单元格范围（供 WriteSheet 使用） |
| `data`    | `T[]`           | 原始数据（透传）                     |

---

### `createSheet(name, columns, data, options?)`

根据列配置和原始数据生成 `WriteSheet`。

#### 参数

| 参数      | 类型                  | 说明                                                     |
| --------- | --------------------- | -------------------------------------------------------- |
| `name`    | `string`              | 工作表名称                                               |
| `columns` | `SheetColumns<T>`     | 列配置数组                                               |
| `data`    | `T[]`                 | 数据数组                                                 |
| `options` | `Partial<WriteSheet>` | 额外 WriteSheet 选项，会覆盖自动生成的 `rows` / `merges` |

#### 返回值

| 类型         | 说明       |
| ------------ | ---------- |
| `WriteSheet` | 工作表配置 |

---

### `createXlsx(sheets, options?)`

异步创建 XLSX 工作簿。

#### 参数

| 参数      | 类型           | 说明           |
| --------- | -------------- | -------------- |
| `sheets`  | `WriteSheet[]` | 工作表配置数组 |
| `options` | `WriteOptions` | 写入选项       |

#### 返回值

| 类型                  | 说明                  |
| --------------------- | --------------------- |
| `Promise<Uint8Array>` | XLSX 格式的二进制数据 |

---

### `createCsv(columns, data, options?)`

异步创建 CSV 文件。

#### 参数

| 参数      | 类型                       | 说明         |
| --------- | -------------------------- | ------------ |
| `columns` | `SheetColumns<T>`          | 列配置数组   |
| `data`    | `T[]`                      | 数据数组     |
| `options` | `Partial<CsvWriteOptions>` | CSV 写入选项 |

#### 返回值

| 类型              | 说明           |
| ----------------- | -------------- |
| `Promise<string>` | CSV 格式的文本 |

---

### `exportWorkbook(workbook, fileName, type)`

触发浏览器下载文件。内部用 `Blob` + `file-saver` 实现。

#### 参数

| 参数       | 类型                   | 说明                                      |
| ---------- | ---------------------- | ----------------------------------------- |
| `workbook` | `Uint8Array \| string` | 文件内容（XLSX 是二进制，CSV 是字符串）   |
| `fileName` | `string`               | 文件名（**不含扩展名**），如 `'员工信息'` |
| `type`     | `'xlsx' \| 'csv'`      | 决定 MIME 类型                            |

#### 返回值 `void`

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

## 类型定义（完整）

```ts
import type { CellValue, CsvWriteOptions, MergeRange, WriteOptions, WriteSheet } from 'hucre'

export type SheetColumn<T extends Record<string, any>> = {
  key?: keyof T
  header: string
  value?: string | ((item: T, index: number) => CellValue)
  transform?: (value: CellValue | null, item: T, index: number) => CellValue
  rowSpan?: number | ((item: T, index: number) => number)
  colSpan?: number | ((item: T, index: number) => number)
}
export type SheetColumns<T extends Record<string, any>> = SheetColumn<T>[]

export type TransformResult<T extends Record<string, any>> = {
  headers: string[]
  cells: CellValue[][]
  rows: CellValue[][]
  merges: MergeRange[]
  data: T[]
}

export type ExportType = 'xlsx' | 'csv'

export function transformData<T extends Record<string, any>>(columns: SheetColumns<T>, data: T[]): TransformResult<T>
export function getNestedValue(obj: Record<string, any>, key: string): unknown

export function createSheet<T extends Record<string, any>>(
  name: string,
  columns: SheetColumns<T>,
  data: T[],
  options?: Partial<WriteSheet>,
): WriteSheet

export async function createXlsx(sheets: WriteSheet[], options?: WriteOptions): Promise<Uint8Array>
export async function createCsv<T extends Record<string, any>>(
  columns: SheetColumns<T>,
  data: T[],
  options?: Partial<CsvWriteOptions>,
): Promise<string>

export function exportWorkbook(workbook: Uint8Array | string, fileName: string, type: ExportType): void
```

## 使用示例

### 基础导出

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

### 自定义值 & 嵌套路径

```ts
import { transformData } from '@oiij/hucre'

const data = [
  { name: '张三', sex: '男', profile: { gender: '男性' } },
  { name: '李四', sex: '女', profile: { gender: '女性' } },
]

const result = transformData([
  { key: 'name', header: '姓名' },
  { header: '性别', value: item => `[${item.sex}]` }, // 函数自定义
  { header: '嵌套值', value: 'profile.gender' }, // 点号路径
], data)

// result.headers  ['姓名', '性别', '嵌套值']
// result.cells     [['张三', '[男]', '男性'], ['李四', '[女]', '女性']]
```

### 行合并

```ts
import { createSheet, createXlsx, exportWorkbook } from '@oiij/hucre'

const data = [
  { dept: '技术部', name: '张三' },
  { dept: '技术部', name: '李四' },
  { dept: '产品部', name: '王五' },
]

const sheet = createSheet('部门人员', [
  { key: 'dept', header: '部门', rowSpan: (_, i) => i === 0 ? 2 : 1 },
  { key: 'name', header: '姓名' },
], data)

// sheet.merges  [{ startRow: 1, endRow: 2, startCol: 0, endCol: 0 }]
const wb = await createXlsx([sheet])
exportWorkbook(wb, '部门人员', 'xlsx')
```

### CSV 导出

```ts
import { createCsv, exportWorkbook } from '@oiij/hucre'

const csv = await createCsv([
  { key: 'name', header: '姓名' },
  { key: 'age', header: '年龄' },
], [
  { name: '张三', age: 18 },
  { name: '李四', age: 20 },
])

exportWorkbook(csv, '员工信息', 'csv')
```
