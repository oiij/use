<!-- eslint-disable no-console -->
<script setup lang='ts'>
import type { DataTableColumns } from 'naive-ui'
import { NDataTablePlus } from '@oiij/naive-ui/components'
import { NButton, NFlex, NTag } from 'naive-ui'
import { h, ref, useTemplateRef } from 'vue'

type Params = {
  page?: number
  pageSize?: number
}
type Row = {
  id: number
  name: string
}
type Res = {
  list: Row[]
  count: number
}

const tableRef = useTemplateRef('table-ref')
const requestCount = ref(0)
const deletedIds = new Set<number>()

async function api(params?: Params): Promise<Res> {
  requestCount.value += 1
  await new Promise(resolve => setTimeout(resolve, 300))
  const page = params?.page ?? 1
  const pageSize = params?.pageSize ?? 10
  const rows = Array.from({ length: 30 }, (_, index) => ({ id: index + 1, name: `行 ${index + 1}` }))
    .filter(row => !deletedIds.has(row.id))
  return {
    list: rows.slice((page - 1) * pageSize, page * pageSize),
    count: rows.length,
  }
}

function removeRow(row: Row) {
  deletedIds.add(row.id)
  tableRef.value?.runOptimistic({}, (current) => {
    const data = current ?? { list: [], count: 0 }
    return {
      ...data,
      list: data.list.filter(item => item.id !== row.id),
      count: Math.max(0, data.count - 1),
    }
  }, {
    patchPagination: {
      itemCount: Math.max(0, (tableRef.value?.pagination.itemCount ?? 0) - 1),
    },
  })
}

const columns: DataTableColumns<Row> = [
  { key: 'id', title: 'ID' },
  { key: 'name', title: '名称' },
  {
    key: 'action',
    title: '操作',
    render: row => h(NButton, {
      size: 'tiny',
      onClick: () => removeRow(row),
    }, { default: () => '删除' }),
  },
]
</script>

<template>
  <NFlex vertical>
    <NFlex align="center">
      <NTag type="success">
        接口调用次数：{{ requestCount }}
      </NTag>
      <NTag>
        新鲜期内来回翻页不会重复请求，删除行会先本地生效
      </NTag>
    </NFlex>
    <!-- @vue-generic {Params,Res,Row} -->
    <NDataTablePlus
      ref="table-ref"
      pagination
      :style="{ width: '100%', height: '360px' }"
      :api="api"
      :columns="columns"
      :cache="{ key: 'demo-data-table-plus', staleTime: 30000 }"
    />
  </NFlex>
</template>
