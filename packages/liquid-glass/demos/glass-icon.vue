<script setup lang="ts">
import { GlassIcon, iconNames } from '@oiij/liquid-glass'
</script>

<template>
  <div class="gi-demo">
    <div v-for="name in iconNames" :key="name" class="gi-demo__item">
      <GlassIcon :name="name" :size="22" />
      <span class="gi-demo__name">{{ name }}</span>
    </div>

    <!-- 同一批图标换笔画粗细：strokeWidth 越小越细，越大越实。 -->
    <div class="gi-demo__item">
      <GlassIcon name="check" :size="22" :stroke-width="1" />
      <span class="gi-demo__name">stroke 1</span>
    </div>
    <div class="gi-demo__item">
      <GlassIcon name="check" :size="22" :stroke-width="3" />
      <span class="gi-demo__name">stroke 3</span>
    </div>
  </div>
</template>

<style scoped>
.gi-demo {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 24px;
  border-radius: 20px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gi-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gi-demo__item {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 88px;
  padding: 12px 8px;
  border: 1px solid rgb(0 0 0 / 0.08);
  border-radius: 12px;
  background: rgb(255 255 255 / 0.72);
  color: #171717;
}

.dark .gi-demo__item {
  border-color: rgb(255 255 255 / 0.12);
  background: rgb(255 255 255 / 0.08);
  color: #fff;
}

.gi-demo__name {
  font-size: 11px;
  color: rgb(23 23 23 / 0.6);
}

.dark .gi-demo__name {
  color: rgb(255 255 255 / 0.6);
}
</style>
