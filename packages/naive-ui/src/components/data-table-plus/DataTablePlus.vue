<script setup lang='ts' generic="P extends DataObject, D extends DataObject, R extends DataObject">
import type { DataTableBaseColumn, DataTableColumns, DataTableFilterState, DataTableInst, DataTableSortState, PaginationProps } from 'naive-ui'

import type { CreateRowProps, InternalRowData, RowKey } from 'naive-ui/es/data-table/src/interface'
import type { DataObject } from '../../composables/index'
import type { DataTablePlusEmits, DataTablePlusExpose, DataTablePlusFields, DataTablePlusProps } from './index'
import { useStyle } from '@oiij/css-render'
import { NDataTable, NPagination } from 'naive-ui'
import { computed, reactive, ref, toRaw, useTemplateRef, watch } from 'vue'
import { DEFAULT_PAGE_SIZES } from '../../composables/use-data-request'
import { useRemotePagination } from '../../composables/use-remote-pagination'
import { useRemoteRequest } from '../../composables/use-remote-request'
import { cloneColumns } from '../_utils/columns'
import { createExpose } from '../_utils/expose'
import { mergeFields } from '../_utils/fields'
import { NSearchInput } from '../search-input/index'
import { cName, dataTablePlusCssr } from './data-table-plus.cssr'

const { api, defaultParams, title, manual, columns: initialColumns, fields, search, pagination: propsPagination, paginationPrefix, columnsFilterOptions, columnsSorterOptions, requestOptions, requestPlugins, cache, dataTableProps } = defineProps<DataTablePlusProps<P, D, R>>()
const emit = defineEmits<DataTablePlusEmits<P, D, R>>()

useStyle(cName, dataTablePlusCssr())

const columnsReactive = reactive<DataTableColumns<R>>(cloneColumns(initialColumns))

// 父级替换列配置时同步到本地副本，并把已保存的筛选 / 排序状态重新挂回新列对象
// deep: 2 只追到「列对象自身的属性」这一层：既能响应对 title / width 的直接改写，
// 又不会为了 render / filterOptions 的深层扩展去遍历整棵列配置
watch(() => initialColumns, (next) => {
  columnsReactive.splice(0, columnsReactive.length, ...cloneColumns(next))
  updateColumnFiltersAndSorters()
}, { deep: 2 })

const dataTableInst = useTemplateRef<DataTableInst>('data-table-ref')

const _fields = mergeFields<Required<DataTablePlusFields>>({
  page: 'page',
  pageSize: 'pageSize',
  filter: 'filter',
  sorter: 'sorter',
  list: 'list',
  count: 'count',
  rowKey: 'id',
  search: 'search',
  children: 'children',
}, fields)

const searchProps = computed(() => ({
  ...(search && typeof search === 'boolean' ? {} : search),
}))

const paginationConfig = computed<PaginationProps>(() => ({
  showSizePicker: true,
  pageSizes: [...DEFAULT_PAGE_SIZES],
  pageSlot: 5,
  prefix: paginationPrefix ?? (info => `共${info.itemCount}条数据`),
  ...(propsPagination && typeof propsPagination === 'boolean' ? {} : propsPagination),
}))

const request = useRemoteRequest<P, D, R>(api, {
  defaultParams: {
    [_fields.search]: null,
    ...defaultParams,
  } as P,
  manual,
  fields: _fields,
  requestOptions,
  requestPlugins,
  cache,
}, emit)

const { loading, data, error, params, list, pagination: paginationRef, paginationProps, run, runAsync, refresh, refreshAsync, cancel, mutate, fromCache, runOptimistic, invalidateCache, clearRequestCache, warmCache, getQuery, setParams, runParams, runParamsAsync, onBefore, onSuccess, onError, onFinally, onPaginationChange } = request

const { handlers: paginationHandlers, bindings: paginationBindings } = useRemotePagination<P, D, R>(request, _fields, paginationConfig)

const filtersRef = ref<DataTableFilterState>()
const sortersRef = ref<Record<string, DataTableSortState>>()

function getRawList() {
  return toRaw(list.value)
}

watch(list, () => {
  emit('loadedRows', getRawList())
}, { immediate: true })

/**
 * 把列宽换算成像素
 * 支持数字、纯数字字符串与 `px` 后缀；百分比 / rem / calc 等无法静态换算，返回 undefined
 * @param value 列宽配置
 * @returns 像素值或 undefined
 */
function toPx(value?: number | string): number | undefined {
  if (typeof value === 'number')
    return Number.isFinite(value) ? value : undefined
  if (typeof value !== 'string')
    return undefined
  const text = value.trim()
  const plain = Number(text)
  if (text !== '' && Number.isFinite(plain))
    return plain
  if (text.endsWith('px')) {
    const px = Number.parseFloat(text)
    return Number.isFinite(px) ? px : undefined
  }
  return undefined
}

