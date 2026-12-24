<script setup lang="ts">
import { GlassIcon, GlassInput } from '@oiij/liquid-glass'
import { ref } from 'vue'

const email = ref('')
const site = ref('example')
const small = ref('')
const medium = ref('hollis@example.com')
const large = ref('')
const disabled = ref('不可编辑')
const code = ref('')
</script>

<template>
  <div class="gi-demo">
    <div class="gi-demo__blobs" aria-hidden="true">
      <span class="gi-demo__blob gi-demo__blob--sky" />
      <span class="gi-demo__blob gi-demo__blob--rose" />
      <span class="gi-demo__blob gi-demo__blob--amber" />
    </div>

    <div class="gi-demo__stage">
      <GlassInput
        v-model:value="email"
        type="email"
        placeholder="Email"
        clear-label="清除邮箱"
        aria-label="Email"
      >
        <template #start>
          <GlassIcon name="search" />
        </template>
      </GlassInput>

      <GlassInput
        v-model:value="site"
        type="text"
        placeholder="域名"
        clear-label="清除域名"
        aria-label="Website"
      >
        <template #start>
          <span>https://</span>
        </template>
        <template #end>
          <span>.com</span>
        </template>
      </GlassInput>

      <div class="gi-demo__sizes">
        <GlassInput v-model:value="small" size="sm" placeholder="sm" aria-label="小尺寸" />
        <GlassInput v-model:value="medium" size="md" aria-label="中尺寸" />
        <GlassInput v-model:value="large" size="lg" placeholder="lg" aria-label="大尺寸" />
      </div>

      <GlassInput
        v-model:value="disabled"
        disabled
        material="tinted"
        class="bg-sky-500/25 text-sky-950"
        aria-label="禁用示例"
      />

      <!-- 校验气泡：`match` 指向原生约束（这里 required 未填 → valueMissing），
           失焦或输入时浮起，2 秒后自己飞走；改对就立刻收回。 -->
      <GlassInput
        v-model:value="code"
        required
        match="valueMissing"
        placeholder="优惠码（必填）"
        aria-label="优惠码"
      >
        <template #error>
          优惠码不能为空
        </template>
      </GlassInput>
    </div>
  </div>
</template>

<style scoped>
.gi-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 320px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gi-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gi-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gi-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gi-demo__blob--sky {
  width: 180px;
  height: 180px;
  top: -50px;
  left: 6%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gi-demo__blob--rose {
  width: 150px;
  height: 150px;
  right: 8%;
  bottom: -34px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gi-demo__blob--amber {
  width: 110px;
  height: 110px;
  right: 34%;
  top: 18%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gi-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
}

.gi-demo__sizes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
</style>
