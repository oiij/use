<!-- eslint-disable no-alert -->
<script setup lang="ts">
import type { TabItemKey, TabsOption, TabsTheme } from '@oiij/chrome-tabs'
import { ChromeTabs } from '@oiij/chrome-tabs'
import { h, ref, shallowReactive } from 'vue'
import CustomLoadingIcon from './icons/CustomLoadingIcon.vue'
import DogIcon from './icons/DogIcon.vue'
import MageDashboardPlusFill from './icons/MageDashboardPlusFill.vue'

const theme = ref<TabsTheme>('light')
const value = ref<TabItemKey | null>('tab1')
const options = shallowReactive<TabsOption[]>([
  {
    key: 'tab1',
    label: 'Closable',
    icon: () => h(MageDashboardPlusFill),
    closable: true,
  },
  {
    key: 'tab2',
    label: 'Icon',
    icon: () => h(DogIcon, { style: { width: '20px', height: '20px' } }),
  },
  {
    key: 'tab3',
    label: 'Disabled',
    disabled: true,
  },
  {
    key: 'tab4',
    label: 'Loading',
    loading: true,
  },
  {
    key: 'tab5',
    label: 'CustomLoadingIcon',
    loading: true,
    loadingIcon: () => h(CustomLoadingIcon),
  },
  {
    key: 'tab6',
    label: 'ContextMenu',
    onContextMenu: () => alert('contextmenu'),
  },
  {
    key: 'tab7',
    label: () => h('strong', 'VNode Label'),
  },
])

function handleAdd() {
  const key = `tab${options.length + 1}`
  options.push({ key, label: key.toUpperCase(), closable: true })
  value.value = key
}

function handleClose(key: TabItemKey) {
  const index = options.findIndex(item => item.key === key)
  if (index < 0)
    return
  options.splice(index, 1)
  if (value.value === key)
    value.value = options[Math.min(index, options.length - 1)]?.key ?? null
}
</script>

<template>
  <div class="demo">
    <button type="button" class="demo-theme" @click="theme = theme === 'light' ? 'dark' : 'light'">
      切换主题：{{ theme }}
    </button>
    <ChromeTabs
      v-model:value="value"
      :options="options"
      :theme="theme"
      addable
      @add="handleAdd"
      @close="handleClose"
    />
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.demo-theme {
  align-self: flex-start;
  padding: 4px 10px;
  border: 1px solid #d0d0d0;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
}
</style>
