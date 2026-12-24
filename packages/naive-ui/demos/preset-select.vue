<script setup lang='ts'>
import type { OptionFormat, PresetSelectInst } from '@oiij/naive-ui/components'
import type { SelectOption } from 'naive-ui'
import { NPresetSelect } from '@oiij/naive-ui/components'
import { NButton, NCard, NFlex, NSwitch, NTag } from 'naive-ui'
import { computed, ref, useTemplateRef } from 'vue'

type Params = {
  id?: number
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
  params: Params | undefined
}

const selectRef = useTemplateRef<PresetSelectInst>('select-ref')

const single = ref<number | null>(3)
const multi = ref<number[]>([1, 2])
const footerOnly = ref<number | null>(1)
const manual = ref(false)
const cacheEnabled = ref(true)
const prefetch = ref(true)
const disabled = ref(false)
const logs = ref<string[]>([])

const cacheOptions = computed(() => cacheEnabled.value
  ? { key: 'demo-preset-select', staleTime: 30_000, cacheTime: 300_000, max: 20 }
  : undefined)

// 模拟接口：支持分页与搜索，id 为 3 的行会被 optionFormat 过滤掉
function api(params?: Params) {
  const { page = 1, pageSize = 10, search = '' } = params ?? {}
  return new Promise<Res>((resolve) => {
    setTimeout(() => {
      const start = (page - 1) * pageSize
      resolve({
        list: Array.from({ length: pageSize }).map((_, index) => {
          const id = start + index + 1
          return { id, name: `${search ? `${search} - ` : ''}选项 ${id}` }
        }),
        count: 100,
        params,
      })
    }, 600)
  })
}

const optionFormat: OptionFormat<Row> = row => row.id === 3 ? null : { label: row.name, value: row.id }
const fallbackLabel = (val: string | number) => ({ label: `未知选项 ${val}`, value: val })

function log(text: string) {
  logs.value.unshift(`${new Date().toLocaleTimeString('zh-CN')} ${text}`)
  logs.value = logs.value.slice(0, 8)
}

function onUpdateValue(val: number | number[] | null, option: SelectOption | SelectOption[] | null, raw: Row | Row[] | null) {
  log(`update:value → ${JSON.stringify(val)}，raw=${JSON.stringify(raw)}，option=${Array.isArray(option) ? option.length : (option ? 1 : 0)} 项`)
}
</script>

