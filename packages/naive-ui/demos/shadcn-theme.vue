<script setup lang='ts'>
import type { DataTableColumns, GlobalThemeOverrides } from 'naive-ui'
import { shadcnPreset, useNaiveTheme } from '@oiij/naive-ui'
import { NAlert, NButton, NCard, NCheckbox, NConfigProvider, NDataTable, NDivider, NFlex, NForm, NFormItem, NInput, NRadio, NRadioGroup, NSelect, NSwitch, NTabPane, NTabs, NTag } from 'naive-ui'
import { computed, h, ref } from 'vue'

const { darkMode, theme, themeOverrides } = useNaiveTheme({ preset: shadcnPreset })

// 在 preset 之上再叠一层自定义覆写，演示 preset 与 globalThemeOverrides 的分层
const extraOverrides: GlobalThemeOverrides = {
  common: { borderRadius: '6px' },
}
const mergedOverrides = computed<GlobalThemeOverrides>(() => ({
  ...themeOverrides.value,
  common: { ...themeOverrides.value.common, ...extraOverrides.common },
}))

const form = ref({
  name: '',
  framework: null as null | string,
  email: true,
  notifications: true,
  plan: 'monthly',
})

const frameworkOptions = [
  { label: 'Vue', value: 'vue' },
  { label: 'React', value: 'react' },
  { label: 'Svelte', value: 'svelte' },
]

type Row = { name: string, status: string, amount: string }

const columns: DataTableColumns<Row> = [
  { title: '项目', key: 'name' },
  {
    title: '状态',
    key: 'status',
    render: row => h(NTag, { size: 'small' }, { default: () => row.status }),
  },
  { title: '金额', key: 'amount', align: 'right' },
]

const data: Row[] = [
  { name: 'Design system', status: '进行中', amount: '¥12,000' },
  { name: 'Marketing site', status: '已完成', amount: '¥8,500' },
  { name: 'Mobile app', status: '待开始', amount: '¥24,000' },
]
</script>

<template>
  <NConfigProvider :theme="theme" :theme-overrides="mergedOverrides">
    <NFlex vertical size="large">
      <NFlex justify="space-between" align="center">
        <div>
          <div class="demo-shadcn-title">
            shadcn theme
          </div>
          <div class="demo-shadcn-subtitle">
            中性色、细边框、小圆角；可在 preset 之上继续叠加 globalThemeOverrides
          </div>
        </div>
        <NSwitch v-model:value="darkMode">
          <template #checked>
            Dark
          </template>
          <template #unchecked>
            Light
          </template>
        </NSwitch>
      </NFlex>

      <NCard title="新建项目">
        <NForm label-placement="top">
          <NFlex :size="16" :wrap="true">
            <NFormItem label="项目名称" class="demo-shadcn-field">
              <NInput v-model:value="form.name" placeholder="例如：Design system" />
            </NFormItem>
            <NFormItem label="技术栈" class="demo-shadcn-field">
              <NSelect v-model:value="form.framework" :options="frameworkOptions" placeholder="选择技术栈" clearable />
            </NFormItem>
          </NFlex>
          <NFlex vertical size="small">
            <NCheckbox v-model:checked="form.email">
              接收邮件通知
            </NCheckbox>
            <NCheckbox v-model:checked="form.notifications">
              接收产品更新
            </NCheckbox>
          </NFlex>
          <NFlex align="center" size="small">
            <span class="demo-shadcn-hint">计费周期</span>
            <NRadioGroup v-model:value="form.plan">
              <NRadio value="monthly">
                月付
              </NRadio>
              <NRadio value="yearly">
                年付
              </NRadio>
            </NRadioGroup>
          </NFlex>
        </NForm>
        <template #footer>
          <NFlex justify="end" size="small">
            <NButton>取消</NButton>
            <NButton type="primary">
              创建
            </NButton>
          </NFlex>
        </template>
      </NCard>

      <NCard>
        <NTabs default-value="overview" type="segment">
          <NTabPane name="overview" tab="概览">
            <NFlex vertical size="medium">
              <NAlert title="提示" type="default">
                这是一条 shadcn 风格的提示信息。
              </NAlert>
              <NFlex size="small">
                <NButton size="small">
                  Default
                </NButton>
                <NButton size="small" type="primary">
                  Primary
                </NButton>
                <NButton size="small" type="error">
                  Destructive
                </NButton>
                <NButton size="small" quaternary>
                  Ghost
                </NButton>
                <NTag>Tag</NTag>
              </NFlex>
              <NDivider />
              <NDataTable :columns="columns" :data="data" :bordered="false" />
            </NFlex>
          </NTabPane>
          <NTabPane name="settings" tab="设置">
            设置面板内容
          </NTabPane>
        </NTabs>
      </NCard>

      <pre class="demo-shadcn-code">{{ JSON.stringify({
        preset: 'shadcnPreset',
        darkMode,
        themeOverrides: mergedOverrides,
      }, null, 2) }}</pre>
    </NFlex>
  </NConfigProvider>
</template>

<style scoped>
.demo-shadcn-title {
  font-size: 20px;
  font-weight: 600;
}

.demo-shadcn-subtitle {
  font-size: 13px;
  opacity: 0.6;
}

.demo-shadcn-field {
  flex: 1;
  min-width: 220px;
}

.demo-shadcn-hint {
  font-size: 13px;
}

.demo-shadcn-code {
  padding: 12px;
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>
