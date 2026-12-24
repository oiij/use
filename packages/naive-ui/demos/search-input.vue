<script setup lang='ts'>
import type { ButtonProps } from 'naive-ui'
import { NSearchInput } from '@oiij/naive-ui/components'
import { NButton, NFlex, NSelect, NSwitch, NTag } from 'naive-ui'
import { ref } from 'vue'

const keyword = ref<string | null>('naive-ui')
const manualKeyword = ref<string | null>('')
const loading = ref(false)
const type = ref<ButtonProps['type']>('primary')
const logs = ref<string[]>([])

function log(text: string) {
  logs.value.unshift(`${new Date().toLocaleTimeString('zh-CN')} ${text}`)
  logs.value = logs.value.slice(0, 8)
}

function onRemoteSearch(value: string | null | undefined) {
  log(`自动搜索（500ms 防抖）：${value ?? ''}`)
  loading.value = true
  setTimeout(() => {
    loading.value = false
  }, 800)
}

const typeOptions = [
  { label: 'default', value: 'default' },
  { label: 'primary', value: 'primary' },
  { label: 'info', value: 'info' },
  { label: 'success', value: 'success' },
  { label: 'warning', value: 'warning' },
  { label: 'error', value: 'error' },
]
</script>

<template>
  <NFlex vertical size="large">
    <!-- 1. 默认：autoTrigger=true（500ms 防抖自动触发），带文字搜索按钮 -->
    <NFlex align="center" size="small">
      <span class="demo-search-label">自动触发 + 文字按钮</span>
      <NSearchInput
        v-model:value="keyword"
        :type="type"
        :loading="loading"
        search-button
        placeholder="输入即搜（500ms 防抖）"
        style="width: 360px"
        @update:value="onRemoteSearch"
      />
    </NFlex>

    <!-- 2. 关闭自动触发，只靠按钮 / 回车 -->
    <NFlex align="center" size="small">
      <span class="demo-search-label">autoTrigger=false + 图标按钮</span>
      <NSearchInput
        v-model:value="manualKeyword"
        :auto-trigger="false"
        search-button="icon"
        placeholder="回车或点击按钮才触发"
        style="width: 360px"
        @update:value="v => log(`手动触发：${v ?? ''}`)"
      />
    </NFlex>

    <!-- 3. 自定义防抖时长（数字即延迟毫秒） -->
    <NFlex align="center" size="small">
      <span class="demo-search-label">autoTrigger=1000</span>
      <NSearchInput
        v-model:value="keyword"
        :auto-trigger="1000"
        :search-button="false"
        placeholder="1s 后才触发，且不显示按钮"
        style="width: 360px"
        @update:value="v => log(`1s 防抖：${v ?? ''}`)"
      />
    </NFlex>

    <!-- 4. 插槽：prefix-icon / button / button-icon -->
    <NFlex align="center" size="small">
      <span class="demo-search-label">插槽定制</span>
      <NSearchInput
        v-model:value="keyword"
        search-button
        style="width: 420px"
        :button-props="{ type: 'primary', secondary: true }"
        @update:value="v => log(`插槽版搜索：${v ?? ''}`)"
      >
        <template #prefix-icon>
          <span>🔍</span>
        </template>
        <template #button="{ value, loading: btnLoading }">
          <NButton type="primary" :loading="btnLoading" @click="log(`button 插槽：${value ?? ''}`)">
            查一下
          </NButton>
        </template>
      </NSearchInput>
    </NFlex>

    <NFlex align="center" size="small">
      <span class="demo-search-label">type / loading</span>
      <NSelect v-model:value="type" :options="typeOptions" style="width: 140px" size="small" />
      <NSwitch v-model:value="loading" />
      <NTag v-if="loading" size="small" type="warning">
        搜索中，结束后输入框会自动聚焦
      </NTag>
    </NFlex>

    <div class="demo-search-logs">
      <div v-for="(item, index) in logs" :key="index">
        {{ item }}
      </div>
      <span v-if="!logs.length" class="demo-search-empty">搜索事件日志</span>
    </div>
  </NFlex>
</template>

<style scoped>
.demo-search-label {
  min-width: 200px;
  font-size: 13px;
  opacity: 0.75;
}

.demo-search-logs {
  padding: 12px;
  font-family: monospace;
  font-size: 12px;
  line-height: 1.8;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}

.demo-search-empty {
  font-size: 12px;
  opacity: 0.5;
}
</style>
