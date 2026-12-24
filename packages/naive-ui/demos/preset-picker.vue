<script setup lang='ts'>
import type { PresetPickerInst } from '@oiij/naive-ui/components'
import type { DataTableColumns } from 'naive-ui'
import { NDataTablePlus, NPresetPicker } from '@oiij/naive-ui/components'
import { NAlert, NButton, NCard, NFlex, NSwitch, NTag } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

type Params = {
  page?: number
  pageSize?: number
  search?: string
}
type Row = {
  id: number
  name: string
  status: string
}
type Res = {
  list: Row[]
  count: number
}

const singleRef = useTemplateRef<PresetPickerInst>('single-ref')

const singleValue = ref<number | null>(50)
const multiValue = ref<number[]>([50, 51])
const disabled = ref(false)
const clearable = ref(true)
const tooltip = ref(true)
const logs = ref<string[]>([])

function api(params?: Params) {
  const { page = 1, pageSize = 10, search = '' } = params ?? {}
  return new Promise<Res>((resolve) => {
    setTimeout(() => {
      const start = (page - 1) * pageSize
      resolve({
        list: Array.from({ length: pageSize }).map((_, index) => {
          const id = start + index + 1
          return {
            id,
            name: `${search ? `${search} - ` : ''}成员 ${id}`,
            status: id % 3 === 0 ? '停用' : '启用',
          }
        }),
        count: 100,
      })
    }, 600)
  })
}

const columns: DataTableColumns<Row> = [
  { key: 'id', title: 'ID', sorter: true, width: 100 },
  { key: 'name', title: '姓名', sorter: true, filter: true, filterMultiple: false, filterOptions: [{ label: '成员 1', value: 1 }] },
  {
    key: 'status',
    title: '状态',
    render: row => row.status,
  },
]

function log(text: string) {
  logs.value.unshift(`${new Date().toLocaleTimeString('zh-CN')} ${text}`)
  logs.value = logs.value.slice(0, 6)
}
</script>

