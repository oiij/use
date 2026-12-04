<!-- eslint-disable no-console -->
<script setup lang='ts'>
import type { ThemeTransitionAnimation } from '@oiij/use'
import { useTheme, useThemeTransition } from '@oiij/use'
import { NButton, NFlex, NSelect } from 'naive-ui'
import { ref } from 'vue'

const animation = ref<ThemeTransitionAnimation>('reveal')

const animationOptions = [
  { label: 'reveal 模糊圆形扩散', value: 'reveal' },
  { label: 'circle 硬边圆形扩散', value: 'circle' },
  { label: 'fade 整体淡入', value: 'fade' },
  { label: 'wipe 线性擦除', value: 'wipe' },
]

const theme = useTheme({
  storageKey: '__THEME_TRANSITION__',
})
const { isDark } = theme
const { toggle, setMode } = useThemeTransition(theme, () => ({
  animation: animation.value,
}))

function onSetDark(event: MouseEvent) {
  setMode('dark', event)
}

function onSetLight(event: MouseEvent) {
  setMode('light', event)
}
</script>

<template>
  <NFlex vertical>
    当前主题：{{ isDark ? '暗色' : '亮色' }}
    <NFlex align="center">
      <NSelect
        v-model:value="animation"
        :options="animationOptions"
        style="width: 220px;"
      />
      <NButton @click="toggle">
        从点击位置扩散切换
      </NButton>
      <NButton :disabled="isDark" @click="onSetDark">
        暗色
      </NButton>
      <NButton :disabled="!isDark" @click="onSetLight">
        亮色
      </NButton>
    </NFlex>
    <span>已是该主题时点击不会播放动画（与当前主题一致时只同步状态）。</span>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
