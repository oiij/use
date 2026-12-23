<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useBoolean } from '@oiij/use'
import { NAlert, NButton, NFlex, NTag } from 'naive-ui'

const { value: visible, setTrue: open, setFalse: close, setValue, toggle } = useBoolean()
</script>

<template>
  <NFlex vertical>
    <NFlex align="center">
      <NButton type="primary" @click="open">
        打开
      </NButton>
      <NButton @click="close">
        关闭
      </NButton>
      <NButton @click="toggle">
        切换
      </NButton>
      <NButton @click="setValue(true)">
        setValue(true)
      </NButton>
      <NTag :type="visible ? 'success' : 'default'">
        value: {{ visible }}
      </NTag>
    </NFlex>

    <NAlert v-if="visible" type="success" title="内容已展开">
      这里是受 useBoolean 控制的内容，点击「关闭」或「切换」即可收起。
    </NAlert>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
