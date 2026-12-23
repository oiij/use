<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useTheme } from '@oiij/use'
import { NButton, NCard, NFlex, NTag } from 'naive-ui'

// useTheme 是页面级单例：首次调用时的选项生效，后续调用共享同一份状态
const { isDark, colorMode, systemColorMode, toggleDark, setDark, setLight, setColorMode } = useTheme({
  storageKey: '__COLOR_MODE__',
})
</script>

<template>
  <NFlex vertical>
    <NFlex align="center">
      <NTag>isDark: {{ isDark }}</NTag>
      <NTag>colorMode: {{ colorMode }}</NTag>
      <NTag>系统偏好: {{ systemColorMode }}</NTag>
    </NFlex>

    <NFlex>
      <NButton type="primary" @click="toggleDark">
        切换主题
      </NButton>
      <NButton :disabled="isDark" @click="setDark">
        暗色模式
      </NButton>
      <NButton :disabled="!isDark" @click="setLight">
        亮色模式
      </NButton>
      <NButton :disabled="colorMode === 'auto'" @click="setColorMode('auto')">
        跟随系统
      </NButton>
    </NFlex>

    <NCard
      title="主题预览"
      size="small"
      :style="{
        background: isDark ? '#1f1f1f' : '#f5f5f5',
        color: isDark ? '#f0f0f0' : '#262626',
        transition: 'background 0.3s, color 0.3s',
      }"
    >
      这段内容跟随 useTheme 的状态变化；切换后刷新页面，选择会从 localStorage 恢复。
      <template #footer>
        <span>colorMode 为 auto 时，isDark 由系统偏好决定。</span>
      </template>
    </NCard>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
