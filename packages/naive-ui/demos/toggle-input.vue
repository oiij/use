<script setup lang='ts'>
import { NToggleInput } from '@oiij/naive-ui/components'
import { NButton, NFlex, NInput, NInputNumber, NTag } from 'naive-ui'
import { ref } from 'vue'

const title = ref('点击这里直接编辑')
const count = ref<number>(3)
const tag = ref<string | number>('可替换的标签')
const logs = ref<string[]>([])

function pushLog(text: string) {
  logs.value.unshift(`${new Date().toLocaleTimeString('zh-CN')} ${text}`)
}
</script>

<template>
  <NFlex vertical size="large">
    <NFlex align="center" size="small">
      <span class="demo-toggle-label">单击编辑：</span>
      <NToggleInput
        v-model:value="title"
        :input-props="{ placeholder: '失焦或回车提交' }"
        @trigger="pushLog('trigger：进入编辑态')"
        @update-value="v => pushLog(`updateValue：${v}`)"
      />
    </NFlex>

    <NFlex align="center" size="small">
      <span class="demo-toggle-label">双击编辑数字：</span>
      <NToggleInput
        v-model:value="count"
        trigger="dblclick"
        :input-props="{ style: 'width: 120px' }"
        @trigger="pushLog('trigger：双击进入编辑态')"
        @update-value="v => pushLog(`updateValue：${v}`)"
      />
      <span class="demo-toggle-hint">（值类型为 number，失焦提交）</span>
    </NFlex>

    <NFlex align="center" size="small">
      <span class="demo-toggle-label">default 插槽自定义展示：</span>
      <NToggleInput v-model:value="tag" @update-value="v => pushLog(`updateValue：${v}`)">
        <template #default="{ value }">
          <NTag type="success" round>
            {{ value }}
          </NTag>
        </template>
      </NToggleInput>
    </NFlex>

    <div>
      <div class="demo-toggle-label">
        input 插槽自定义编辑器（保存 / 取消）
      </div>
      <NToggleInput
        v-model:value="tag"
        @trigger="pushLog('trigger：进入自定义编辑态')"
        @update-value="v => pushLog(`updateValue：${v}`)"
      >
        <template #default="{ value }">
          <NTag type="warning" round>
            {{ value }}
          </NTag>
        </template>
        <template #input="{ onUpdateValue, hideInput, onEmit, inputValue }">
          <NFlex size="small" align="center">
            <NInput
              :value="inputValue === undefined ? '' : String(inputValue)"
              style="width: 200px"
              @update:value="onUpdateValue"
              @keydown.enter="onEmit"
            />
            <NButton size="tiny" type="primary" @click="onEmit">
              保存
            </NButton>
            <NButton size="tiny" @click.stop="hideInput">
              取消
            </NButton>
          </NFlex>
        </template>
      </NToggleInput>
    </div>

    <div>
      <div class="demo-toggle-label">
        完整受控示例（外部也能改值）
      </div>
      <NFlex align="center" size="small">
        <NToggleInput v-model:value="count" :input-props="{ style: 'width: 120px' }" @update-value="v => pushLog(`updateValue：${v}`)" />
        <NInputNumber :value="typeof count === 'number' ? count : Number(count)" size="small" style="width: 120px" @update:value="v => (count = v ?? 0)" />
      </NFlex>
    </div>

    <div class="demo-toggle-logs">
      <div v-for="(log, index) in logs.slice(0, 6)" :key="index">
        {{ log }}
      </div>
      <span v-if="!logs.length" class="demo-toggle-hint">事件日志会显示在这里</span>
    </div>
  </NFlex>
</template>

<style scoped>
.demo-toggle-label {
  min-width: 200px;
  font-size: 13px;
  opacity: 0.75;
}

.demo-toggle-hint {
  font-size: 12px;
  opacity: 0.5;
}

.demo-toggle-logs {
  padding: 12px;
  font-family: monospace;
  font-size: 12px;
  line-height: 1.8;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>
