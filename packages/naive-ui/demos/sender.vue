<script setup lang='ts'>
import { NSender } from '@oiij/naive-ui/components'
import { NAlert, NButton, NCard, NFlex, NInputNumber, NRadio, NRadioGroup, NSwitch, NTag } from 'naive-ui'
import { computed, ref, useTemplateRef } from 'vue'

const senderRef = useTemplateRef<{ focus: () => void, blur: () => void }>('sender-ref')

const draft = ref('')
const submitType = ref<'enter' | 'shiftEnter'>('enter')
const loading = ref(false)
const disabled = ref(false)
const clearOnSubmit = ref(true)
const maxLength = ref<number | null>(40)
const sent = ref<string[]>([])
const events = ref<string[]>([])

const submitHint = computed(() => submitType.value === 'enter' ? 'Enter 发送 / Shift+Enter 换行' : 'Shift+Enter 发送 / Enter 换行')

function record(event: string) {
  events.value.unshift(`${new Date().toLocaleTimeString('zh-CN')} ${event}`)
  events.value = events.value.slice(0, 6)
}

function onSubmit(value: string) {
  sent.value.unshift(value)
  record(`submit：${value}`)
  // 模拟异步发送：发送中按钮变成取消
  loading.value = true
  setTimeout(() => {
    loading.value = false
  }, 800)
  // clearOnSubmit 为 false 时由父级决定何时清空
  if (!clearOnSubmit.value)
    draft.value = ''
}
</script>

<template>
  <NFlex vertical size="large">
    <NCard>
      <NFlex vertical size="medium">
        <NAlert type="info" :bordered="false">
          {{ submitHint }}；clearOnSubmit 为 true 时提交后自动清空，为 false 时由父级清空（示例里父级在 submit 回调中置空）。
        </NAlert>

        <NSender
          ref="sender-ref"
          v-model:value="draft"
          placeholder="输入消息…"
          :submit-type="submitType"
          :loading="loading"
          :disabled="disabled"
          :max-length="maxLength ?? undefined"
          :clear-on-submit="clearOnSubmit"
          :autosize="{ minRows: 2, maxRows: 5 }"
          :input-props="{ maxlength: 200, style: 'font-size: 14px' }"
          @submit="onSubmit"
          @cancel="record('cancel：点击了发送中的按钮')"
        >
          <template #actions>
            <NFlex size="small" align="center">
              <NTag size="small" :bordered="false">
                附件
              </NTag>
              <NTag size="small" :bordered="false">
                语音
              </NTag>
            </NFlex>
          </template>
        </NSender>

        <NFlex align="center" size="small" wrap>
          <span class="demo-sender-label">submitType</span>
          <NRadioGroup v-model:value="submitType" size="small">
            <NRadio value="enter">
              enter
            </NRadio>
            <NRadio value="shiftEnter">
              shiftEnter
            </NRadio>
          </NRadioGroup>
          <span class="demo-sender-label">clearOnSubmit</span>
          <NSwitch v-model:value="clearOnSubmit" size="small" />
          <span class="demo-sender-label">disabled</span>
          <NSwitch v-model:value="disabled" size="small" />
          <span class="demo-sender-label">loading</span>
          <NSwitch v-model:value="loading" size="small" />
          <span class="demo-sender-label">maxLength</span>
          <NInputNumber v-model:value="maxLength" :min="0" :step="10" style="width: 120px" size="small" />
          <NButton size="small" @click="senderRef?.focus()">
            focus()
          </NButton>
          <NButton size="small" @click="senderRef?.blur()">
            blur()
          </NButton>
        </NFlex>
      </NFlex>
    </NCard>

    <!-- 自定义提交按钮：submit 插槽拿到 loading / disabled -->
    <NCard title="submit 插槽">
      <NSender
        v-model:value="draft"
        placeholder="这里用自定义发送按钮"
        :submit-type="submitType"
        :loading="loading"
        @submit="onSubmit"
      >
        <template #submit="{ loading: submitLoading, disabled: submitDisabled }">
          <NButton type="primary" :loading="submitLoading" :disabled="submitDisabled" @click="onSubmit(draft.trim())">
            发送
          </NButton>
        </template>
      </NSender>
    </NCard>

    <NFlex vertical size="small">
      <div class="demo-sender-label">
        已发送（{{ sent.length }}）
      </div>
      <NTag v-for="(item, index) in sent.slice(0, 5)" :key="index" size="small" :bordered="false">
        {{ item }}
      </NTag>
      <span v-if="!sent.length" class="demo-sender-hint">还没有发送内容</span>
    </NFlex>

    <div class="demo-sender-events">
      <div v-for="(item, index) in events" :key="index">
        {{ item }}
      </div>
      <span v-if="!events.length" class="demo-sender-hint">事件日志</span>
    </div>
  </NFlex>
</template>

<style scoped>
.demo-sender-label {
  min-width: 100px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-sender-hint {
  font-size: 12px;
  opacity: 0.5;
}

.demo-sender-events {
  padding: 12px;
  font-family: monospace;
  font-size: 12px;
  line-height: 1.8;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>
