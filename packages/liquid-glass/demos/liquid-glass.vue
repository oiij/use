<script setup lang="ts">
import { GlassButton, GlassCard } from '@oiij/liquid-glass'
import { ref } from 'vue'

const saved = ref(false)
const light = ref(true)

const surfaces = [
  { name: 'liquid', title: 'liquid（默认）', said: '清透、折射背后的页面，一圈边光。' },
  { name: 'frosted', title: 'frosted', said: '磨砂、提亮，需要读字的浮层用它。' },
  { name: 'hybrid', title: 'hybrid', said: '磨砂，边光跟着指针走。' },
] as const

function toggleTheme() {
  light.value = !light.value
}
</script>

<template>
  <div class="lg-demo" :class="{ 'lg-demo--dark': !light, 'dark': !light, 'light': light }">
    <div class="lg-demo__blobs" aria-hidden="true">
      <span class="lg-demo__blob lg-demo__blob--sky" />
      <span class="lg-demo__blob lg-demo__blob--rose" />
      <span class="lg-demo__blob lg-demo__blob--amber" />
      <span class="lg-demo__blob lg-demo__blob--violet" />
    </div>

    <div class="lg-demo__toolbar">
      <GlassButton size="sm" @click="toggleTheme">
        {{ light ? '切换暗色背景' : '切换亮色背景' }}
      </GlassButton>
    </div>

    <div class="lg-demo__stage">
      <GlassCard :key="`a-${light}`" class="lg-demo__card w-80 p-6">
        <p class="mb-1 mt-0 text-xs tracking-[0.22em] uppercase opacity-60">
          Liquid Glass · Vue
        </p>
        <h3 class="mb-1 mt-0 text-2xl font-semibold">
          玻璃卡片
        </h3>
        <p class="mb-5 mt-0 text-sm leading-6 opacity-70">
          卡片背后的彩色背景会被边缘弯曲，文字始终清晰可读。
        </p>

        <div class="flex flex-wrap items-center gap-3">
          <GlassButton @click="saved = !saved">
            {{ saved ? '已保存' : '保存' }}
          </GlassButton>
          <GlassButton material="tinted" class="bg-sky-500 text-white">
            着色玻璃
          </GlassButton>
        </div>

        <div class="mt-3 flex flex-wrap items-center gap-3">
          <GlassButton size="sm" tag="a" href="#liquid-glass">
            小号链接
          </GlassButton>
          <GlassButton size="lg">
            大号按钮
          </GlassButton>
        </div>

        <div class="mt-3 flex flex-wrap items-center gap-3">
          <GlassButton size="md">
            <template #icon>
              <span aria-hidden="true">★</span>
            </template>
            带图标
          </GlassButton>
          <GlassButton size="md" icon-position="start">
            <template #icon>
              <span aria-hidden="true">→</span>
            </template>
            前置图标
          </GlassButton>
        </div>
      </GlassCard>

      <GlassCard :key="`b-${light}`" class="lg-demo__card w-64 p-5" :tint="0.35" :blur="0">
        <p class="mb-2 mt-0 text-sm font-semibold">
          更清的玻璃
        </p>
        <p class="m-0 text-xs leading-5 opacity-70">
          <code>tint=0.35</code>、<code>blur=0</code>，弯曲背景但几乎不磨砂。
        </p>
      </GlassCard>
    </div>

    <div class="lg-demo__stage lg-demo__stage--surfaces">
      <GlassCard
        v-for="surface in surfaces"
        :key="`${surface.name}-${light}`"
        class="lg-demo__surface w-56 p-4"
        :surface="surface.name"
      >
        <p class="mb-1 mt-0 text-sm font-semibold">
          {{ surface.title }}
        </p>
        <p class="m-0 text-xs leading-5 opacity-70">
          {{ surface.said }}
        </p>
      </GlassCard>
    </div>
  </div>
</template>

<style scoped>
.lg-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 460px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.lg-demo--dark {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.lg-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.lg-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
  filter: blur(2px);
}

.lg-demo__blob--sky {
  width: 220px;
  height: 220px;
  top: -40px;
  left: 8%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.lg-demo__blob--rose {
  width: 180px;
  height: 180px;
  right: 6%;
  top: 18%;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.lg-demo__blob--amber {
  width: 240px;
  height: 240px;
  bottom: -70px;
  left: 26%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.lg-demo__blob--violet {
  width: 150px;
  height: 150px;
  right: 24%;
  bottom: 4%;
  background: radial-gradient(circle at 30% 30%, #a78bfa, #7c3aed);
}

.lg-demo__toolbar {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: flex-end;
  padding: 16px 20px 0;
}

.lg-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: center;
  gap: 24px;
  padding: 28px 24px 40px;
}

.lg-demo__card {
  color: #171717;
}

.lg-demo--dark .lg-demo__card {
  color: #fff;
}

.lg-demo__stage--surfaces {
  padding-top: 0;
}

.lg-demo__surface {
  color: #171717;
}

.lg-demo--dark .lg-demo__surface {
  color: #fff;
}
</style>