<template>
  <NCard title="NPresetPicker">
    <NFlex vertical size="large">
      <NAlert type="info" :bordered="false">
        单选展示 label，多选展示「已选择 + 徽标数量 + hover 提示」；弹窗内容完全由默认插槽提供，通常放 NDataTablePlus。弹窗宽度自适应内容（不再固定 446px），需要固定宽度时传 <code>modal-props.style.width</code>；多选清空回传空数组，单选清空回传 <code>null</code>。
      </NAlert>

      <NFlex align="center" size="small" wrap>
        <span class="demo-preset-picker-label">disabled</span>
        <NSwitch v-model:value="disabled" size="small" />
        <span class="demo-preset-picker-label">clearable</span>
        <NSwitch v-model:value="clearable" size="small" />
        <span class="demo-preset-picker-label">tooltip</span>
        <NSwitch v-model:value="tooltip" size="small" />
      </NFlex>

      <NFlex align="start" size="large" wrap>
        <NFlex vertical size="small">
          <span class="demo-preset-picker-title">单选（value: number）</span>
          <!-- @vue-generic {number,Row} -->
          <NPresetPicker
            ref="single-ref"
            v-model:value="singleValue"
            :api="api"
            :columns="columns"
            :disabled="disabled"
            :clearable="clearable"
            :tooltip="tooltip"
            :fields="{ value: 'id', label: 'name' }"
            :fallback-label="val => `未知成员 ${val}`"
            type="primary"
            placeholder="选择一名成员"
            :button-props="{ secondary: true }"
            :clear-button-props="{ tertiary: true }"
            :badge-props="{ max: 99 }"
            :modal-props="{ maskClosable: false }"
            :selection-options="{ type: 'selection', multiple: false, width: 40 }"
            @update:value="(val: number | null, raw: Row | Row[] | null) => log(`单选 update:value → ${val} / raw=${JSON.stringify(raw)}`)"
            @positive-click="log('positiveClick：确认，弹窗关闭')"
            @negative-click="log('negativeClick：取消')"
          >
            <template #button-icon>
              <span>👤</span>
            </template>
            <template #default="{ columns: modalColumns, checkedRowKeys, clickRowEffect, runPositiveClick, updateCheckedRowKeysEffect, checkedRows, handleLoadedRows }">
              <div class="demo-preset-picker-body">
                <NFlex vertical size="small">
                  <NTag size="small" :bordered="false">
                    已选 {{ checkedRows.length }} 行（双击行可直接确认）
                  </NTag>
                  <!-- @vue-generic {Params,Res,Row} -->
                  <NDataTablePlus
                    pagination
                    search
                    title="候选成员"
                    style="width: 100%; height: 440px"
                    :api="api"
                    :columns="modalColumns"
                    :data-table-props="{ checkedRowKeys }"
                    @click-row="clickRowEffect"
                    @dblclick-row="runPositiveClick"
                    @loaded-rows="handleLoadedRows"
                    @update:checked-row-keys="updateCheckedRowKeysEffect"
                  />
                </NFlex>
              </div>
            </template>
          </NPresetPicker>
          <span class="demo-preset-picker-value">当前值：{{ singleValue }}</span>
        </NFlex>

        <NFlex vertical size="small">
          <span class="demo-preset-picker-title">多选（value: number[]）</span>
          <!-- @vue-generic {number[],Row} -->
          <NPresetPicker
            v-model:value="multiValue"
            :api="api"
            :columns="columns"
            multiple
            clearable
            :fields="{ value: 'id', label: 'name' }"
            type="info"
            placeholder="选择多名成员"
            :selection-options="{ type: 'selection', multiple: true, width: 40 }"
            :badge-props="{ max: 9 }"
            @update:value="(val, raw) => log(`多选 update:value → ${JSON.stringify(val)} / raw 数量=${Array.isArray(raw) ? raw.length : 0}`)"
          >
            <template #button>
              <span>选择成员（{{ multiValue?.length ?? 0 }}）</span>
            </template>
            <template #modal-header>
              <NFlex align="center" size="small">
                <NTag type="info" size="small">
                  modal-header 插槽
                </NTag>
                <span>多选成员</span>
              </NFlex>
            </template>
            <!-- modal-action-extra 追加在「取消 / 确认」左侧；要整块替换底部操作区用 modal-action -->
            <template #modal-action-extra>
              <NButton @click="log('modal-action-extra 插槽里的自定义按钮')">
                自定义操作
              </NButton>
            </template>
            <template #default="{ columns: modalColumns, checkedRowKeys, clickRowEffect, updateCheckedRowKeysEffect, runPositiveClick, handleLoadedRows }">
              <div class="demo-preset-picker-body">
                <!-- @vue-generic {Params,Res,Row} -->
                <NDataTablePlus
                  pagination
                  search
                  title="多选候选"
                  style="width: 100%; height: 440px"
                  :api="api"
                  :columns="modalColumns"
                  :data-table-props="{ checkedRowKeys }"
                  @click-row="clickRowEffect"
                  @dblclick-row="runPositiveClick"
                  @loaded-rows="handleLoadedRows"
                  @update:checked-row-keys="updateCheckedRowKeysEffect"
                />
              </div>
            </template>
          </NPresetPicker>
          <span class="demo-preset-picker-value">当前值：{{ JSON.stringify(multiValue) }}</span>
        </NFlex>
      </NFlex>

      <NFlex size="small" wrap>
        <NButton size="small" @click="singleRef?.showModal()">
          showModal()
        </NButton>
        <NButton size="small" @click="singleRef?.setCheckedRowKeys([1, 2])">
          setCheckedRowKeys([1, 2])
        </NButton>
        <NButton size="small" @click="singleRef?.pruneSelection([3])">
          pruneSelection([3])
        </NButton>
        <NButton size="small" @click="singleRef?.clearValue()">
          clearValue()
        </NButton>
        <NButton size="small" @click="singleRef?.runPositiveClick()">
          runPositiveClick()
        </NButton>
      </NFlex>

      <div class="demo-preset-picker-logs">
        <div v-for="(item, index) in logs" :key="index">
          {{ item }}
        </div>
        <span v-if="!logs.length" class="demo-preset-picker-value">事件日志</span>
      </div>
    </NFlex>
  </NCard>
</template>

<style scoped>
.demo-preset-picker-body {
  width: 840px;
  max-width: 100%;
}

.demo-preset-picker-title {
  font-size: 13px;
  font-weight: 600;
  opacity: 0.75;
}

.demo-preset-picker-label {
  min-width: 70px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-preset-picker-value {
  font-family: monospace;
  font-size: 12px;
  opacity: 0.6;
}

.demo-preset-picker-logs {
  padding: 12px;
  font-family: monospace;
  font-size: 12px;
  line-height: 1.8;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>
