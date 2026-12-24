<script setup lang='ts'>
import type { DynamicTagsOption } from 'naive-ui'
import { NPresetField } from '@oiij/naive-ui/components'
import { NButton, NDivider, NFlex, NTag } from 'naive-ui'
import { ref } from 'vue'

const values = ref({
  input: '' as string | null,
  chained: 'hello' as string | null,
  autoComplete: '' as string | null,
  mention: '' as string | null,
  search: '' as string | null,
  color: '#18a058' as string | null,
  date: null as number | [number, number] | null,
  dateRange: null as number | [number, number] | null,
  time: null as number | null,
  tags: ['Vue'] as Array<string | DynamicTagsOption>,
  number: 1 as number | null,
  checkbox: ['a'] as Array<string | number> | null,
  radio: 'a' as string | number | boolean | null,
  select: 'a' as string | number | Array<string | number> | null,
  slider: 30 as number | number[],
  rate: 3 as number,
  switcher: true as boolean,
})

const fruitOptions = [
  { label: '苹果', value: 'a' },
  { label: '香蕉', value: 'b' },
  { label: '橘子', value: 'c' },
]
const autoCompleteOptions = [
  { label: 'Vue', value: 'Vue' },
  { label: 'Vite', value: 'Vite' },
  { label: 'Vitest', value: 'Vitest' },
]
const mentionOptions = [
  { label: '张三', value: 'zhangsan' },
  { label: '李四', value: 'lisi' },
]
</script>

