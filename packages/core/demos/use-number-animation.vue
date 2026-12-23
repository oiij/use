<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useNumberAnimation } from '@oiij/use'
import { NButton, NFlex, NFormItem, NInputNumber, NProgress } from 'naive-ui'
import { computed, ref } from 'vue'

// from / duration / precision / easing 在初始化时读取一次，需要改配置时请重新创建实例
const targetA = ref(100)
const targetB = ref(100)

const {
  value: valueA,
  valueText: valueTextA,
  isActive: isActiveA,
  run: runA,
  stop: stopA,
  pause: pauseA,
  resume: resumeA,
  onStart: onStartA,
  onEnd: onEndA,
  onProgress: onProgressA,
} = useNumberAnimation(targetA, {
  manual: true,
  from: 0,
  duration: 2000,
  precision: 0,
  easing: 'easeInOut',
})

const {
  value: valueB,
  valueText: valueTextB,
  isActive: isActiveB,
  run: runB,
  pause: pauseB,
  resume: resumeB,
} = useNumberAnimation(targetB, {
  manual: true,
  from: 0,
  duration: 2000,
  precision: 2,
  easing: 'linear',
})

const percentA = computed(() => Math.min(100, Math.max(0, (valueA.value / Math.max(targetA.value, 1)) * 100)))
const percentB = computed(() => Math.min(100, Math.max(0, (valueB.value / Math.max(targetB.value, 1)) * 100)))

const logs = ref<string[]>([])
function pushLog(text: string) {
  logs.value = [`${new Date().toLocaleTimeString()} ${text}`, ...logs.value].slice(0, 6)
}

onStartA(() => pushLog('实例 A 开始'))
onEndA(() => pushLog(`实例 A 结束，valueText = ${valueTextA.value}`))
onProgressA((current) => {
  if (current % 25 === 0) {
    pushLog(`实例 A onProgress ${current}`)
  }
})
</script>

<template>
  <NFlex vertical>
    <NFlex vertical>
      <NFlex align="center" :wrap="true">
        <strong>实例 A（precision: 0 / easing: easeInOut）</strong>
        <NFormItem label="目标值" :show-feedback="false">
          <NInputNumber v-model:value="targetA" :step="10" style="width: 120px;" />
        </NFormItem>
        <NButton type="primary" @click="() => runA()">
          开始
        </NButton>
        <NButton @click="() => runA(500)">
          run(500)
        </NButton>
        <NButton :disabled="!isActiveA" @click="() => pauseA()">
          暂停
        </NButton>
        <NButton :disabled="isActiveA" @click="() => resumeA()">
          继续
        </NButton>
        <NButton @click="() => stopA()">
          跳到目标值
        </NButton>
      </NFlex>
      <NProgress :percentage="percentA" />
      <NFlex align="center" :wrap="true">
        <span>value: {{ valueA }}</span>
        <span>valueText: {{ valueTextA }}</span>
        <span>isActive: {{ isActiveA }}</span>
      </NFlex>
    </NFlex>

    <NFlex vertical>
      <NFlex align="center" :wrap="true">
        <strong>实例 B（precision: 2 / easing: linear）</strong>
        <NFormItem label="目标值" :show-feedback="false">
          <NInputNumber v-model:value="targetB" :step="10" style="width: 120px;" />
        </NFormItem>
        <NButton type="primary" @click="() => runB()">
          开始
        </NButton>
        <NButton :disabled="!isActiveB" @click="() => pauseB()">
          暂停
        </NButton>
        <NButton :disabled="isActiveB" @click="() => resumeB()">
          继续
        </NButton>
      </NFlex>
      <NProgress :percentage="percentB" />
      <NFlex align="center" :wrap="true">
        <span>value: {{ valueB }}</span>
        <span>valueText: {{ valueTextB }}</span>
      </NFlex>
    </NFlex>

    <NFlex vertical>
      <span>事件日志（实例 A）：</span>
      <span v-for="line in logs" :key="line">{{ line }}</span>
    </NFlex>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
