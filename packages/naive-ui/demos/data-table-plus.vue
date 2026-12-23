<script setup lang='ts'>
import type { DataTablePlusInst, PresetFormOptions } from '@oiij/naive-ui/components'
import type { DataTableColumns } from 'naive-ui'
import { NDataTablePlus, NPresetForm } from '@oiij/naive-ui/components'
import { NButton, NButtonGroup, NCard, NEmpty, NFlex, NSwitch, NTag } from 'naive-ui'
import { computed, h, ref, useTemplateRef } from 'vue'

type Params = {
  id?: number
  page?: number
  pageSize?: number
  search?: string
  timeRange?: number[]
}
type Row = {
  id: number
  name: string
  page: number
  pageSize: number
  search: string
}
type Res = {
  list: Row[]
  count: number
}

const dataTableRef = useTemplateRef<DataTablePlusInst>('data-table-ref')

const cacheEnabled = ref(true)
const collapsed = ref(true)
const logs = ref<string[]>([])

const cacheOptions = computed(() => cacheEnabled.value
  ? { key: 'demo-data-table-plus', staleTime: 30_000, cacheTime: 300_000, max: 30 }
  : undefined)

function log(text: string) {
  logs.value.unshift(`${new Date().toLocaleTimeString('zh-CN')} ${text}`)
  logs.value = logs.value.slice(0, 6)
}

function api(params?: Params) {
  const { page = 1, pageSize = 10, search = '' } = params ?? {}
  return new Promise<Res>((resolve) => {
    setTimeout(() => {
      const start = (page - 1) * pageSize
      resolve({
        list: Array.from({ length: pageSize }).map((_, index) => ({
          id: start + index + 1,
          name: `用户 ${start + index + 1}`,
          page,
          pageSize,
          search,
        })),
        count: 34,
      })
    }, 300)
  })
}

// 乐观删除：先本地移除，请求失败自动回滚
function removeRow(row: Row) {
  dataTableRef.value?.runOptimistic(
    {},
    (current) => {
      const data = (current ?? { list: [], count: 0 }) as Res
      return {
        list: data.list.filter((item: Row) => item.id !== row.id),
        count: Math.max(0, data.count - 1),
      }
    },
  )
  log(`runOptimistic 删除 #${row.id}`)
}

const filterOptions: PresetFormOptions<Params> = [
  { key: 'search', label: '搜索', type: 'search', span: 8 },
  { key: 'id', label: 'ID', type: 'input', span: 8 },
  {
    key: 'timeRange',
    type: 'date-picker',
    label: '时间范围',
    span: 8,
    props: { type: 'daterange' },
  },
  {
    span: 8,
    itemProps: { suffix: true },
    render: ({ formValues, resetForm }) => h(NButtonGroup, {}, {
      default: () => [
        h(NButton, {
          onClick: () => dataTableRef.value?.runParams(formValues.value),
        }, { default: () => '过滤' }),
        h(NButton, {
          onClick: () => {
            resetForm()
            dataTableRef.value?.runParams(formValues.value)
          },
        }, { default: () => '重置' }),
        h(NButton, {
          onClick: () => (collapsed.value = !collapsed.value),
        }, { default: () => collapsed.value ? '展开' : '收起' }),
      ],
    }),
  },
]

const columns: DataTableColumns<Row> = [
  { type: 'selection', multiple: true },
  { key: 'id', title: 'ID', sorter: true, width: 90 },
  {
    key: 'name',
    title: '姓名',
    sorter: true,
    filter: true,
    filterMultiple: false,
    filterOptions: [
      { label: '用户 1', value: 1 },
      { label: '用户 2', value: 2 },
    ],
  },
  {
    key: 'page',
    title: '页码',
    filter: true,
    filterMultiple: true,
    filterOptions: [
      { label: '第 1 页', value: 1 },
      { label: '第 2 页', value: 2 },
    ],
  },
  { key: 'pageSize', title: '每页数量' },
  {
    key: 'search',
    title: '搜索词',
    render: row => row.search || '-',
  },
  {
    key: 'actions',
    title: '操作',
    width: 100,
    render: row => h(NButton, {
      size: 'tiny',
      type: 'error',
      quaternary: true,
      onClick: (ev: MouseEvent) => {
        ev.stopPropagation()
        removeRow(row)
      },
    }, { default: () => '删除' }),
  },
]
</script>

