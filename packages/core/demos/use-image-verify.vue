<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useImageVerify } from '@oiij/use'
import { NAlert, NButton, NCard, NFlex, NInput, NInputGroup, NTag } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

// 字符验证码：6 位纯数字、干扰线更少
const {
  value: characterInput,
  code: characterCode,
  passed: characterPassed,
  validate: validateCharacter,
  reset: resetCharacter,
  refresh: refreshCharacter,
} = useImageVerify(useTemplateRef('character-ref'), {
  type: 'character',
  width: 140,
  height: 44,
  disturbLine: 6,
  characterOptions: { length: 6, characterPool: '0123456789' },
})

// 算术验证码：乘法、数字范围 0-9
const {
  value: operationInput,
  code: operationCode,
  passed: operationPassed,
  validate: validateOperation,
  reset: resetOperation,
  refresh: refreshOperation,
} = useImageVerify(useTemplateRef('operation-ref'), {
  type: 'operation',
  width: 140,
  height: 44,
  operationOptions: { figure: 10, arith: '*' },
})

const characterMessage = ref('')
const operationMessage = ref('')

function checkCharacter() {
  validateCharacter()
    .then(() => (characterMessage.value = `验证通过，答案是 ${characterCode.value}`))
    .catch((error: Error) => (characterMessage.value = error.message))
}

function checkOperation() {
  validateOperation()
    .then(() => (operationMessage.value = `验证通过，答案是 ${operationCode.value}`))
    .catch((error: Error) => (operationMessage.value = error.message))
}
</script>

<template>
  <NFlex vertical>
    <NAlert type="info" :bordered="false">
      点击画布可刷新验证码（refreshOnClick 默认 true）。尺寸、干扰线、字符池、运算符等配置在初始化时读取。
    </NAlert>

    <NFlex :wrap="true">
      <NCard title="字符验证码（6 位数字 / 干扰线 6）" style="flex: 1; min-width: 300px;">
        <NFlex vertical>
          <NInputGroup>
            <NInput
              v-model:value="characterInput"
              placeholder="输入图中字符"
              :status="characterMessage ? (characterPassed ? 'success' : 'error') : undefined"
              @keyup.enter="checkCharacter"
            />
            <NButton @click="checkCharacter">
              validate()
            </NButton>
          </NInputGroup>
          <canvas ref="character-ref" style="cursor: pointer;" />
          <NFlex align="center" :wrap="true">
            <NButton size="small" @click="resetCharacter">
              reset()
            </NButton>
            <NButton size="small" @click="refreshCharacter">
              refresh()
            </NButton>
            <NTag>passed: {{ characterPassed }}</NTag>
            <NTag>code: {{ characterCode }}</NTag>
          </NFlex>
          <span v-if="characterMessage">{{ characterMessage }}</span>
        </NFlex>
      </NCard>

      <NCard title="算术验证码（乘法 / 0-9）" style="flex: 1; min-width: 300px;">
        <NFlex vertical>
          <NInputGroup>
            <NInput
              v-model:value="operationInput"
              placeholder="输入计算结果"
              :status="operationMessage ? (operationPassed ? 'success' : 'error') : undefined"
              @keyup.enter="checkOperation"
            />
            <NButton @click="checkOperation">
              validate()
            </NButton>
          </NInputGroup>
          <canvas ref="operation-ref" style="cursor: pointer;" />
          <NFlex align="center" :wrap="true">
            <NButton size="small" @click="resetOperation">
              reset()
            </NButton>
            <NButton size="small" @click="refreshOperation">
              refresh()
            </NButton>
            <NTag>passed: {{ operationPassed }}</NTag>
            <NTag>code: {{ operationCode }}</NTag>
          </NFlex>
          <span v-if="operationMessage">{{ operationMessage }}</span>
        </NFlex>
      </NCard>
    </NFlex>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
