<script setup lang="ts">
import { GlassButton, GlassSwap } from '@oiij/liquid-glass'
import { computed, ref } from 'vue'

const words = ['保存', '已保存', '保存中…']
const index = ref(0)
const text = computed(() => words[index.value % words.length])

const icons = ['★', '→', '✓']
const iconIndex = ref(0)
const icon = computed(() => icons[iconIndex.value % icons.length])
</script>

<template>
  <div class="gs-demo">
    <div class="gs-demo__blobs" aria-hidden="true">
      <span class="gs-demo__blob gs-demo__blob--sky" />
      <span class="gs-demo__blob gs-demo__blob--rose" />
      <span class="gs-demo__blob gs-demo__blob--amber" />
    </div>

    <div class="gs-demo__stage">
      <div class="gs-demo__panel">
        <GlassSwap>{{ text }}</GlassSwap>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <GlassButton @click="index++">
          {{ text }}
        </GlassButton>
        <GlassButton tempo="quick" @click="iconIndex++">
          <template #icon>
            <span aria-hidden="true">{{ icon }}</span>
          </template>
          图标切换
        </GlassButton>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button class="gs-demo__control" type="button" @click="index++">
          切换文字
        </button>
        <button class="gs-demo__control" type="button" @click="iconIndex++">
          切换图标
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gs-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 280px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gs-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gs-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gs-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gs-demo__blob--sky {
  width: 170px;
  height: 170px;
  top: -45px;
  left: 5%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gs-demo__blob--rose {
  width: 140px;
  height: 140px;
  right: 7%;
  bottom: -30px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gs-demo__blob--amber {
  width: 110px;
  height: 110px;
  right: 30%;
  top: 12%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gs-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
}

.gs-demo__panel {
  display: inline-flex;
  height: 3rem;
  align-items: center;
  border: 1px solid rgb(0 0 0 / 0.1);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.7);
  padding: 0 1.5rem;
  font-size: 0.95rem;
  font-weight: 600;
  color: #171717;
}

.dark .gs-demo__panel {
  border-color: rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.12);
  color: #fff;
}

.gs-demo__control {
  cursor: pointer;
  border: 1px solid rgb(0 0 0 / 0.12);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.7);
  padding: 6px 14px;
  font-size: 12px;
  color: #171717;
}

.dark .gs-demo__control {
  border-color: rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.12);
  color: #fff;
}
</style>
