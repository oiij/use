<script setup lang="ts">
import type { GlassSelectOption } from '@oiij/liquid-glass'
import { GlassSelect } from '@oiij/liquid-glass'
import { ref } from 'vue'

const options: GlassSelectOption[] = [
  { value: 'standard', label: '标准配送' },
  { value: 'express', label: '加急配送' },
  { value: 'same-day', label: '当日送达' },
  { value: 'pickup', label: '到店自取（今日休息）', disabled: true },
]

const value = ref<string | null>(null)

// 可搜索的长列表：`search` 给了文字就有搜索框，`empty` 是零命中时的兜底文案。
const cities: GlassSelectOption[] = [
  { value: 'harbin', label: '哈尔滨' },
  { value: 'beijing', label: '北京' },
  { value: 'shanghai', label: '上海' },
  { value: 'guangzhou', label: '广州' },
  { value: 'shenzhen', label: '深圳' },
  { value: 'chengdu', label: '成都' },
  { value: 'hangzhou', label: '杭州' },
  { value: 'nanjing', label: '南京' },
  { value: 'wuhan', label: '武汉' },
  { value: 'xian', label: '西安' },
]

const city = ref<string | null>(null)
</script>

<template>
  <div class="sel-demo">
    <div class="sel-demo__stage">
      <GlassSelect
        v-model:value="value"
        label="配送方式"
        placeholder="选择一种配送方式"
        :options="options"
      />
      <p class="sel-demo__hint">
        已选择：{{ value ?? '还没有' }}
      </p>

      <GlassSelect
        v-model:value="city"
        label="城市"
        placeholder="挑一个城市"
        search="搜索城市"
        empty="没找到这个城市"
        :options="cities"
      />
      <p class="sel-demo__hint">
        已选择：{{ city ?? '还没有' }}（打开后直接打字即可收窄）
      </p>
    </div>
  </div>
</template>

<style scoped>
.sel-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 340px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image:
    linear-gradient(to right, rgb(0 0 0 / 6%) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(0 0 0 / 6%) 1px, transparent 1px),
    linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
  background-size:
    40px 40px,
    40px 40px,
    100% 100%;
}

.dark .sel-demo {
  background-color: #0b1020;
  background-image:
    linear-gradient(to right, rgb(255 255 255 / 8%) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(255 255 255 / 8%) 1px, transparent 1px),
    linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.sel-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  min-height: 276px;
  justify-content: center;
}

.sel-demo__hint {
  margin: 0;
  font-size: 13px;
  color: #52525b;
}

.dark .sel-demo__hint {
  color: #a1a1aa;
}
</style>