// 列宽跟随本地列副本，父级动态替换列后横向滚动宽度同步更新
// 任一列无法换算（百分比 / calc）时退回 undefined，交给 naive-ui 自适应，避免算出 0 导致横向滚动条消失
const scrollX = computed(() => {
  if (!columnsReactive.length)
    return undefined
  let total = 0
  for (const column of columnsReactive) {
    const { width, minWidth } = column as { width?: number | string, minWidth?: number | string }
    const px = toPx(width) ?? toPx(minWidth)
    if (px === undefined)
      return undefined
    total += px
  }
  return total
})

function isBaseColumnWithKey(column: DataTableColumns<R>[number]): column is DataTableBaseColumn {
  return column && 'key' in column
}

function updateColumnFilters(column: DataTableBaseColumn) {
  if (!filtersRef.value || !isBaseColumnWithKey(column) || !('filter' in column) || !column.filter)
    return

  const filterValues = filtersRef.value[column.key]
  if (!filterValues)
    return

  if (column.filterMultiple) {
    column.filterOptionValues = Array.isArray(filterValues) ? filterValues : [filterValues]
  }
  else {
    column.filterOptionValue = Array.isArray(filterValues) ? filterValues[0] : filterValues
  }
}

function updateColumnSorter(column: DataTableBaseColumn) {
  if (!sortersRef.value || !isBaseColumnWithKey(column) || !('sorter' in column) || !column.sorter)
    return

  const sorterValue = sortersRef.value[column.key]
  if (sorterValue) {
    column.sortOrder = sorterValue.order
  }
}

function updateColumnFiltersAndSorters() {
  if (!columnsReactive)
    return

  for (const item of columnsReactive) {
    if (!isBaseColumnWithKey(item))
      continue

    if ('sorter' in item && typeof item.sorter === 'boolean') {
      item.sortOrder = false
    }

    updateColumnFilters(item)
    updateColumnSorter(item)
  }
}

onSuccess(() => {
  updateColumnFiltersAndSorters()
})

const resetPage = (next: Partial<P>) => ({ [_fields.page]: 1, ...next } as P)

const eventHandlers = {
  handlePageUpdate: (page: number) => {
    emit('update:page', page)
    paginationHandlers.onUpdatePage(page)
  },
  handlePageSizeUpdate: (pageSize: number) => {
    emit('update:pageSize', pageSize)
    paginationHandlers.onUpdatePageSize(pageSize)
  },
  handleFiltersUpdate: (filters: DataTableFilterState, initiatorColumn: DataTableBaseColumn) => {
    emit('update:filters', filters, initiatorColumn)
    filtersRef.value = filters
    runParams(resetPage((columnsFilterOptions ? columnsFilterOptions(filters) : { [_fields.filter]: filters }) as Partial<P>))
  },
  handleSorterUpdate: (options: DataTableSortState | DataTableSortState[] | null) => {
    emit('update:sorter', options)
    const sorter: Record<string, DataTableSortState> = {}
    if (Array.isArray(options)) {
      options.forEach((item) => {
        sorter[item.columnKey] = item
      })
    }
    else if (options) {
      sorter[options.columnKey] = options
    }
    sortersRef.value = sorter
    runParams(resetPage((columnsSorterOptions ? columnsSorterOptions(sorter) : { [_fields.sorter]: sorter }) as Partial<P>))
  },
  handleCheckedRowKeysUpdate: (keys: RowKey[], rows: InternalRowData[], meta: {
    row: InternalRowData | undefined
    action: 'check' | 'uncheck' | 'checkAll' | 'uncheckAll'
  }) => {
    emit('update:checkedRowKeys', keys, rows as R[], { row: meta.row as R | undefined, action: meta.action }, getRawList())
  },
}

/** 行级事件处理器 */
type RowEventHandlers = {
  onClick: (event: MouseEvent) => void
  onDblclick: (event: MouseEvent) => void
  onContextmenu: (event: MouseEvent) => void
}

// 行事件按行对象缓存，避免每次渲染都为每一行重建三个闭包
const rowHandlersCache = new WeakMap<R, { index: number, handlers: RowEventHandlers }>()

function createRowHandlers(row: R, index: number): RowEventHandlers {
  const rawRow = toRaw(row)
  const rawList = getRawList()
  return {
    onClick: (event: MouseEvent) => {
      emit('clickRow', rawRow, index, event, rawList)
    },
    onDblclick: (event: MouseEvent) => {
      emit('dblclickRow', rawRow, index, event, rawList)
    },
    onContextmenu: (event: MouseEvent) => {
      emit('contextMenuRow', rawRow, index, event, rawList)
    },
  }
}

