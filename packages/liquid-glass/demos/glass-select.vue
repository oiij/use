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
