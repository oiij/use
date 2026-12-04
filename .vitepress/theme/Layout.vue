<!-- .vitepress/theme/Layout.vue -->

<script setup lang="ts">
import { NConfigProviders } from '@oiij/naive-ui/components'
import { darkTheme } from 'naive-ui'
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme'

const { isDark } = useData()
</script>

<template>
  <NConfigProviders :config-provider-props="{ theme: isDark ? darkTheme : undefined }">
    <DefaultTheme.Layout />
  </NConfigProviders>
</template>

<style>
.VPSwitchAppearance {
  width: 22px !important;
}

.VPSwitchAppearance .check {
  transform: none !important;
}

.vitepress-demo-plugin__container > .vitepress-demo-plugin-preview {
  box-sizing: border-box;
}
</style>
