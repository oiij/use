<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useAutoRatio } from '@oiij/use'
import { NFlex, NInputNumber } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

// 同一个容器作为参考尺寸，两个子元素各自保持不同宽高比
useAutoRatio(useTemplateRef('wide-ref'), 16 / 9, useTemplateRef('target-ref'))
useAutoRatio(useTemplateRef('square-ref'), 1, useTemplateRef('target-ref'))

const container = ref({
  width: 480,
  height: 300,
})
</script>

<template>
  <NFlex vertical>
    <NFlex align="center" :wrap="true">
      <span>参考容器尺寸：</span>
      <NInputNumber v-model:value="container.width" :min="100" :max="900" :step="20">
        <template #prefix>
          宽
        </template>
      </NInputNumber>
      <NInputNumber v-model:value="container.height" :min="100" :max="600" :step="20">
        <template #prefix>
          高
        </template>
      </NInputNumber>
      <span>拖动数值即可看到元素在容器内等比缩放</span>
    </NFlex>

    <div
      ref="target-ref"
      :style="{
        width: `${container.width}px`,
        height: `${container.height}px`,
        background: 'antiquewhite',
        resize: 'both',
        overflow: 'auto',
        padding: '8px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: '12px',
      }"
    >
      <div ref="wide-ref" style="background: darkcyan; color: white; display: flex; align-items: center; justify-content: center;">
        16:9
      </div>
      <div ref="square-ref" style="background: darkslateblue; color: white; display: flex; align-items: center; justify-content: center;">
        1:1
      </div>
    </div>

    <span>不传第三个参数时以窗口为参考；显式传入 target 元素后不再挂 window resize 监听。</span>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
