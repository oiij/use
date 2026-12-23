<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useScanCode } from '@oiij/use'
import { NAlert, NButton, NFlex, NInput, NInputGroup, NTag } from 'naive-ui'
import { ref } from 'vue'

const payload = ref('6901234567892')

const { code, scanning, onScan } = useScanCode()

const history = ref<string[]>([])

onScan((value) => {
  history.value = [value, ...history.value].slice(0, 5)
})

/**
 * 模拟扫码枪：连续派发字符按键，最后补一个 Enter
 */
function mock() {
  for (const char of payload.value) {
    window.dispatchEvent(new KeyboardEvent('keydown', {
      key: char,
      code: `Key${char.toUpperCase()}`,
      bubbles: true,
    }))
  }
  window.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'Enter',
    code: 'Enter',
    bubbles: true,
  }))
}

/** 慢速输入：按键间隔 200ms，超过默认 timeout（100ms），缓冲被重置，不会识别为扫码 */
function mockSlowly() {
  const text = payload.value
  text.split('').forEach((char, index) => {
    setTimeout(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', {
        key: char,
        code: `Key${char.toUpperCase()}`,
        bubbles: true,
      }))
    }, index * 200)
  })
  setTimeout(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      bubbles: true,
    }))
  }, text.length * 200)
}
</script>

<template>
  <NFlex vertical>
    <NAlert type="info" :bordered="false">
      扫码枪会快速连续输入字符并以 Enter 结束。默认 timeout 为 100ms：两次按键间隔超过该值就会重置缓冲，
      因此在下方输入框里正常打字不会被识别（ignoreEditable 默认 true）。
    </NAlert>

    <NInputGroup>
      <NInput v-model:value="payload" placeholder="扫码内容" />
      <NButton type="primary" @click="mock">
        模拟扫码
      </NButton>
      <NButton @click="mockSlowly">
        慢速输入（不会识别）
      </NButton>
    </NInputGroup>

    <NFlex align="center" :wrap="true">
      <NTag :type="scanning ? 'warning' : 'default'">
        scanning: {{ scanning }}
      </NTag>
      <NTag>code: {{ code || '（空）' }}</NTag>
    </NFlex>

    <NFlex vertical>
      <span>扫码历史（onScan）：</span>
      <span v-for="item in history" :key="item">{{ item }}</span>
      <span v-if="!history.length">（暂无）</span>
    </NFlex>

    <NInput placeholder="在这里打字不会触发扫码识别" />
  </NFlex>
</template>

<style scoped lang='less'>

</style>