<template>
  <NFlex vertical size="medium">
    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">input（prefix / suffix 插槽）</span>
      <NPresetField
        type="input"
        :value="values.input"
        :options="{
          props: { placeholder: '请输入', clearable: true },
          slots: { prefix: () => '🔍', suffix: () => '↵' },
        }"
        style="width: 260px"
        @update:value="(v?: string | null) => (values.input = v ?? null)"
      />
      <code>{{ values.input }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">props['onUpdate:value'] 链式改值（转大写）</span>
      <NPresetField
        type="input"
        :value="values.chained"
        :options="{ props: { 'onUpdate:value': (v: string | null) => v?.toUpperCase() } }"
        style="width: 260px"
        @update:value="(v?: string | null) => (values.chained = v ?? null)"
      />
      <code>{{ values.chained }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">auto-complete</span>
      <NPresetField
        type="auto-complete"
        :value="values.autoComplete"
        :options="{ props: { options: autoCompleteOptions, placeholder: '输入 V' } }"
        style="width: 260px"
        @update:value="(v?: string | null) => (values.autoComplete = v ?? null)"
      />
      <code>{{ values.autoComplete }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">mention</span>
      <NPresetField
        type="mention"
        :value="values.mention"
        :options="{ props: { options: mentionOptions, prefix: '@', placeholder: '@提及成员' } }"
        style="width: 260px"
        @update:value="(v?: string | null) => (values.mention = v ?? null)"
      />
      <code>{{ values.mention }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">search（autoTrigger=false）</span>
      <NPresetField
        type="search"
        :value="values.search"
        :options="{ props: { searchButton: true, autoTrigger: false, placeholder: '回车搜索' } }"
        style="width: 320px"
        @update:value="(v?: string | null) => (values.search = v ?? null)"
      />
      <code>{{ values.search }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">input-number</span>
      <NPresetField
        type="input-number"
        :value="values.number"
        :options="{ props: { min: 0, max: 10, step: 1 } }"
        style="width: 160px"
        @update:value="(v?: number | null) => (values.number = v ?? null)"
      />
      <code>{{ values.number }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">color-picker</span>
      <NPresetField
        type="color-picker"
        :value="values.color"
        :options="{ props: { modes: ['hex'], showAlpha: true } }"
        @update:value="(v?: string | null) => (values.color = v ?? null)"
      />
      <code>{{ values.color }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">date-picker</span>
      <NPresetField
        type="date-picker"
        :value="values.date"
        :options="{ props: { style: 'width: 200px' } }"
        @update:value="(v?: number | [number, number] | null) => (values.date = v ?? null)"
      />
      <code>{{ values.date }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">date-picker（daterange）</span>
      <NPresetField
        type="date-picker"
        :value="values.dateRange"
        :options="{ props: { type: 'daterange', style: 'width: 320px' } }"
        @update:value="(v?: number | [number, number] | null) => (values.dateRange = v ?? null)"
      />
      <code>{{ values.dateRange }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">time-picker</span>
      <NPresetField
        type="time-picker"
        :value="values.time"
        :options="{ props: { format: 'HH:mm', style: 'width: 160px' } }"
        @update:value="(v?: number | null) => (values.time = v ?? null)"
      />
      <code>{{ values.time }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">dynamic-tags</span>
      <NPresetField
        type="dynamic-tags"
        :value="values.tags"
        :options="{ props: { max: 5, style: 'width: 320px' } }"
        @update:value="(v?: Array<string | DynamicTagsOption>) => (values.tags = v ?? [])"
      />
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">checkbox</span>
      <NPresetField
        type="checkbox"
        :value="values.checkbox"
        :options="{ props: { options: fruitOptions } }"
        @update:value="(v?: Array<string | number> | null) => (values.checkbox = v ?? [])"
      />
      <code>{{ values.checkbox }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">radio</span>
      <NPresetField
        type="radio"
        :value="values.radio"
        :options="{ props: { options: fruitOptions, name: 'preset-field-radio' } }"
        @update:value="(v?: string | number | boolean | null) => (values.radio = v ?? null)"
      />
      <code>{{ values.radio }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">select（multiple）</span>
      <NPresetField
        type="select"
        :value="values.select"
        :options="{ props: { options: fruitOptions, multiple: true, style: 'width: 260px' } }"
        @update:value="(v?: string | number | Array<string | number> | null) => (values.select = v ?? null)"
      />
      <code>{{ values.select }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">slider</span>
      <NPresetField
        type="slider"
        :value="values.slider"
        :options="{ props: { min: 0, max: 100, step: 5, style: 'width: 240px' } }"
        @update:value="(v?: number | number[]) => (values.slider = v ?? 0)"
      />
      <code>{{ values.slider }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">rate</span>
      <NPresetField
        type="rate"
        :value="values.rate"
        :options="{ props: { count: 5, allowHalf: false } }"
        @update:value="(v?: number) => (values.rate = v ?? 0)"
      />
      <code>{{ values.rate }}</code>
    </div>

    <div class="demo-preset-field-row">
      <span class="demo-preset-field-label">switch（checked / unchecked 插槽）</span>
      <NPresetField
        type="switch"
        :value="values.switcher"
        :options="{ slots: { checked: () => '开', unchecked: () => '关' } }"
        @update:value="(v?: boolean) => (values.switcher = !!v)"
      />
      <code>{{ values.switcher }}</code>
    </div>

    <NDivider style="margin: 4px 0">
      无值的展示类字段
    </NDivider>

    <NFlex align="center" size="small">
      <NPresetField
        type="button"
        :options="{ props: { type: 'primary', content: '按钮字段' } }"
      />
      <NPresetField
        type="button"
        :options="{
          props: { tertiary: true },
          slots: { icon: () => '★', default: () => '带图标' },
        }"
      />
      <NPresetField
        type="label"
        :options="{ props: { content: '文字标签' } }"
      />
      <NPresetField
        type="divider"
        :options="{ props: { content: '分割线字段' } }"
      />
      <NTag size="small" :bordered="false">
        button / label / divider 的 value 类型为 never
      </NTag>
    </NFlex>

    <NButton
      size="small" @click="values = {
        input: null,
        chained: '',
        autoComplete: null,
        mention: null,
        search: null,
        color: null,
        date: null,
        dateRange: null,
        time: null,
        tags: [],
        number: null,
        checkbox: [],
        radio: null,
        select: null,
        slider: 0,
        rate: 0,
        switcher: false,
      }"
    >
      重置全部值
    </NButton>

    <pre class="demo-preset-field-values">{{ JSON.stringify(values, null, 2) }}</pre>
  </NFlex>
</template>

<style scoped>
.demo-preset-field-row {
  display: flex;
  gap: 12px;
  align-items: center;
  min-height: 34px;
}

.demo-preset-field-label {
  width: 300px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-preset-field-values {
  padding: 12px;
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>
