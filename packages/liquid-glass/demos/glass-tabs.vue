<script setup lang="ts">
import type { GlassTabOption } from '@oiij/liquid-glass'
import { GlassTabs } from '@oiij/liquid-glass'
import { ref } from 'vue'

const views: GlassTabOption<'day' | 'week' | 'month'>[] = [
  { value: 'day', label: 'Day', icon: 'sun' },
  { value: 'week', label: 'Week', icon: 'bell' },
  { value: 'month', label: 'Month', icon: 'sparkle' },
]

const densities: GlassTabOption<'compact' | 'comfortable' | 'spacious'>[] = [
  { value: 'compact', label: '紧凑' },
  { value: 'comfortable', label: '舒适' },
  { value: 'spacious', label: '宽松' },
]

const iconsOnly: GlassTabOption<'sun' | 'moon' | 'sparkle'>[] = [
  { value: 'sun', icon: 'sun', ariaLabel: '浅色' },
  { value: 'moon', icon: 'moon', ariaLabel: '深色' },
  { value: 'sparkle', icon: 'sparkle', ariaLabel: '自动' },
]

const view = ref<'day' | 'week' | 'month'>('day')
const small = ref<'compact' | 'comfortable' | 'spacious'>('compact')
const medium = ref<'compact' | 'comfortable' | 'spacious'>('comfortable')
const large = ref<'compact' | 'comfortable' | 'spacious'>('spacious')
const vertical = ref<'compact' | 'comfortable' | 'spacious'>('comfortable')
const theme = ref<'sun' | 'moon' | 'sparkle'>('sun')
const liquid = ref<'compact' | 'comfortable' | 'spacious'>('comfortable')
const frosted = ref<'compact' | 'comfortable' | 'spacious'>('comfortable')
const hybrid = ref<'compact' | 'comfortable' | 'spacious'>('comfortable')
const covered = ref<'compact' | 'comfortable' | 'spacious'>('comfortable')
</script>

<template>
  <div class="gt-demo">
    <div class="gt-demo__blobs" aria-hidden="true">
      <span class="gt-demo__blob gt-demo__blob--sky" />
      <span class="gt-demo__blob gt-demo__blob--rose" />
      <span class="gt-demo__blob gt-demo__blob--amber" />
    </div>

    <div class="gt-demo__stage">
      <GlassTabs v-model:value="view" :options="views" name="view" />

      <div class="gt-demo__row">
        <GlassTabs v-model:value="small" :options="densities" size="sm" />
        <GlassTabs v-model:value="medium" :options="densities" size="md" />
        <GlassTabs v-model:value="large" :options="densities" size="lg" />
      </div>

      <div class="gt-demo__row">
        <GlassTabs v-model:value="theme" :options="iconsOnly" highlight-class="gt-demo__highlight" />
        <GlassTabs v-model:value="vertical" :options="densities" orientation="vertical" class="gt-demo__vertical" />
      </div>

      <div class="gt-demo__row">
        <div class="gt-demo__item">
          <span class="gt-demo__cap">liquid</span>
          <GlassTabs v-model:value="liquid" :options="densities" size="sm" surface="liquid" />
        </div>
        <div class="gt-demo__item">
          <span class="gt-demo__cap">frosted</span>
          <GlassTabs v-model:value="frosted" :options="densities" size="sm" surface="frosted" />
        </div>
        <div class="gt-demo__item">
          <span class="gt-demo__cap">hybrid（默认）</span>
          <GlassTabs v-model:value="hybrid" :options="densities" size="sm" surface="hybrid" />
        </div>
      </div>

      <div class="gt-demo__item gt-demo__item--over">
        <span class="gt-demo__cap">压着正文（data-glass-over-text）</span>
        <p class="gt-demo__prose">
          轨道后面压着这一行字：镜片会量出这条轨道下面有没有字，有就在轨道的宿主上挂
          <code>data-glass-over-text</code>，轨道于是多盖一点、字色退成次要色，免得两层文字打架。
          把指针移到轨道上、或拖动镜片，这条属性会按它实时量到的结果来去。
        </p>
        <GlassTabs v-model:value="covered" :options="densities" size="sm" surface="liquid" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.gt-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 380px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gt-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gt-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gt-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gt-demo__blob--sky {
  width: 190px;
  height: 190px;
  top: -56px;
  left: 6%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gt-demo__blob--rose {
  width: 160px;
  height: 160px;
  right: 7%;
  bottom: -42px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gt-demo__blob--amber {
  width: 110px;
  height: 110px;
  right: 36%;
  top: 20%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gt-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 22px;
}

.gt-demo__row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 22px;
}

.gt-demo__highlight {
  background: #e0f2fe;
}

.gt-demo__item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.gt-demo__cap {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748b;
}

.dark .gt-demo__cap {
  color: #94a3b8;
}

.gt-demo__vertical {
  width: 190px;
}

/* 正文压在轨道后面：轨道要盖住它，才看得出 data-glass-over-text 有没有生效 */
.gt-demo__item--over {
  position: relative;
  max-width: 640px;
}

.gt-demo__prose {
  position: relative;
  z-index: 0;
  margin: 0 0 -26px;
  font-size: 13px;
  line-height: 22px;
  color: #334155;
}

.gt-demo__prose code {
  font-size: 12px;
}

.dark .gt-demo__prose {
  color: #cbd5e1;
}

.gt-demo__item--over :deep(.lg-tabs) {
  position: relative;
  z-index: 1;
}
</style>
