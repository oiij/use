<script setup lang="ts">
import type { SweepFrom } from '@oiij/liquid-glass'
import { GlassActionButton } from '@oiij/liquid-glass'
import { ref } from 'vue'

const runKey = ref(0)
const message = ref('')

const turn = ref(0)
const direction = ref<SweepFrom>('center')

const TURNS: { value: SweepFrom, label: string }[] = [
  { value: 'top', label: '上' },
  { value: 'bottom', label: '下' },
  { value: 'left', label: '左' },
  { value: 'right', label: '右' },
  { value: 'center', label: '中心' },
]

function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function deploy() {
  await wait(1600)
}

async function submit() {
  await wait(1200)
  throw new Error('网络中断')
}

/** 假装是一次导航：只换页面编号，新内容在同一个 tick 里就位。 */
async function publish() {
  await wait(900)
}

function turnPage() {
  turn.value += 1
}

function onError(error: unknown) {
  message.value = error instanceof Error ? error.message : String(error)
}
</script>

<template>
  <div class="gab-demo">
    <div class="gab-demo__blobs" aria-hidden="true">
      <span class="gab-demo__blob gab-demo__blob--sky" />
      <span class="gab-demo__blob gab-demo__blob--rose" />
      <span class="gab-demo__blob gab-demo__blob--amber" />
    </div>

    <div class="gab-demo__stage">
      <div class="flex flex-wrap items-center gap-3">
        <GlassActionButton :action="deploy" pending-label="部署中" success-label="已部署" @error="onError">
          部署
        </GlassActionButton>
        <GlassActionButton
          :action="deploy"
          pending-label="部署中"
          success-label="已部署"
          :reset-after="1800"
        >
          部署（成功 1.8s 后复位）
        </GlassActionButton>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <GlassActionButton
          :action="submit"
          pending-label="提交中"
          error-label="提交失败，再试一次"
          @error="onError"
        >
          提交
        </GlassActionButton>
        <span class="gab-demo__hint">{{ message || '点击“提交”会失败并显示错误标签' }}</span>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <GlassActionButton
          :action="deploy"
          :reset-key="runKey"
          pending-label="发布中"
          success-label="已发布"
        >
          发布
        </GlassActionButton>
        <button type="button" class="gab-demo__reset" @click="runKey++">
          重新开始
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <GlassActionButton
          size="sm"
          :action="deploy"
          :reset-after="2000"
          pending-label="执行中"
          success-label="完成"
        >
          小号
        </GlassActionButton>
        <GlassActionButton
          size="md"
          :action="deploy"
          :reset-after="2000"
          pending-label="执行中"
          success-label="完成"
        >
          中号
        </GlassActionButton>
        <GlassActionButton
          size="lg"
          :action="deploy"
          :reset-after="2000"
          pending-label="执行中"
          success-label="完成"
        >
          大号
        </GlassActionButton>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <GlassActionButton
          material="tinted"
          class="bg-sky-500/60 text-white"
          :action="deploy"
          :reset-after="2000"
          pending-label="部署中"
          success-label="已部署"
        >
          着色玻璃
        </GlassActionButton>
        <GlassActionButton :action="deploy" :reset-after="2000" pending-label="发送中" success-label="已发送">
          <template #icon>
            <span aria-hidden="true">★</span>
          </template>
          自定义图标
        </GlassActionButton>
        <GlassActionButton :action="deploy" disabled pending-label="部署中">
          禁用
        </GlassActionButton>
      </div>

      <div class="gab-demo__turn">
        <div class="flex flex-wrap items-center gap-3">
          <GlassActionButton
            :action="publish"
            :sweep="{ change: turnPage, from: direction }"
            :reset-after="2400"
            pending-label="发布中"
            success-label="已发布"
          >
            发布并翻页
          </GlassActionButton>
          <span class="gab-demo__hint">现在是第 {{ turn + 1 }} 页，波浪从{{ TURNS.find(item => item.value === direction)?.label }}来</span>
        </div>
        <div class="gab-demo__directions">
          <button
            v-for="item in TURNS"
            :key="item.value"
            type="button"
            class="gab-demo__reset"
            :class="{ 'gab-demo__reset--on': direction === item.value }"
            @click="direction = item.value"
          >
            {{ item.label }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gab-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 320px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gab-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gab-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gab-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gab-demo__blob--sky {
  width: 190px;
  height: 190px;
  top: -50px;
  left: 4%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gab-demo__blob--rose {
  width: 150px;
  height: 150px;
  right: 8%;
  bottom: -40px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gab-demo__blob--amber {
  width: 120px;
  height: 120px;
  right: 30%;
  top: 12%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gab-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
}

.gab-demo__hint {
  font-size: 12px;
  color: #475569;
}

.dark .gab-demo__hint {
  color: #cbd5e1;
}

.gab-demo__reset {
  padding: 6px 12px;
  border: 1px solid rgb(0 0 0 / 0.12);
  border-radius: 999px;
  font-size: 12px;
  background: rgb(255 255 255 / 0.7);
  cursor: pointer;
}

.gab-demo__reset--on {
  border-color: transparent;
  background: #0f172a;
  color: #fff;
}

.gab-demo__turn {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}

.gab-demo__directions {
  display: flex;
  gap: 8px;
}

.dark .gab-demo__reset {
  border-color: rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.1);
  color: #fff;
}
</style>
