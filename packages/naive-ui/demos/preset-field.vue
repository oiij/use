<script setup lang='ts'>
import { NPresetField } from '@oiij/naive-ui/components'
import { NFlex } from 'naive-ui'
import { ref } from 'vue'

const value = ref('')
</script>

<template>
  <NFlex vertical>
    <NPresetField v-model:value="value" type="input" />
    <NPresetField type="auto-complete" />
    <NPresetField type="mention" />
    <pre>值：{{ value }}</pre>
    <NPresetField type="button" :options="{ props: { content: '按钮' } }" />
    <NPresetField type="divider" :options="{ props: { content: '分割线' } }" />
    <NPresetField type="label" :options="{ props: { content: '文字标签' } }" />
    <NPresetField type="color-picker" />
    <NPresetField type="checkbox" :options="{ props: { options: [{ label: '1', value: 1 }, { label: '2', value: 2 }] } }" />
    <NPresetField type="date-picker" />
    <NPresetField type="dynamic-tags" />
    <NPresetField type="input-number" />
    <NPresetField type="radio" :options="{ props: { options: [{ label: '1', value: 1 }, { label: '2', value: 2 }] } }" />
    <NPresetField type="rate" />
    <NPresetField type="search" />
    <NPresetField type="select" />
    <NPresetField type="slider" />
    <NPresetField type="switch" />
    <NPresetField type="time-picker" />
  </NFlex>
</template>

<style scoped lang='less'>

</style>
