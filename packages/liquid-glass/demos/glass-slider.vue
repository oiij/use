<script setup lang="ts">
import { GlassSlider } from '@oiij/liquid-glass'
import { ref } from 'vue'

const volume = ref(64)
const brightness = ref(35)
const stepped = ref(40)
const small = ref(20)
const medium = ref(50)
const large = ref(70)
const extra = ref(85)
const custom = ref(60)
const dark = ref(72)
const disabled = ref(45)
</script>

<template>
  <div class="gl-demo">
    <div class="gl-demo__blobs" aria-hidden="true">
      <span class="gl-demo__blob gl-demo__blob--sky" />
      <span class="gl-demo__blob gl-demo__blob--rose" />
      <span class="gl-demo__blob gl-demo__blob--amber" />
    </div>

    <div class="gl-demo__stage">
      <GlassSlider
        v-model:value="volume"
        label="Volume"
        start-icon="volume"
        end-icon="bell"
      />

      <GlassSlider
        v-model:value="brightness"
        label="Brightness"
        start-icon="sun"
        end-icon="moon"
        :show-value="false"
      />

      <GlassSlider
        v-model:value="stepped"
        label="Step 10"
        :step="10"
      />

      <div class="gl-demo__grid">
        <GlassSlider v-model:value="small" size="sm" label="sm" />
        <GlassSlider v-model:value="medium" size="md" label="md" />
        <GlassSlider v-model:value="large" size="lg" label="lg" />
        <GlassSlider v-model:value="extra" size="xl" label="xl" />
      </div>

      <div class="gl-demo__grid">
        <GlassSlider v-model:value="custom" color="#0f9d58" label="自定义填充色" />
        <GlassSlider v-model:value="disabled" disabled label="禁用" />
      </div>

      <div class="gl-demo__dark">
        <GlassSlider v-model:value="dark" theme="dark" label="局部深色" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.gl-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 420px;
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
  width: 190px;
  height: 190px;
  top: -56px;
  left: 6%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gl-demo__blob--rose {
  width: 160px;
  height: 160px;
  right: 7%;
  bottom: -40px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gl-demo__blob--amber {
  width: 110px;
  height: 110px;
  right: 36%;
  top: 22%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gl-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 22px;
  max-width: 520px;
}

.gl-demo__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.gl-demo__dark {
  padding: 16px;
  border-radius: 12px;
  background: #17181c;
}
</style>