const rowProps: CreateRowProps<R> = (row: R, index: number) => {
  const cached = rowHandlersCache.get(row)
  if (cached && cached.index === index)
    return cached.handlers
  const handlers = createRowHandlers(row, index)
  rowHandlersCache.set(row, { index, handlers })
  return handlers
}

function handleSearch(val?: string | null) {
  runParams(resetPage({ [_fields.search]: val ?? null } as Partial<P>))
}

let warnedMissingRowKey = false
/**
 * 行键
 * 优先取 `fields.rowKey` 指定字段；缺失时退回行下标并只告警一次，
 * 不要统一回落成 0（多行拿到同一个 key 会让勾选、展开、树形全部错乱）
 * @param row 行数据
 * @param index 行下标（由 naive-ui 传入）
 * @returns 行键
 */
function rowKey(row: R, index?: number): RowKey {
  const key = row?.[_fields.rowKey]
  if (key === undefined || key === null) {
    if (!warnedMissingRowKey) {
      warnedMissingRowKey = true
      console.warn(`[NDataTablePlus] 行数据缺少 rowKey 字段「${_fields.rowKey}」，已退回行下标作为 key，建议通过 fields.rowKey 指定唯一字段`)
    }
    return (index ?? 0) as RowKey
  }
  return key as RowKey
}

/**
 * 重置 DataTable 状态：清空 filters / sorters、回到第一页、用初始参数重新请求
 * 等价于 DataTablePlus 组件级别的「重置一切」
 * @example
 * ```ts
 * dataTableRef.value?.reset()
 * ```
 */
function reset() {
  filtersRef.value = undefined
  sortersRef.value = undefined
  updateColumnFiltersAndSorters()
  // 重置语义要求丢弃缓存，避免直接命中旧的筛选/排序结果
  invalidateCache()
  run({ [_fields.search]: null, ...defaultParams, [_fields.page]: 1 } as P)
}

const expose: DataTablePlusExpose<P, D, R> = {
  loading,
  data,
  error,
  params,
  list,
  pagination: paginationRef,
  paginationProps,
  run,
  runAsync,
  refresh,
  refreshAsync,
  cancel,
  mutate,
  fromCache,
  runOptimistic,
  invalidateCache,
  clearRequestCache,
  warmCache,
  getQuery,
  setParams,
  runParams,
  runParamsAsync,
  onBefore,
  onSuccess,
  onError,
  onFinally,
  onPaginationChange,
  filters: filtersRef,
  sorters: sortersRef,
  dataTableInst,
  reset,
}

const { slotProps } = createExpose(expose)

defineExpose(expose)
</script>

<template>
  <div :class="cName">
    <slot name="header" v-bind="slotProps">
      <div :class="`${cName}__header`">
        <slot name="title">
          <div :class="`${cName}__title`">
            <span v-if="title">{{ title }}</span>
          </div>
        </slot>
        <NSearchInput
          v-if="search"
          v-bind="searchProps"
          :class="`${cName}__search`"
          :value="params?.[0]?.[_fields.search]"
          :loading="loading"
          @update:value="handleSearch"
        />
        <slot name="header-extra" v-bind="slotProps" />
      </div>
    </slot>
    <slot name="filter" v-bind="slotProps" />
    <div :class="`${cName}__body`">
      <NDataTable
        ref="data-table-ref"
        v-bind="dataTableProps"
        :class="`${cName}__table`"
        remote
        flex-height
        :single-line="false"
        :scroll-x="scrollX"
        :row-key="rowKey"
        :children-key="_fields.children"
        :loading="loading"
        :columns="columnsReactive"
        :data="list"
        :row-props="rowProps"
        @update:filters="eventHandlers.handleFiltersUpdate"
        @update:sorter="eventHandlers.handleSorterUpdate"
        @update:checked-row-keys="eventHandlers.handleCheckedRowKeysUpdate"
      >
        <template #empty>
          <slot name="empty" v-bind="slotProps" />
        </template>
        <template #loading>
          <slot name="loading" v-bind="slotProps" />
        </template>
      </NDataTable>
    </div>
    <slot name="footer" v-bind="slotProps">
      <div :class="`${cName}__footer`">
        <slot name="footer-extra" v-bind="slotProps" />
        <NPagination
          v-if="propsPagination"
          v-bind="paginationBindings"
          :class="`${cName}__pagination`"
          :disabled="loading"
          @update:page="eventHandlers.handlePageUpdate"
          @update:page-size="eventHandlers.handlePageSizeUpdate"
        />
      </div>
    </slot>
  </div>
</template>
