<script setup lang='ts' generic="P extends DataObject, D extends DataObject, R extends DataObject">
import type { DataTableBaseColumn, DataTableColumns, DataTableFilterState, DataTableInst, DataTableSortState, PaginationProps } from 'naive-ui'

import type { CreateRowProps, InternalRowData, RowKey } from 'naive-ui/es/data-table/src/interface'
import type { DataObject } from '../../composables/index'
import type { DataTablePlusEmits, DataTablePlusExpose, DataTablePlusFields, DataTablePlusProps } from './index'
import { NDataTable, NFlex, NPagination } from 'naive-ui'
import { computed, reactive, ref, toRaw, useTemplateRef, watch } from 'vue'
import { useRemotePagination } from '../../composables/use-remote-pagination'
import { useRemoteRequest } from '../../composables/use-remote-request'
import { createExpose } from '../_utils/expose'
import { mergeFields } from '../_utils/fields'
import { NSearchInput } from '../search-input/index'

const { api, defaultParams, title, manual, columns: initialColumns, fields, search, pagination: propsPagination, columnsFilterOptions, columnsSorterOptions, requestOptions, requestPlugins, cache, dataTableProps } = defineProps<DataTablePlusProps<P, D, R>>()
const emit = defineEmits<DataTablePlusEmits<P, D, R>>()

const columnsReactive = reactive<DataTableColumns<R>>(initialColumns ?? [])

watch(() => initialColumns ?? [], (newCols) => {
  columnsReactive.splice(0, columnsReactive.length, ...newCols)
}, { deep: true })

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
  pageSizes: [10, 20, 30],
  pageSlot: 5,
  prefix: info => `共${info.itemCount}条数据`,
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

const scrollX = computed(() => {
  return (initialColumns ?? []).reduce((sum, column) => {
    const w = column.width ?? 100
    const num = Number(w)
    return sum + (Number.isNaN(num) ? 0 : num)
  }, 0)
})

function isBaseColumnWithKey(column: any): column is DataTableBaseColumn {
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

const rowProps: CreateRowProps<R> = (row: R, index: number) => {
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

function handleSearch(val: any) {
  runParams(resetPage({ [_fields.search]: val } as Partial<P>))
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
  <NFlex :style="{ width: '100%', height: '100%' }" vertical>
    <slot name="header" v-bind="slotProps">
      <NFlex>
        <slot name="title">
          <div :style="{ height: '100%', display: 'flex', alignItems: 'center' }">
            <span v-if="title" :style="{ fontSize: '16px' }">{{ title }}</span>
          </div>
        </slot>
        <NSearchInput
          v-if="search"
          v-bind="searchProps"
          :style="{ marginLeft: 'auto', width: '280px' }"
          :value="params?.[0]?.[_fields.search]"
          :loading="loading"
          @update:value="(val?:string | null) => handleSearch(val) "
        />
        <slot name="header-extra" v-bind="slotProps" />
      </NFlex>
    </slot>
    <slot name="filter" v-bind="slotProps" />
    <div :style="{ flex: 1, position: 'relative' }">
      <NDataTable
        ref="data-table-ref"
        v-bind="dataTableProps"
        remote
        flex-height
        :single-line="false"
        :scroll-x="scrollX"
        :style="{ width: '100%', height: '100%' }"
        :row-key="(row: R) => (row?.[_fields.rowKey] as RowKey) ?? 0"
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
      <NFlex>
        <slot name="footer-extra" v-bind="slotProps" />
        <NPagination
          v-if="propsPagination"
          v-bind="paginationBindings"
          :style="{ marginLeft: 'auto' }"
          :disabled="loading"
          @update:page="eventHandlers.handlePageUpdate"
          @update:page-size="eventHandlers.handlePageSizeUpdate"
        />
      </NFlex>
    </slot>
  </NFlex>
</template>
