import type { DataTableColumns } from 'naive-ui'

/**
 * 浅克隆列配置
 * 表格组件会把筛选 / 排序状态（`sortOrder` / `filterOptionValue`…）直接写到列对象上，
 * 组件内部必须先与父级数组解耦，否则同一份 columns 复用到多个表格会互相串台，传冻结列对象还会直接抛错
 * @template R 列表项类型
 * @param columns 父级传入的列配置
 * @returns 与父级不再共享列对象引用的新列数组
 * @example
 * ```ts
 * const columns = reactive(cloneColumns(props.columns))
 * ```
 */
export function cloneColumns<R = any>(columns?: DataTableColumns<R>): DataTableColumns<R> {
  return (columns ?? []).map(column => ({ ...column }))
}
