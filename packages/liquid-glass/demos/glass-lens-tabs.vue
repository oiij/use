<script setup lang="ts">
import { GlassLens } from '@oiij/liquid-glass'
import { computed, ref } from 'vue'

type TabValue = 'overview' | 'activity' | 'settings'

const tabs: { value: TabValue, label: string, hint: string }[] = [
  { value: 'overview', label: '概览', hint: '本周共 12 次调用' },
  { value: 'activity', label: '活动', hint: '最近一次在 3 分钟前' },
  { value: 'settings', label: '设置', hint: '已开启通知与自动同步' },
]

const current = ref<TabValue>('overview')
const glass = ref(true)
const active = computed(() => tabs.find(tab => tab.value === current.value) ?? tabs[0]!)
</script>

<template>
  <div class="glt-demo">
    <div class="glt-demo__blobs" aria-hidden="true">
      <span class="glt-demo__blob glt-demo__blob--sky" />
      <span class="glt-demo__blob glt-demo__blob--rose" />
    </div>

    <div class="glt-demo__stage">
      <div class="glt-demo__switch">
        <span class="glt-demo__switch-label">玻璃指示器</span>
        <button type="button" class="glt-demo__toggle" :aria-pressed="glass" @click="glass = !glass">
          {{ glass ? '开' : '关' }}
        </button>
      </div>

      <!-- 与 @oiij/tabs 相同的结构：tablist 容器 + tab 按钮，选中项内部放一个铺满的高亮元素 -->
      <div
        class="glt-demo__tabs"
        role="tablist"
        aria-label="面板切换"
        data-glass-host
      >
        <GlassLens v-if="glass" :value="current" />
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          role="tab"
          class="glt-demo__tab"
          :aria-selected="current === tab.value"
          :tabindex="current === tab.value ? 0 : -1"
          @click="current = tab.value"
        >
          <span v-if="current === tab.value" data-glass-highlight class="glt-demo__highlight" />
          <span class="glt-demo__label">{{ tab.label }}</span>
        </button>
      </div>

      <div class="glt-demo__panel" role="tabpanel" :aria-label="active.label">
        <div class="glt-demo__panel-title">
          {{ active.label }}
        </div>
        <div class="glt-demo__panel-text">
          {{ active.hint }}
        </div>
        <div class="glt-demo__cards">
          <div class="glt-demo__card">
            <span class="glt-demo__card-key">延迟</span>
            <span class="glt-demo__card-value">128 ms</span>
          </div>
          <div class="glt-demo__card">
            <span class="glt-demo__card-key">成功率</span>
            <span class="glt-demo__card-value">99.2%</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.glt-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 320px;
  padding: 28px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .glt-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.glt-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.glt-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.glt-demo__blob--sky {
  width: 170px;
  height: 170px;
  top: -62px;
  right: 12%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.glt-demo__blob--rose {
  width: 140px;
  height: 140px;
  left: 6%;
  bottom: -48px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.glt-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
}

.glt-demo__switch {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #52525b;
}

.dark .glt-demo__switch {
  color: #a1a1aa;
}

.glt-demo__toggle {
  padding: 2px 10px;
  border: 1px solid rgb(0 0 0 / 0.12);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.7);
  color: inherit;
  font-size: 12px;
  cursor: pointer;
}

.dark .glt-demo__toggle {
  border-color: rgb(255 255 255 / 0.18);
  background: rgb(255 255 255 / 0.08);
}

.glt-demo__tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid rgb(255 255 255 / 0.6);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.45);
}

.dark .glt-demo__tabs {
  border-color: rgb(255 255 255 / 0.15);
  background: rgb(255 255 255 / 0.1);
}

.glt-demo__tab {
  position: relative;
  padding: 8px 20px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #3f3f46;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.dark .glt-demo__tab {
  color: #a1a1aa;
}

.glt-demo__tab[aria-selected='true'] {
  color: #18181b;
}

.dark .glt-demo__tab[aria-selected='true'] {
  color: #fff;
}

/* 高亮的底色就是镜片颜色，圆角就是镜片圆角 */
.glt-demo__highlight {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: #fff;
}

.dark .glt-demo__highlight {
  background: #404040;
}

.glt-demo__label {
  position: relative;
  z-index: 20;
}

.glt-demo__panel {
  width: 100%;
  padding: 16px 18px;
  border: 1px solid rgb(255 255 255 / 0.6);
  border-radius: 16px;
  background: rgb(255 255 255 / 0.5);
}

.dark .glt-demo__panel {
  border-color: rgb(255 255 255 / 0.12);
  background: rgb(255 255 255 / 0.06);
}

.glt-demo__panel-title {
  font-size: 14px;
  font-weight: 600;
  color: #18181b;
}

.dark .glt-demo__panel-title {
  color: #fafafa;
}

.glt-demo__panel-text {
  margin-top: 4px;
  font-size: 12px;
  color: #71717a;
}

.glt-demo__cards {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
}

.glt-demo__card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 14px;
  border-radius: 12px;
  background: rgb(255 255 255 / 0.8);
}

.dark .glt-demo__card {
  background: rgb(255 255 255 / 0.1);
}

.glt-demo__card-key {
  font-size: 11px;
  color: #71717a;
}

.glt-demo__card-value {
  font-size: 13px;
  font-weight: 600;
  color: #18181b;
}

.dark .glt-demo__card-value {
  color: #fafafa;
}

/* 镜片画出第一帧后隐藏扁平高亮；清透移动期间选中标签按未选中的颜色绘制 */
.glt-demo__tabs[data-glass-moving] .glt-demo__highlight {
  opacity: 0;
}

.glt-demo__tabs[data-glass-traveling] .glt-demo__tab[aria-selected='true'] .glt-demo__label {
  color: #3f3f46;
}

.dark .glt-demo__tabs[data-glass-traveling] .glt-demo__tab[aria-selected='true'] .glt-demo__label {
  color: #a1a1aa;
}
</style>
