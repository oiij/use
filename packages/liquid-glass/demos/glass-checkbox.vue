<script setup lang="ts">
import { GlassCheckbox } from '@oiij/liquid-glass'
import { ref } from 'vue'

const remember = ref(true)
const terms = ref(false)
const small = ref(true)
const medium = ref(false)
const large = ref(true)
const custom = ref(true)
const dark = ref(true)
const disabled = ref(true)
</script>

<template>
  <div class="gc-demo">
    <div class="gc-demo__blobs" aria-hidden="true">
      <span class="gc-demo__blob gc-demo__blob--sky" />
      <span class="gc-demo__blob gc-demo__blob--rose" />
      <span class="gc-demo__blob gc-demo__blob--amber" />
    </div>

    <div class="gc-demo__stage">
      <GlassCheckbox
        v-model:value="remember"
        label="Remember this device"
        description="下次打开时保持登录"
      />

      <GlassCheckbox
        v-model:value="terms"
        shape="circle"
        label="同意服务条款"
        description="正圆玻璃盖"
      />

      <div class="gc-demo__row">
        <GlassCheckbox v-model:value="small" size="sm" label="sm" />
        <GlassCheckbox v-model:value="medium" size="md" label="md" />
        <GlassCheckbox v-model:value="large" size="lg" label="lg" />
      </div>

      <div class="gc-demo__row">
        <GlassCheckbox v-model:value="custom" color="#0f9d58" label="自定义填充色" />
        <GlassCheckbox v-model:value="disabled" disabled label="禁用" />
      </div>

      <div class="gc-demo__dark">
        <GlassCheckbox v-model:value="dark" theme="dark" label="局部深色" description="theme=&quot;dark&quot;" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.gc-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 340px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gc-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gc-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gc-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gc-demo__blob--sky {
  width: 170px;
  height: 170px;
  top: -46px;
  left: 8%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gc-demo__blob--rose {
  width: 140px;
  height: 140px;
  right: 10%;
  bottom: -30px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gc-demo__blob--amber {
  width: 100px;
  height: 100px;
  right: 36%;
  top: 16%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gc-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
}

.gc-demo__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px;
}

.gc-demo__dark {
  padding: 12px 16px;
  border-radius: 12px;
  background: #17181c;
}
</style>