<template>
  <NCard title="NPresetSelect">
    <NFlex vertical size="large">
      <!-- 单选 + 分页 + 缓存 + 全部插槽 -->
      <NFlex vertical size="small">
        <span class="demo-preset-select-title">
          单选 · pagination · cache · prefetch · 插槽
        </span>
        <!-- @vue-generic {number,Params,Res,Row} -->
        <NPresetSelect
          ref="select-ref"
          v-model:value="single"
          :api="api"
          :cache="cacheOptions"
          :prefetch="prefetch"
          :manual="manual"
          :disabled="disabled"
          :fallback-label="fallbackLabel"
          :option-format="optionFormat"
          :fields="{ label: 'name', value: 'id', search: 'search' }"
          :pagination="{ pageSizes: [10, 20, 50], showSizePicker: true }"
          clearable
          style="width: 320px"
          @update:value="onUpdateValue"
          @search="keyword => log(`search → ${keyword}`)"
          @success="(res, params) => log(`success → ${res.list.length} 条，params=${JSON.stringify(params)}`)"
          @update:show="show => log(`update:show → ${show}`)"
          @update:page="page => log(`update:page → ${page}`)"
          @update:page-size="pageSize => log(`update:pageSize → ${pageSize}`)"
        >
          <template #header>
            <NTag size="small" type="info" :bordered="false">
              header 插槽：可按关键词过滤
            </NTag>
          </template>
          <template #footer-extra>
            <span class="demo-preset-select-footer">footer-extra：共 100 条</span>
            <NButton size="tiny" type="primary" @click="log('点击了 footer-extra 的新增')">
              新增
            </NButton>
          </template>
          <template #arrow>
            <span class="demo-preset-select-arrow">▾</span>
          </template>
        </NPresetSelect>
        <span class="demo-preset-select-value">当前值：{{ single }}</span>
      </NFlex>

      <!-- 多选 + 自定义分页大小 + 空状态插槽 -->
      <NFlex vertical size="small">
        <span class="demo-preset-select-title">
          多选 · 自定义空状态 · 默认参数
        </span>
        <!-- @vue-generic {number[],Params,Res,Row} -->
        <NPresetSelect
          v-model:value="multi"
          :api="api"
          multiple
          clearable
          :debounce="300"
          :default-params="{ pageSize: 20 }"
          :fields="{ label: 'name', value: 'id' }"
          :pagination="{ pageSizes: [20, 50, 100] }"
          style="width: 420px"
          @update:value="onUpdateValue"
          @search="keyword => log(`多选 search → ${keyword}`)"
        >
          <template #empty>
            <span class="demo-preset-select-footer">empty 插槽：没有匹配的选项</span>
          </template>
          <template #footer-extra>
            <NButton size="tiny" @click="log('多选 footer-extra：批量操作')">
              批量操作
            </NButton>
          </template>
        </NPresetSelect>
        <span class="demo-preset-select-value">当前值：{{ JSON.stringify(multi) }}</span>
      </NFlex>

      <!-- footer 插槽：完全替换底部 action 区域 -->
      <NFlex vertical size="small">
        <span class="demo-preset-select-title">
          footer 插槽 · 完全替换底部（footer-extra 与分页器不再渲染）
        </span>
        <!-- @vue-generic {number,Params,Res,Row} -->
        <NPresetSelect
          v-model:value="footerOnly"
          :api="api"
          :fields="{ label: 'name', value: 'id' }"
          :option-format="optionFormat"
          :pagination="{ pageSizes: [10, 20, 50] }"
          style="width: 320px"
          @update:value="onUpdateValue"
        >
          <template #footer="{ pagination }">
            <span class="demo-preset-select-footer">
              共 {{ pagination.itemCount }} 条 / 第 {{ pagination.page }} 页
            </span>
            <NButton size="tiny" quaternary @click="log('footer 插槽里的自定义按钮')">
              自定义操作
            </NButton>
          </template>
        </NPresetSelect>
      </NFlex>

      <NFlex align="center" size="small" wrap>
        <span class="demo-preset-select-label">manual</span>
        <NSwitch v-model:value="manual" size="small" />
        <span class="demo-preset-select-label">cache</span>
        <NSwitch v-model:value="cacheEnabled" size="small" />
        <span class="demo-preset-select-label">prefetch</span>
        <NSwitch v-model:value="prefetch" size="small" />
        <span class="demo-preset-select-label">disabled</span>
        <NSwitch v-model:value="disabled" size="small" />
      </NFlex>

      <NFlex size="small" wrap>
        <NButton size="small" @click="selectRef?.refresh()">
          refresh() 重新请求
        </NButton>
        <NButton size="small" @click="selectRef?.warmCache({ page: 2 }); log('warmCache({ page: 2 })')">
          warmCache 预热第 2 页
        </NButton>
        <NButton size="small" @click="selectRef?.invalidateCache()">
          invalidateCache()
        </NButton>
        <NButton size="small" @click="selectRef?.clearRequestCache()">
          clearRequestCache()
        </NButton>
        <NButton size="small" @click="selectRef?.forgetSelected([3, 4]); log('forgetSelected([3, 4])')">
          forgetSelected([3, 4])
        </NButton>
        <NButton size="small" @click="selectRef?.runParams({ page: 1 })">
          runParams({ page: 1 })
        </NButton>
      </NFlex>

      <div class="demo-preset-select-logs">
        <div v-for="(item, index) in logs" :key="index">
          {{ item }}
        </div>
        <span v-if="!logs.length" class="demo-preset-select-footer">事件日志</span>
      </div>
    </NFlex>
  </NCard>
</template>

<style scoped>
.demo-preset-select-title {
  font-size: 13px;
  font-weight: 600;
  opacity: 0.75;
}

.demo-preset-select-label {
  min-width: 60px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-preset-select-value {
  font-family: monospace;
  font-size: 12px;
  opacity: 0.6;
}

.demo-preset-select-footer {
  font-size: 12px;
  opacity: 0.6;
}

.demo-preset-select-arrow {
  font-size: 12px;
}

.demo-preset-select-logs {
  padding: 12px;
  font-family: monospace;
  font-size: 12px;
  line-height: 1.8;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>
