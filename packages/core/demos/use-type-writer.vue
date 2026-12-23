<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useTypeWriter } from '@oiij/use'
import { NButton, NFlex, NInput, NProgress, NTag } from 'naive-ui'
import { ref } from 'vue'

const text = ref('TypeWriter 逐字输出，可用于对话、字幕与终端风格文本的展示。')

// step 越大每帧输出的字符数越多；interval / step 在初始化时读取
const small = useTypeWriter(text, { manual: true, interval: 50, step: 1 })
const fast = useTypeWriter(text, { manual: true, interval: 30, step: 3 })

const {
  typedValue,
  progress,
  typeIndex,
  isTyping,
  paused,
  ended,
  restart,
  pause,
  resume,
  start,
  stop,
  onStart,
  onStop,
  onUpdate,
} = small

const logs = ref<string[]>([])
function pushLog(text: string) {
  logs.value = [`${text}`, ...logs.value].slice(0, 5)
}

onStart(() => pushLog('onStart'))
onStop(value => pushLog(`onStop: ${value.slice(-8)}`))
onUpdate(({ index }) => {
  if (index % 20 === 0) {
    pushLog(`onUpdate index=${index}`)
  }
})
</script>

<template>
  <NFlex vertical>
    <NFlex vertical>
      <span>step = 1 / interval = 50ms</span>
      <div style="min-height: 46px; padding: 8px; background: antiquewhite; border-radius: 4px;">
        {{ typedValue }}<span v-if="isTyping">▍</span>
      </div>
      <NProgress type="line" :percentage="progress" indicator-placement="inside" :height="8" />
      <NFlex align="center" :wrap="true">
        <NButton type="primary" @click="restart">
          restart()
        </NButton>
        <NButton @click="start">
          start()
        </NButton>
        <NButton :disabled="!isTyping" @click="pause">
          pause()
        </NButton>
        <NButton :disabled="!paused" @click="resume">
          resume()
        </NButton>
        <NButton @click="stop">
          stop()（直接显示全文）
        </NButton>
        <NTag>index: {{ typeIndex }}</NTag>
        <NTag>isTyping: {{ isTyping }}</NTag>
        <NTag>paused: {{ paused }}</NTag>
        <NTag>ended: {{ ended }}</NTag>
      </NFlex>
    </NFlex>

    <NFlex vertical>
      <span>step = 3 / interval = 30ms（同一份文本，速度更快）</span>
      <div style="min-height: 46px; padding: 8px; background: #1f1f1f; color: #7ee787; border-radius: 4px; font-family: monospace;">
        {{ fast.typedValue.value }}<span v-if="fast.isTyping.value">▍</span>
      </div>
      <NFlex>
        <NButton @click="fast.restart">
          restart()
        </NButton>
        <NButton :disabled="!fast.isTyping.value" @click="fast.pause">
          pause()
        </NButton>
        <NButton :disabled="!fast.paused.value" @click="fast.resume">
          resume()
        </NButton>
      </NFlex>
    </NFlex>

    <NFlex vertical>
      <span>修改文本会从当前位置重新开始（新文本不是旧文本的延续时从头打）：</span>
      <NInput v-model:value="text" type="textarea" :autosize="{ minRows: 2, maxRows: 4 }" />
    </NFlex>

    <NFlex vertical>
      <span>事件日志：</span>
      <span v-for="line in logs" :key="line">{{ line }}</span>
    </NFlex>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
