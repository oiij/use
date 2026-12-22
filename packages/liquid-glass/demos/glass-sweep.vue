<script setup lang="ts">
import type { SweepFrom } from '@oiij/liquid-glass'
import { sweepFrom, sweepPage, warmSweep } from '@oiij/liquid-glass'
import { useData } from 'vitepress'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

const { isDark } = useData()

const centerRef = useTemplateRef<HTMLButtonElement>('centerBtn')
const edgeRef = useTemplateRef<HTMLButtonElement>('edgeBtn')

const state = ref<'idle' | 'played' | 'skipped'>('idle')

const statusText = computed(() => {
  if (state.value === 'played')
    return '波浪已播放，可以再次点击'
  if (state.value === 'skipped')
    return '当前环境暂不支持转场，主题已直接切换'
  return '点击按钮开始一次整页转场'
})

/**
 * 播放一次整页转场：波浪横过屏幕后主题已经切换完成。
 * `sweepPage` 返回 false 表示本次没有播放（减弱动效、缺少 View Transitions / WebGL2、
 * 页面隐藏或已有一次正在播放），此时 `change` 不会执行，需要自己完成切换。
 */
async function play(origin: 'center' | 'bottom'): Promise<void> {
  const element = origin === 'center' ? centerRef.value : edgeRef.value
  if (!element)
    return
  const from: SweepFrom = origin === 'center' ? 'center' : 'bottom'
  // 目标主题在点击时定下，无论转场是否播成都只应用一次
  const target = !isDark.value
  let applied = false
  const apply = async (): Promise<void> => {
    if (applied)
      return
    applied = true
    isDark.value = target
    // 等 DOM（`html.dark`）更新完，波背后才是新主题，而不是旧主题
    await nextTick()
  }
  const played = sweepPage({
    ...(origin === 'center'
      ? sweepFrom(element, from)
      : { at: { x: innerWidth / 2, y: innerHeight }, from }),
    // 页面等待的事情；即便立即完成，倾身也会持续 SWEEP.gather
    work: Promise.resolve(),
    // 新主题在波浪背后生效
    change: apply,
  })
  if (!played) {
    await apply()
    state.value = 'skipped'
    return
  }
  state.value = 'played'
}

let stopWarm = () => {}

onMounted(() => {
  // 空闲时预编译着色器与首帧快照，避免首次点击卡顿
  stopWarm = warmSweep(centerRef.value ?? undefined)
})

onBeforeUnmount(() => stopWarm())
</script>

<template>
  <div class="sw-demo">
    <div class="sw-demo__blobs" aria-hidden="true">
      <span class="sw-demo__blob sw-demo__blob--sky" />
      <span class="sw-demo__blob sw-demo__blob--violet" />
      <span class="sw-demo__blob sw-demo__blob--amber" />
    </div>

    <div class="sw-demo__stage">
      <p class="sw-demo__title">
        {{ isDark ? '暗色主题' : '亮色主题' }}
      </p>
      <p class="sw-demo__hint">
        点击按钮：页面先行倾身，一道波浪横过屏幕，翻过之后主题已经切换。
      </p>

      <div class="flex flex-wrap items-center gap-2">
        <button ref="centerBtn" class="sw-demo__control sw-demo__control--primary" type="button" @click="play('center')">
          切换主题（从按钮扩散）
        </button>
        <button ref="edgeBtn" class="sw-demo__control" type="button" @click="play('bottom')">
          从底部起波
        </button>
      </div>

      <p class="sw-demo__status" role="status">
        {{ statusText }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.sw-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 320px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #f5f3ff 100%);
}

.dark .sw-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #1e1b4b 100%);
}

.sw-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.sw-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.sw-demo__blob--sky {
  width: 180px;
  height: 180px;
  top: -50px;
  left: 6%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.sw-demo__blob--violet {
  width: 150px;
  height: 150px;
  right: 8%;
  bottom: -40px;
  background: radial-gradient(circle at 30% 30%, #a78bfa, #7c3aed);
}

.sw-demo__blob--amber {
  width: 112px;
  height: 112px;
  right: 32%;
  top: 10%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.sw-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
}

.sw-demo__title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #171717;
}

.dark .sw-demo__title {
  color: #fff;
}

.sw-demo__hint {
  max-width: 32rem;
  font-size: 0.875rem;
  line-height: 1.6;
  color: rgb(23 23 23 / 0.7);
}

.dark .sw-demo__hint {
  color: rgb(255 255 255 / 0.7);
}

.sw-demo__control {
  cursor: pointer;
  border: 1px solid rgb(0 0 0 / 0.12);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.75);
  padding: 8px 18px;
  font-size: 13px;
  font-weight: 600;
  color: #171717;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.sw-demo__control:hover {
  background: rgb(255 255 255 / 0.95);
}

.sw-demo__control--primary {
  border-color: transparent;
  background: #6d28d9;
  color: #fff;
}

.sw-demo__control--primary:hover {
  background: #7c3aed;
}

.dark .sw-demo__control {
  border-color: rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.12);
  color: #fff;
}

.dark .sw-demo__control--primary {
  border-color: transparent;
  background: #a78bfa;
  color: #1e1b4b;
}

.sw-demo__status {
  font-size: 12px;
  color: rgb(23 23 23 / 0.5);
}

.dark .sw-demo__status {
  color: rgb(255 255 255 / 0.5);
}
</style>
