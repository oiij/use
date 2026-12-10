<script setup lang="ts">
import type { TabsOption, TabsTheme, TabsThemeMode } from '@oiij/tabs'
import { Tabs } from '@oiij/tabs'
import { ref, shallowRef } from 'vue'

const options = shallowRef<TabsOption[]>([
  { key: 'overview', label: '概览', icon: 'i-simple-icons-vuedotjs' },
  { key: 'members', label: '成员', icon: 'i-simple-icons-github' },
  { key: 'settings', label: '设置', icon: 'i-simple-icons-vite', closable: true },
  { key: 'archive', label: '归档', closable: true },
  { key: 'locked', label: '受限', disabled: true },
])

const value = ref('overview')
const theme = ref<TabsThemeMode>('auto')
const themes: TabsThemeMode[] = ['auto', 'light', 'dark']

const customOptions = shallowRef<TabsOption[]>([
  { key: 'design', label: '设计' },
  { key: 'develop', label: '开发' },
  { key: 'deliver', label: '交付' },
])
const customValue = ref('design')

const variantValue = ref('design')

const iconOptions = shallowRef<TabsOption[]>([
  { key: 'vue', label: 'Vue', icon: 'i-simple-icons-vuedotjs' },
  { key: 'vite', label: 'Vite', icon: 'i-simple-icons-vite' },
  { key: 'github', label: 'GitHub', icon: 'i-simple-icons-github' },
])
const alwaysValue = ref('vue')
const selectedValue = ref('vue')

const loadingValue = ref('overview')
const loadingOptions = shallowRef<TabsOption[]>([
  { key: 'overview', label: '概览' },
  { key: 'syncing', label: '同步中', loading: option => option.key === 'syncing' },
  { key: 'archive', label: '归档' },
])

const manyOptions = shallowRef<TabsOption[]>(
  Array.from({ length: 12 }, (_, index) => ({
    key: `item-${index}`,
    label: `标签 ${index + 1}`,
  })),
)
const manyValue = ref('item-0')

const customTheme: TabsTheme = {
  mode: 'dark',
  background: '#1e1b4b',
  foreground: '#a5b4fc',
  activeBackground: '#6366f1',
  activeForeground: '#ffffff',
  border: 'rgba(129, 140, 248, 0.35)',
  hoverBackground: 'rgba(129, 140, 248, 0.16)',
  closeColor: '#c7d2fe',
  shadow: '0 4px 14px rgba(79, 70, 229, 0.45)',
}

function handleClose(key: string): void {
  options.value = options.value.filter(option => option.key !== key)
  if (value.value === key)
    value.value = options.value[0]?.key ?? ''
}
</script>

<template>
  <div class="tabs-demo">
    <section class="tabs-demo__section">
      <p class="tabs-demo__title">
        基础用法（图标、可关闭项、主题切换）
      </p>
      <div class="tabs-demo__buttons">
        <button
          v-for="item in themes"
          :key="item"
          :class="{ active: theme === item }"
          @click="theme = item"
        >
          {{ item }}
        </button>
      </div>
      <Tabs
        v-model:value="value"
        :options="options"
        :theme="theme"
        @close="handleClose"
      />
      <p class="tabs-demo__hint">
        当前选中：{{ value || '无' }}；切换页面暗色模式可验证 auto 主题。
      </p>
    </section>

    <section class="tabs-demo__section">
      <p class="tabs-demo__title">
        样式变体
      </p>
      <Tabs
        v-model:value="variantValue"
        :options="customOptions"
        variant="pill"
      />
      <Tabs
        v-model:value="variantValue"
        :options="customOptions"
        variant="underline"
      />
      <Tabs
        v-model:value="variantValue"
        :options="customOptions"
        variant="segment"
      />
      <Tabs
        v-model:value="variantValue"
        :options="customOptions"
        variant="chrome"
      />
    </section>

    <section class="tabs-demo__section">
      <p class="tabs-demo__title">
        图标模式
      </p>
      <Tabs
        v-model:value="alwaysValue"
        :options="iconOptions"
        icons="always"
      />
      <Tabs
        v-model:value="selectedValue"
        :options="iconOptions"
        icons="selected"
      />
    </section>

    <section class="tabs-demo__section">
      <p class="tabs-demo__title">
        加载状态（loading 函数）
      </p>
      <Tabs
        v-model:value="loadingValue"
        :options="loadingOptions"
      />
    </section>

    <section class="tabs-demo__section">
      <p class="tabs-demo__title">
        自定义主题
      </p>
      <Tabs
        v-model:value="customValue"
        :options="customOptions"
        :theme="customTheme"
      />
    </section>

    <section class="tabs-demo__section">
      <p class="tabs-demo__title">
        横向滚动（超出宽度时出现左右按钮）
      </p>
      <div class="tabs-demo__scroll">
        <Tabs
          v-model:value="manyValue"
          :options="manyOptions"
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
.tabs-demo {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.tabs-demo__section {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.tabs-demo__title {
  margin: 0;
  font-size: 13px;
  opacity: 0.7;
}

.tabs-demo__hint {
  margin: 0;
  font-size: 12px;
  opacity: 0.6;
}

.tabs-demo__scroll {
  width: 100%;
  max-width: 360px;
}

.tabs-demo__buttons {
  display: flex;
  gap: 8px;
}

.tabs-demo__buttons button {
  padding: 4px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-size: 12px;
  cursor: pointer;
}

.tabs-demo__buttons button.active {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}
</style>
