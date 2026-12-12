<script setup lang="ts">
import { GlassButton } from '@oiij/liquid-glass'
import { ref } from 'vue'

const saved = ref(false)
const count = ref(0)
</script>

<template>
  <div class="gb-demo">
    <div class="gb-demo__blobs" aria-hidden="true">
      <span class="gb-demo__blob gb-demo__blob--sky" />
      <span class="gb-demo__blob gb-demo__blob--rose" />
      <span class="gb-demo__blob gb-demo__blob--amber" />
    </div>

    <div class="gb-demo__stage">
      <div class="flex flex-wrap items-center gap-3">
        <GlassButton size="sm" @click="count++">
          小号 {{ count }}
        </GlassButton>
        <GlassButton @click="count++">
          中号 {{ count }}
        </GlassButton>
        <GlassButton size="lg" @click="count++">
          大号 {{ count }}
        </GlassButton>
        <GlassButton size="xl" @click="count++">
          超大号 {{ count }}
        </GlassButton>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <GlassButton @click="saved = !saved">
          {{ saved ? '已保存' : '保存' }}
        </GlassButton>
        <GlassButton material="tinted" class="bg-sky-500/60 text-white">
          着色玻璃
        </GlassButton>
        <GlassButton :tint="0.25">
          低底色
        </GlassButton>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <GlassButton size="md">
          <template #icon>
            <span aria-hidden="true">★</span>
          </template>
          图标在后
        </GlassButton>
        <GlassButton size="md" icon-position="start">
          <template #icon>
            <span aria-hidden="true">→</span>
          </template>
          图标在前
        </GlassButton>
        <GlassButton size="md" tag="a" href="#glass-button">
          链接样式
        </GlassButton>
        <GlassButton size="md" :pull="false">
          不跟随拖动
        </GlassButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gb-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 320px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gb-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gb-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gb-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gb-demo__blob--sky {
  width: 190px;
  height: 190px;
  top: -50px;
  left: 4%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gb-demo__blob--rose {
  width: 150px;
  height: 150px;
  right: 8%;
  bottom: -40px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gb-demo__blob--amber {
  width: 120px;
  height: 120px;
  right: 30%;
  top: 12%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gb-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
}
</style>
