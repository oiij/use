<!-- eslint-disable no-console -->
<script setup lang='ts'>
import type { ThemeTransitionAnimation } from '@oiij/use'
import { useTheme, useThemeTransition } from '@oiij/use'
import { NButton, NFlex, NFormItem, NInputNumber, NSelect, NSwitch, NTag } from 'naive-ui'
import { ref } from 'vue'

const animation = ref<ThemeTransitionAnimation>('reveal')
const duration = ref(400)
const useOrigin = ref(true)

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
const { isTransitioning, toggle, setMode } = useThemeTransition(theme, () => ({
  animation: animation.value,
  duration: duration.value,
}))

/**
 * 以事件位置作为动画原点；关闭开关时传 undefined，动画从画布中心扩散
 */
function originOf(event: MouseEvent) {
  return useOrigin.value ? event : undefined
}

function onToggle(event: MouseEvent) {
  void toggle(originOf(event))
}

function onSetDark(event: MouseEvent) {
  void setMode('dark', originOf(event))
}

function onSetLight(event: MouseEvent) {
  void setMode('light', originOf(event))
}

function onSetAuto() {
  void setMode('auto')
}
</script>

<template>
  <NFlex vertical>
    <NFlex align="center">
      <NTag>当前主题：{{ isDark ? '暗色' : '亮色' }}</NTag>
      <NTag :type="isTransitioning ? 'warning' : 'default'">
        isTransitioning: {{ isTransitioning }}
      </NTag>
    </NFlex>

    <NFlex align="center" :wrap="true">
      <NSelect v-model:value="animation" :options="animationOptions" style="width: 220px;" />
      <NFormItem label="duration" :show-feedback="false">
        <NInputNumber v-model:value="duration" :min="100" :max="2000" :step="100" style="width: 120px;" />
      </NFormItem>
      <NFormItem label="从点击位置扩散" :show-feedback="false">
        <NSwitch v-model:value="useOrigin" />
      </NFormItem>
    </NFlex>

    <NFlex>
      <NButton type="primary" @click="onToggle">
        播放切换动画
      </NButton>
      <NButton :disabled="isDark" @click="onSetDark">
        暗色
      </NButton>
      <NButton :disabled="!isDark" @click="onSetLight">
        亮色
      </NButton>
      <NButton @click="onSetAuto">
        跟随系统
      </NButton>
    </NFlex>

    <span>目标主题与当前一致时不播放动画，只同步 colorMode；animation 与 duration 支持随参数实时变化。</span>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
