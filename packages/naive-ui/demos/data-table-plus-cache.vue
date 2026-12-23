<script setup lang='ts'>
import type { DataTablePlusInst } from '@oiij/naive-ui/components'
import type { DataTableColumns } from 'naive-ui'
import { NDataTablePlus } from '@oiij/naive-ui/components'
import { NButton, NFlex, NSelect, NSlider, NSwitch, NTag } from 'naive-ui'
import { computed, h, ref, useTemplateRef } from 'vue'

type Params = {
  page?: number
  pageSize?: number
  search?: string
}
type Row = {
  id: number
  name: string
}
type Res = {
  list: Row[]
  count: number
}

const tableRef = useTemplateRef<DataTablePlusInst>('table-ref')
const requestCount = ref(0)
const cacheEnabled = ref(true)
const staleTime = ref(30_000)
const storage = ref<'memory' | 'session' | 'local'>('memory')
const mode = ref<'swr' | 'network-first'>('swr')
const rollback = ref(true)
const deletedIds = new Set<number>()

const cacheOptions = computed(() => cacheEnabled.value
  ? {
      key: 'demo-data-table-plus-cache',
      staleTime: staleTime.value,
      cacheTime: 300_000,
      storage: storage.value,
      mode: mode.value,
      max: 30,
    }
  : undefined)

async function api(params?: Params): Promise<Res> {
  requestCount.value += 1
  await new Promise(resolve => setTimeout(resolve, 300))
  const page = params?.page ?? 1
  const pageSize = params?.pageSize ?? 10
  const keyword = params?.search ?? ''
  const rows = Array.from({ length: 30 }, (_, index) => ({ id: index + 1, name: `行 ${index + 1}` }))
    .filter(row => !deletedIds.has(row.id))
    .filter(row => !keyword || row.name.includes(keyword))
  return {
    list: rows.slice((page - 1) * pageSize, page * pageSize),
    count: rows.length,
  }
}

function removeRow(row: Row) {
  deletedIds.add(row.id)
  tableRef.value?.runOptimistic({}, (current) => {
    const data = (current ?? { list: [], count: 0 }) as Res
    return {
      ...data,
      list: data.list.filter((item: Row) => item.id !== row.id),
      count: Math.max(0, data.count - 1),
    }
  }, {
    rollback: rollback.value,
    patchPagination: {
      itemCount: Math.max(0, (tableRef.value?.pagination.itemCount ?? 0) - 1),
    },
  })
}

const columns: DataTableColumns<Row> = [
  { key: 'id', title: 'ID', width: 90 },
  { key: 'name', title: '名称' },
  {
    key: 'action',
    title: '操作',
    width: 120,
    render: row => h(NButton, {
      size: 'tiny',
      type: 'error',
      quaternary: true,
      onClick: () => removeRow(row),
    }, { default: () => '删除' }),
  },
]

const storageOptions = [
  { label: 'memory', value: 'memory' },
  { label: 'sessionStorage', value: 'session' },
  { label: 'localStorage', value: 'local' },
]
const modeOptions = [
  { label: 'swr（先旧后新）', value: 'swr' },
  { label: 'network-first', value: 'network-first' },
]
</script>

<template>
  <NFlex vertical size="medium">
    <NFlex align="center" size="small" wrap>
      <NTag type="success" :bordered="false">
        接口调用次数：{{ requestCount }}
      </NTag>
      <span class="demo-cache-label">cache</span>
      <NSwitch v-model:value="cacheEnabled" size="small" />
      <span class="demo-cache-label">storage</span>
      <NSelect v-model:value="storage" :options="storageOptions" size="small" style="width: 150px" />
      <span class="demo-cache-label">mode</span>
      <NSelect v-model:value="mode" :options="modeOptions" size="small" style="width: 180px" />
      <span class="demo-cache-label">staleTime</span>
      <NSlider v-model:value="staleTime" :min="0" :max="60_000" :step="5000" style="width: 140px" />
      <span class="demo-cache-value">{{ staleTime }}ms</span>
      <span class="demo-cache-label">乐观删除失败回滚</span>
      <NSwitch v-model:value="rollback" size="small" />
    </NFlex>

    <NFlex size="small" wrap>
      <NButton size="small" @click="tableRef?.warmCache({ page: 2 })">
        warmCache 预热第 2 页
      </NButton>
      <NButton size="small" @click="tableRef?.invalidateCache()">
        invalidateCache 失效当前命名空间
      </NButton>
      <NButton size="small" @click="tableRef?.clearRequestCache(); requestCount = 0">
        clearRequestCache 清空并重置计数
      </NButton>
      <NButton size="small" @click="tableRef?.reset()">
        reset()
      </NButton>
    </NFlex>

    <!-- @vue-generic {Params,Res,Row} -->
    <NDataTablePlus
      ref="table-ref"
      pagination
      search
      title="缓存 + 乐观更新"
      :style="{ width: '100%', height: '420px' }"
      :api="api"
      :columns="columns"
      :cache="cacheOptions"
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
    </NDataTablePlus>

    <span class="demo-cache-value">
      新鲜期内来回翻页 / 重复搜索不会重复请求；命中缓存时 header-extra 会出现「缓存命中」；删除行走 runOptimistic，失败按 rollback 决定是否复原。
    </span>
  </NFlex>
</template>

<style scoped>
.demo-cache-label {
  font-size: 12px;
  opacity: 0.65;
}

.demo-cache-value {
  font-family: monospace;
  font-size: 12px;
  opacity: 0.6;
}
</style>
