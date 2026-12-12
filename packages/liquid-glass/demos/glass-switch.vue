<script setup lang="ts">
import { GlassSwitch } from '@oiij/liquid-glass'
import { ref } from 'vue'

const notifications = ref(true)
const wifi = ref(false)
const small = ref(true)
const medium = ref(false)
const large = ref(true)
const custom = ref(true)
const dark = ref(true)
const disabled = ref(true)
</script>

<template>
  <div class="gs-demo">
    <div class="gs-demo__blobs" aria-hidden="true">
      <span class="gs-demo__blob gs-demo__blob--sky" />
      <span class="gs-demo__blob gs-demo__blob--rose" />
      <span class="gs-demo__blob gs-demo__blob--amber" />
    </div>

    <div class="gs-demo__stage">
      <GlassSwitch
        v-model:value="notifications"
        label="Notifications"
        description="旋钮可拖动，也可以快速甩动"
      />

      <GlassSwitch v-model:value="wifi" label-side="left" label="Wi-Fi" description="标签在左侧" />

      <div class="gs-demo__row">
        <GlassSwitch v-model:value="small" size="sm" label="sm" />
        <GlassSwitch v-model:value="medium" size="md" label="md" />
        <GlassSwitch v-model:value="large" size="lg" label="lg" />
      </div>

      <div class="gs-demo__row">
        <GlassSwitch v-model:value="custom" color="#0f9d58" label="自定义填充色" />
        <GlassSwitch v-model:value="disabled" disabled label="禁用" />
      </div>

      <div class="gs-demo__dark">
        <GlassSwitch v-model:value="dark" theme="dark" label="局部深色" description="theme=&quot;dark&quot;" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.gs-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 360px;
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
  width: 180px;
  height: 180px;
  top: -52px;
  left: 7%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gs-demo__blob--rose {
  width: 150px;
  height: 150px;
  right: 8%;
  bottom: -36px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gs-demo__blob--amber {
  width: 110px;
  height: 110px;
  right: 34%;
  top: 16%;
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

.gs-demo__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px;
}

.gs-demo__dark {
  padding: 12px 16px;
  border-radius: 12px;
  background: #17181c;
}
</style>
