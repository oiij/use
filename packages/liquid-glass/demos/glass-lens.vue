<script setup lang="ts">
import { GlassLens } from '@oiij/liquid-glass'
import { ref } from 'vue'

const view = ref('day')
const density = ref('comfortable')
const frozen = ref('a')

const views = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
]

const densities = [
  { value: 'compact', label: '紧凑' },
  { value: 'comfortable', label: '舒适' },
  { value: 'spacious', label: '宽松' },
]

const frozenItems = [
  { value: 'a', label: 'Apples' },
  { value: 'b', label: 'Pears' },
  { value: 'c', label: 'Plums' },
]
</script>

<template>
  <div class="gl-lens-demo">
    <div class="gl-lens-demo__blobs" aria-hidden="true">
      <span class="gl-lens-demo__blob gl-lens-demo__blob--sky" />
      <span class="gl-lens-demo__blob gl-lens-demo__blob--rose" />
      <span class="gl-lens-demo__blob gl-lens-demo__blob--amber" />
    </div>

    <div class="gl-lens-demo__stage">
      <div class="gl-lens-demo__bar" role="radiogroup" aria-label="视图" data-glass-host>
        <GlassLens :value="view" />
        <button
          v-for="item in views"
          :key="item.value"
          type="button"
          role="radio"
          :aria-checked="view === item.value"
          class="gl-lens-demo__option"
          @click="view = item.value"
        >
          <span v-if="view === item.value" data-glass-highlight class="gl-lens-demo__highlight" />
          <span class="gl-lens-demo__label">{{ item.label }}</span>
        </button>
      </div>

      <div class="gl-lens-demo__column" role="radiogroup" aria-label="间距" aria-orientation="vertical" data-glass-host>
        <GlassLens :value="density" orientation="vertical" />
        <button
          v-for="item in densities"
          :key="item.value"
          type="button"
          role="radio"
          :aria-checked="density === item.value"
          class="gl-lens-demo__option gl-lens-demo__option--full"
          @click="density = item.value"
        >
          <span v-if="density === item.value" data-glass-highlight class="gl-lens-demo__highlight" />
          <span class="gl-lens-demo__label">{{ item.label }}</span>
        </button>
      </div>

      <div class="gl-lens-demo__bar" role="radiogroup" aria-label="禁用示例" data-glass-host>
        <GlassLens :value="frozen" disabled />
        <button
          v-for="item in frozenItems"
          :key="item.value"
          type="button"
          role="radio"
          :aria-checked="frozen === item.value"
          class="gl-lens-demo__option"
          @click="frozen = item.value"
        >
          <span v-if="frozen === item.value" data-glass-highlight class="gl-lens-demo__highlight" />
          <span class="gl-lens-demo__label">{{ item.label }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gl-lens-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 380px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gl-lens-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gl-lens-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gl-lens-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gl-lens-demo__blob--sky {
  width: 190px;
  height: 190px;
  top: -56px;
  left: 6%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gl-lens-demo__blob--rose {
  width: 160px;
  height: 160px;
  right: 7%;
  bottom: -42px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gl-lens-demo__blob--amber {
  width: 110px;
  height: 110px;
  right: 38%;
  top: 20%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gl-lens-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 22px;
}

.gl-lens-demo__bar,
.gl-lens-demo__column {
  display: flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid rgb(255 255 255 / 0.6);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.45);
}

.dark .gl-lens-demo__bar,
.dark .gl-lens-demo__column {
  border-color: rgb(255 255 255 / 0.15);
  background: rgb(255 255 255 / 0.1);
}

.gl-lens-demo__column {
  flex-direction: column;
  width: 180px;
  border-radius: 18px;
}

.gl-lens-demo__option {
  position: relative;
  padding: 8px 18px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #3f3f46;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.dark .gl-lens-demo__option {
  color: #a1a1aa;
}

.dark .gl-lens-demo__option[aria-checked='true'] {
  color: #fff;
}

.gl-lens-demo__option--full {
  text-align: left;
}

.gl-lens-demo__highlight {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: #fff;
}

.dark .gl-lens-demo__highlight {
  background: #404040;
}

.gl-lens-demo__label {
  position: relative;
  z-index: 20;
}

/* 镜片在画时隐藏扁平高亮；清透移动期间选中标签按未选中颜色绘制 */
.gl-lens-demo__bar[data-glass-moving] .gl-lens-demo__highlight,
.gl-lens-demo__column[data-glass-moving] .gl-lens-demo__highlight {
  opacity: 0;
}

.gl-lens-demo__bar[data-glass-traveling] .gl-lens-demo__option[aria-checked='true'] .gl-lens-demo__label,
.gl-lens-demo__column[data-glass-traveling] .gl-lens-demo__option[aria-checked='true'] .gl-lens-demo__label {
  color: #3f3f46;
}

.dark .gl-lens-demo__bar[data-glass-traveling] .gl-lens-demo__option[aria-checked='true'] .gl-lens-demo__label,
.dark .gl-lens-demo__column[data-glass-traveling] .gl-lens-demo__option[aria-checked='true'] .gl-lens-demo__label {
  color: #a1a1aa;
}
</style>
