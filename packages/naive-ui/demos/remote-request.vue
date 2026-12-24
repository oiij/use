<script setup lang='ts'>
import { NRemoteRequest } from '@oiij/naive-ui/components'
import { NAlert, NButton, NCard, NFlex, NPagination, NSwitch, NTag } from 'naive-ui'
import { computed, ref } from 'vue'

type Params = {
  page?: number
  pageSize?: number
  search?: string
}
type Row = {
  id: number
  name: string
  page: number
}
// 嵌套响应：配合 fields 演示点路径取值
type Res = {
  data: {
    items: Row[]
    total: number
  }
}

const manual = ref(true)
const cacheEnabled = ref(true)
const logs = ref<string[]>([])

const cacheOptions = computed(() => cacheEnabled.value
  ? { key: 'demo-remote-request', staleTime: 30_000, cacheTime: 300_000, max: 20 }
  : undefined)

function log(text: string) {
  logs.value.unshift(`${new Date().toLocaleTimeString('zh-CN')} ${text}`)
  logs.value = logs.value.slice(0, 8)
}

// search 传 'error' 时模拟请求失败，用来演示 onError / 乐观更新回滚
function api(params?: Params) {
  const { page = 1, pageSize = 10, search = '' } = params ?? {}
  return new Promise<Res>((resolve, reject) => {
    setTimeout(() => {
      if (search === 'error') {
        reject(new Error('模拟请求失败（search = error）'))
        return
      }
      const start = (page - 1) * pageSize
      resolve({
        data: {
          items: Array.from({ length: pageSize }).map((_, index) => ({
            id: start + index + 1,
            name: `第 ${start + index + 1} 条`,
            page,
          })),
          total: 100,
        },
      })
    }, 600)
  })
}
</script>

<template>
  <NCard title="NRemoteRequest">
    <NFlex vertical size="medium">
      <NAlert type="info" :bordered="false">
        只负责请求与状态，渲染交给默认插槽；插槽作用域里能拿到 useDataRequest 的全部返回（含 pagination、fromCache、runOptimistic 等）。
      </NAlert>

      <NFlex align="center" size="small" wrap>
        <span class="demo-remote-request-label">manual</span>
        <NSwitch v-model:value="manual" size="small" />
        <span class="demo-remote-request-label">cache</span>
        <NSwitch v-model:value="cacheEnabled" size="small" />
      </NFlex>

      <!-- @vue-generic {Params,Res,Row} -->
      <NRemoteRequest
        :api="api"
        :manual="manual"
        :cache="cacheOptions"
        :fields="{ list: 'data.items', count: 'data.total' }"
        :default-params="{ page: 1, pageSize: 5 }"
        @before="params => log(`before → ${JSON.stringify(params)}`)"
        @success="(res, params) => log(`success → ${res.data.items.length} 条，params=${JSON.stringify(params)}`)"
        @error="(err, params) => log(`error → ${err.message}，params=${JSON.stringify(params)}`)"
        @finally="(_params, data, err) => log(`finally → ${err ? '失败' : `成功 ${data?.data.items.length ?? 0} 条`}`)"
      >
        <template
          #default="{
            loading,
            list,
            params,
            pagination,
            paginationProps,
            fromCache,
            error,
            run,
            runParams,
            refresh,
            mutate,
            runOptimistic,
            invalidateCache,
            clearRequestCache,
            warmCache,
          }"
        >
          <NFlex vertical size="small">
            <NFlex align="center" size="small" wrap>
              <NButton size="small" type="primary" :loading="loading" @click="run()">
                run()
              </NButton>
              <NButton size="small" :loading="loading" @click="refresh()">
                refresh()
              </NButton>
              <NButton size="small" :disabled="loading" @click="runParams({ page: pagination.page + 1 })">
                下一页
              </NButton>
              <NButton size="small" :disabled="loading" @click="runParams({ search: 'error' })">
                制造失败
              </NButton>
              <NButton
                size="small"
                @click="runOptimistic(
                  { page: pagination.page },
                  current => ({
                    data: {
                      items: [{ id: -1, name: '乐观插入的行（失败会自动回滚）', page: pagination.page }, ...(current?.data.items ?? [])],
                      total: (current?.data.total ?? 0) + 1,
                    },
                  }),
                  { patchPagination: { itemCount: pagination.itemCount + 1 } },
                )"
              >
                runOptimistic 插入一行
              </NButton>
              <NButton size="small" @click="mutate({ data: { items: [], total: 0 } })">
                mutate 清空数据
              </NButton>
              <NButton size="small" @click="warmCache({ page: 2 })">
                warmCache 预热第 2 页
              </NButton>
              <NButton size="small" @click="invalidateCache()">
                invalidateCache()
              </NButton>
              <NButton size="small" @click="clearRequestCache()">
                clearRequestCache()
              </NButton>
            </NFlex>

            <NFlex align="center" size="small" wrap>
              <NTag size="small" :type="loading ? 'warning' : 'default'" :bordered="false">
                loading: {{ loading }}
              </NTag>
              <NTag v-if="fromCache" size="small" type="success" :bordered="false">
                命中了缓存
              </NTag>
              <NTag v-if="error" size="small" type="error" :bordered="false">
                error: {{ error.message }}
              </NTag>
              <NTag size="small" :bordered="false">
                params: {{ JSON.stringify(params?.[0]) }}
              </NTag>
            </NFlex>

            <div class="demo-remote-request-list">
              <div v-for="item in list" :key="item.id">
                #{{ item.id }} {{ item.name }}（page {{ item.page }}）
              </div>
              <span v-if="!list.length && !loading" class="demo-remote-request-hint">
                暂无数据，点 run() 请求
              </span>
            </div>

            <NPagination v-bind="paginationProps" @update:page="page => runParams({ page })" />
          </NFlex>
        </template>
      </NRemoteRequest>

      <div class="demo-remote-request-logs">
        <div v-for="(item, index) in logs" :key="index">
          {{ item }}
        </div>
        <span v-if="!logs.length" class="demo-remote-request-hint">事件日志</span>
      </div>
    </NFlex>
  </NCard>
</template>

<style scoped>
.demo-remote-request-label {
  min-width: 60px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-remote-request-list {
  min-height: 140px;
  padding: 12px;
  font-size: 13px;
  line-height: 1.9;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}

.demo-remote-request-hint {
  font-size: 12px;
  opacity: 0.5;
}

.demo-remote-request-logs {
  padding: 12px;
  font-family: monospace;
  font-size: 12px;
  line-height: 1.8;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>
