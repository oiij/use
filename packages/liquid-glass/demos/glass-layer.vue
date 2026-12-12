<script setup lang="ts">
import { GlassLayer } from '@oiij/liquid-glass'
import { ref } from 'vue'

const disabled = ref(false)
const swell = ref(true)
const pulses = ref(0)
</script>

<template>
  <div class="gl-demo">
    <div class="gl-demo__blobs" aria-hidden="true">
      <span class="gl-demo__blob gl-demo__blob--sky" />
      <span class="gl-demo__blob gl-demo__blob--rose" />
      <span class="gl-demo__blob gl-demo__blob--amber" />
    </div>

    <div class="gl-demo__stage">
      <div
        data-glass-host
        class="relative inline-flex h-12 items-center justify-center rounded-full border border-black/10 bg-white/60 px-6 text-sm font-semibold text-neutral-900 shadow-sm backdrop-blur-md"
      >
        <GlassLayer material="clear" />
        <span class="relative">直接使用 GlassLayer</span>
      </div>

      <div
        data-glass-host
        class="relative inline-flex h-12 items-center justify-center rounded-full border border-black/10 bg-white/60 px-6 text-sm font-semibold text-neutral-900 shadow-sm backdrop-blur-md"
      >
        <GlassLayer material="clear" :disabled="disabled" :swell="swell" />
        <span class="relative">{{ disabled ? 'CSS 回退外观' : '玻璃外观' }}</span>
      </div>

      <div
        data-glass-host
        class="relative inline-flex h-12 items-center justify-center rounded-full border border-black/10 bg-white/60 px-6 text-sm font-semibold text-neutral-900 shadow-sm backdrop-blur-md"
      >
        <GlassLayer material="clear" :pulse="pulses" />
        <span class="relative">脉动 {{ pulses }}</span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button class="gl-demo__control" type="button" @click="disabled = !disabled">
          {{ disabled ? '恢复玻璃' : '关闭玻璃' }}
        </button>
        <button class="gl-demo__control" type="button" @click="swell = !swell">
          {{ swell ? '关闭 hover 膨胀' : '开启 hover 膨胀' }}
        </button>
        <button class="gl-demo__control" type="button" @click="pulses++">
          触发一次脉动
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gl-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 300px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gl-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gl-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gl-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gl-demo__blob--sky {
  width: 180px;
  height: 180px;
  top: -50px;
  left: 6%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gl-demo__blob--rose {
  width: 150px;
  height: 150px;
  right: 8%;
  bottom: -30px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gl-demo__blob--amber {
  width: 120px;
  height: 120px;
  right: 32%;
  top: 10%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gl-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
}

.gl-demo__control {
  cursor: pointer;
  border: 1px solid rgb(0 0 0 / 0.12);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.7);
  padding: 6px 14px;
  font-size: 12px;
  color: #171717;
}

.dark .gl-demo__control {
  border-color: rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.12);
  color: #fff;
}
</style>
