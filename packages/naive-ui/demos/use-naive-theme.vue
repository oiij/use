<script setup lang='ts'>
import type { GlobalThemeOverrides } from 'naive-ui'
import { useNaiveTheme } from '@oiij/naive-ui'
import { NButton, NCalendar, NCard, NColorPicker, NConfigProvider, NFlex, NInput, NRadio, NRadioGroup, NSlider, NTag } from 'naive-ui'
import { computed, ref } from 'vue'

const darkMode = ref(false)
const language = ref<'zh-CN' | 'en-US'>('zh-CN')
const radius = ref(3)

const globalThemeOverrides: GlobalThemeOverrides = {
  common: {
    fontSize: '14px',
  },
}

const { theme, themeOverrides, locale, locales, colors, themeColors, setColor } = useNaiveTheme({
  colors: {
    primary: '#ff2d51',
    info: '#2080f0',
    success: '#18a058',
    warning: '#f0a020',
    error: '#d03050',
  },
  // 暗色下统一把主色压暗一点，其余颜色沿用亮色
  darkColors: colors => ({
    primary: colors.primary,
    info: colors.info,
    success: colors.success,
    warning: colors.warning,
    error: colors.error,
  }),
  language,
  darkMode,
  globalThemeOverrides,
})

// 组合函数给出的 themeOverrides 之上再叠加示例自己的圆角，演示分层覆写
const mergedOverrides = computed<GlobalThemeOverrides>(() => ({
  ...themeOverrides.value,
  common: {
    ...themeOverrides.value.common,
    borderRadius: `${radius.value}px`,
  },
}))

const colorKeys = computed(() => Object.keys(colors.value) as Array<keyof typeof colors.value>)
</script>

<template>
  <NConfigProvider
    :theme="theme"
    :theme-overrides="mergedOverrides"
    :locale="locale.locale"
    :date-locale="locale.dateLocale"
  >
    <NCard title="useNaiveTheme">
      <NFlex vertical size="large">
        <NFlex align="center" size="small" wrap>
          <span class="demo-naive-theme-label">darkMode</span>
          <NRadioGroup v-model:value="darkMode" size="small">
            <NRadio :value="false">
              light
            </NRadio>
            <NRadio :value="true">
              dark
            </NRadio>
          </NRadioGroup>
          <span class="demo-naive-theme-label">language</span>
          <NRadioGroup v-model:value="language" size="small">
            <NRadio v-for="[key, item] in Object.entries(locales)" :key="key" :value="key">
              {{ item.name }}
            </NRadio>
          </NRadioGroup>
          <span class="demo-naive-theme-label">borderRadius</span>
          <NSlider v-model:value="radius" :min="0" :max="16" style="width: 140px" />
          <span class="demo-naive-theme-value">{{ radius }}px</span>
        </NFlex>

        <NFlex align="center" size="small" wrap>
          <span class="demo-naive-theme-label">colors</span>
          <NColorPicker
            v-for="key in colorKeys"
            :key="key"
            v-model:value="colors[key]"
            :actions="['clear']"
            size="small"
            style="width: 96px"
          />
          <NButton size="small" @click="setColor({ primary: '#ff2d51', success: '#18a058' })">
            setColor 重置
          </NButton>
        </NFlex>

        <NFlex size="small" wrap>
          <NButton type="default">
            Default
          </NButton>
          <NButton type="primary">
            Primary
          </NButton>
          <NButton type="info">
            Info
          </NButton>
          <NButton type="success">
            Success
          </NButton>
          <NButton type="warning">
            Warning
          </NButton>
          <NButton type="error">
            Error
          </NButton>
        </NFlex>

        <NFlex size="small" wrap>
          <NTag v-for="(value, key) in themeColors" :key="key" :color="{ color: value, textColor: '#fff' }" size="small">
            {{ key }}: {{ value }}
          </NTag>
        </NFlex>

        <NFlex size="small" wrap>
          <NInput placeholder="locale 影响占位符与日期文案" style="width: 280px" />
          <div class="demo-naive-theme-calendar">
            <NCalendar />
          </div>
        </NFlex>

        <pre class="demo-naive-theme-code">{{ JSON.stringify({
          language,
          darkMode,
          colors,
          themeOverrides: mergedOverrides,
        }, null, 2) }}</pre>
      </NFlex>
    </NCard>
  </NConfigProvider>
</template>

<style scoped>
.demo-naive-theme-label {
  min-width: 100px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-naive-theme-value {
  min-width: 48px;
  font-family: monospace;
  font-size: 12px;
  opacity: 0.6;
}

.demo-naive-theme-calendar {
  width: 100%;
}

.demo-naive-theme-code {
  padding: 12px;
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>
