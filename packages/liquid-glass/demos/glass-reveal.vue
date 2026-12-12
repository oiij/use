<script setup lang="ts">
import { GlassIcon, GlassReveal } from '@oiij/liquid-glass'
import { computed, ref } from 'vue'

const hover = ref(false)
const focused = ref(false)
const pinned = ref(false)
const open = computed(() => hover.value || focused.value || pinned.value)

const swapped = ref(false)
</script>

<template>
  <div class="gr-demo">
    <div class="gr-demo__blobs" aria-hidden="true">
      <span class="gr-demo__blob gr-demo__blob--sky" />
      <span class="gr-demo__blob gr-demo__blob--rose" />
      <span class="gr-demo__blob gr-demo__blob--amber" />
    </div>

    <div class="gr-demo__stage">
      <div class="flex flex-wrap items-center gap-3">
        <button
          type="button"
          class="gr-demo__pill"
          @pointerenter="hover = true"
          @pointerleave="hover = false"
          @focus="focused = true"
          @blur="focused = false"
        >
          <GlassReveal :shown="open" keep>
            <GlassIcon name="bell" :size="18" />
            <template #word>
              通知
            </template>
          </GlassReveal>
        </button>

        <button type="button" class="gr-demo__pill" @click="swapped = !swapped">
          <GlassReveal :shown="swapped">
            <GlassIcon name="arrow-right" :size="18" />
            <template #word>
              打开
            </template>
          </GlassReveal>
        </button>
      </div>

      <label class="gr-demo__control">
        <input v-model="pinned" type="checkbox">
        固定展开
      </label>
    </div>
  </div>
</template>

<style scoped>
.gr-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 240px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gr-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gr-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gr-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gr-demo__blob--sky {
  width: 160px;
  height: 160px;
  top: -40px;
  left: 6%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gr-demo__blob--rose {
  width: 130px;
  height: 130px;
  right: 8%;
  bottom: -28px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gr-demo__blob--amber {
  width: 100px;
  height: 100px;
  right: 32%;
  top: 16%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gr-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
}

.gr-demo__pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  padding: 0 14px;
  cursor: pointer;
  border: 1px solid rgb(0 0 0 / 0.1);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.72);
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  color: #171717;
  transition: padding-inline 0.32s cubic-bezier(0.4, 0, 0.6, 1);
}

.dark .gr-demo__pill {
  border-color: rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.12);
  color: #fff;
}

.gr-demo__control {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 12px;
  color: #171717;
}

.dark .gr-demo__control {
  color: #fff;
}
</style>