<template>
  <NFlex vertical size="medium">
    <NFlex align="center" size="small" wrap>
      <span class="demo-data-table-plus-label">cache</span>
      <NSwitch v-model:value="cacheEnabled" size="small" />
      <NButton size="small" @click="dataTableRef?.reset(); log('reset()')">
        reset()
      </NButton>
      <NButton size="small" @click="dataTableRef?.refresh(); log('refresh()')">
        refresh()
      </NButton>
      <NButton size="small" @click="dataTableRef?.warmCache({ page: 2 })">
        warmCache({ page: 2 })
      </NButton>
      <NButton size="small" @click="dataTableRef?.invalidateCache(); log('invalidateCache()')">
        invalidateCache()
      </NButton>
      <NButton size="small" @click="dataTableRef?.clearRequestCache(); log('clearRequestCache()')">
        clearRequestCache()
      </NButton>
    </NFlex>

    <!-- @vue-generic {Params,Res,Row} -->
    <NDataTablePlus
      ref="data-table-ref"
      pagination
      search
      title="用户列表"
      :style="{ width: '100%', height: '520px' }"
      :api="api"
      :columns="columns"
      :cache="cacheOptions"
      :default-params="{ pageSize: 10 }"
      :pagination-prefix="info => `共 ${info.itemCount} 条（自定义前缀）`"
      :columns-filter-options="filters => ({ filterPage: filters.page, filters })"
      :columns-sorter-options="sorters => ({ sorters })"
      @success="(res) => log(`success → ${res.list.length} 条`)"
      @error="err => log(`error → ${err.message}`)"
      @click-row="row => log(`click-row → #${row.id}`)"
      @context-menu-row="row => log(`context-menu-row → #${row.id}`)"
      @update:checked-row-keys="(keys) => log(`checked-row-keys → ${keys.length} 行`)"
    >
      <template #header-extra="{ loading, fromCache }">
        <NFlex size="small" align="center">
          <NTag size="small" :type="loading ? 'warning' : 'success'" :bordered="false">
            {{ loading ? '请求中' : '已就绪' }}
          </NTag>
          <NTag v-if="fromCache" size="small" type="info" :bordered="false">
            缓存命中
          </NTag>
        </NFlex>
      </template>

      <template #filter>
        <NPresetForm
          :options="filterOptions"
          :form-props="{ labelPlacement: 'top', showFeedback: true }"
          :grid-props="{ xGap: 10, collapsed }"
          :clear-rules="{ timeRange: null }"
        />
      </template>

      <template #empty>
        <NEmpty description="empty 插槽：没有查询到数据" />
      </template>

      <template #footer-extra="{ pagination }">
        <span class="demo-data-table-plus-footer">
          第 {{ pagination.page }} 页 / 每页 {{ pagination.pageSize }} 条
        </span>
      </template>
    </NDataTablePlus>

    <NCard size="small" title="事件日志">
      <NFlex vertical size="small">
        <span v-for="(item, index) in logs" :key="index" class="demo-data-table-plus-log">{{ item }}</span>
        <span v-if="!logs.length" class="demo-data-table-plus-footer">还没有事件</span>
      </NFlex>
    </NCard>
  </NFlex>
</template>

<style scoped>
.demo-data-table-plus-label {
  min-width: 60px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-data-table-plus-footer {
  font-size: 12px;
  opacity: 0.6;
}

.demo-data-table-plus-log {
  font-family: monospace;
  font-size: 12px;
  line-height: 1.7;
}
</style>
