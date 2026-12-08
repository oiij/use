<script setup lang='ts'>
import { NSender } from '@oiij/naive-ui/components'
import { NButton, NFlex, NRadio, NRadioGroup, NTag, NText } from 'naive-ui'
import { onBeforeUnmount, ref } from 'vue'

const value = ref('')
const loading = ref(false)
const submitType = ref<'enter' | 'shiftEnter'>('enter')
const sent = ref<string[]>([])
let timer: ReturnType<typeof setTimeout> | undefined

function handleSubmit(content: string) {
  sent.value = [content, ...sent.value]
  loading.value = true
  timer = setTimeout(() => {
    loading.value = false
  }, 1500)
}

function handleCancel() {
  clearTimeout(timer)
  loading.value = false
}

onBeforeUnmount(() => {
  clearTimeout(timer)
})
</script>

<template>
  <NFlex vertical size="large">
    <NFlex align="center" size="large">
      <NText depth="3">
        提交方式
      </NText>
      <NRadioGroup v-model:value="submitType">
        <NRadio value="enter">
          Enter 发送
        </NRadio>
        <NRadio value="shiftEnter">
          Shift + Enter 发送
        </NRadio>
      </NRadioGroup>
    </NFlex>
    <NSender
      v-model:value="value"
      :loading="loading"
      :submit-type="submitType"
      placeholder="输入消息，Enter 发送，Shift + Enter 换行"
      @submit="handleSubmit"
      @cancel="handleCancel"
    >
      <template #actions>
        <NButton size="tiny" quaternary :disabled="!sent.length" @click="sent = []">
          清空记录
        </NButton>
      </template>
    </NSender>
    <NFlex v-if="sent.length" vertical size="small">
      <NText depth="3">
        已发送
      </NText>
      <NFlex size="small">
        <NTag
          v-for="(item, index) in sent"
          :key="index"
          type="success"
          :bordered="false"
        >
          {{ item }}
        </NTag>
      </NFlex>
    </NFlex>
  </NFlex>
</template>
