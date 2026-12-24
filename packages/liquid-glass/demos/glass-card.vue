<script setup lang="ts">
import { GlassCard } from '@oiij/liquid-glass'
import { ref } from 'vue'

const light = ref(true)
/** 打开后多给一层 optics：饱和与镜像拉高，玻璃更「艳」 */
const rich = ref(false)
</script>

<template>
  <div class="gc-demo" :class="{ 'gc-demo--dark': !light, 'dark': !light, 'light': light }">
    <div class="gc-demo__blobs" aria-hidden="true">
      <span class="gc-demo__blob gc-demo__blob--sky" />
      <span class="gc-demo__blob gc-demo__blob--rose" />
      <span class="gc-demo__blob gc-demo__blob--amber" />
    </div>

    <div class="gc-demo__toolbar">
      <button class="gc-demo__toggle" type="button" @click="rich = !rich">
        {{ rich ? '恢复默认光学' : '加强光学' }}
      </button>
      <button class="gc-demo__toggle" type="button" @click="light = !light">
        {{ light ? '切换暗色背景' : '切换亮色背景' }}
      </button>
    </div>

    <div class="gc-demo__stage">
      <GlassCard :key="`a-${light}`" class="gc-demo__card w-72 p-5">
        <p class="mb-1 mt-0 text-xs tracking-[0.22em] uppercase opacity-60">
          Default
        </p>
        <h3 class="mb-2 mt-0 text-xl font-semibold">
          默认卡片
        </h3>
        <p class="m-0 text-sm leading-6 opacity-70">
          默认 tint 0.85、blur 3px，边缘弯曲背后的彩色背景。
        </p>
      </GlassCard>

      <GlassCard :key="`b-${light}`" class="gc-demo__card w-72 p-5" :tint="0.3" :blur="0">
        <p class="mb-1 mt-0 text-xs tracking-[0.22em] uppercase opacity-60">
          Clear
        </p>
        <h3 class="mb-2 mt-0 text-xl font-semibold">
          更清的玻璃
        </h3>
        <p class="m-0 text-sm leading-6 opacity-70">
          <code>tint=0.3</code>、<code>blur=0</code>，几乎不磨砂，只保留折射。
        </p>
      </GlassCard>

      <GlassCard :key="`c-${light}`" class="gc-demo__card gc-demo__card--live w-72 p-5" live>
        <p class="mb-1 mt-0 text-xs tracking-[0.22em] uppercase opacity-60">
          Live
        </p>
        <h3 class="mb-2 mt-0 text-xl font-semibold">
          动态背景
        </h3>
        <p class="m-0 text-sm leading-6 opacity-70">
          <code>live</code> 开启后，背后有动画时逐帧重绘背景。
        </p>
      </GlassCard>

      <!-- 自适应：玻璃自己读背后画面的亮度/细节，实度与文字色跟着走。
           在亮背景上更透，压到彩块/深色上自动加实度并把字换成浅色。 -->
      <GlassCard
        :key="`d-${light}`"
        class="gc-demo__card w-72 p-5"
        material="clear"
        adaptive
      >
        <p class="mb-1 mt-0 text-xs tracking-[0.22em] uppercase opacity-60">
          Adaptive
        </p>
        <h3 class="mb-2 mt-0 text-xl font-semibold">
          自适应玻璃
        </h3>
        <p class="m-0 text-sm leading-6 opacity-70">
          <code>material="clear" + adaptive</code>，实度与字色按背后画面自动调。
        </p>
      </GlassCard>

      <!-- 三表面：frosted 是柔和发白的磨砂，hybrid 在它之上再加一层随指针走的光。
           look.amount 调磨砂程度，look.color 给玻璃染色（只对 frosted / clear 生效）。 -->
      <GlassCard
        :key="`e-${light}`"
        class="gc-demo__card w-72 p-5"
        surface="frosted"
        :look="{ amount: 0.72 }"
      >
        <p class="mb-1 mt-0 text-xs tracking-[0.22em] uppercase opacity-60">
          Frosted
        </p>
        <h3 class="mb-2 mt-0 text-xl font-semibold">
          磨砂面
        </h3>
        <p class="m-0 text-sm leading-6 opacity-70">
          <code>surface="frosted"</code> + <code>look.amount=0.72</code>，更糊更平，背后朝白偏。
        </p>
      </GlassCard>

      <GlassCard
        :key="`f-${light}-${rich}`"
        class="gc-demo__card w-72 p-5"
        surface="frosted"
        :look="{ amount: 0.2, color: 'rgb(56 189 248 / 0.55)' }"
        :optics="rich ? { saturation: 2.4, mirror: 0.5 } : undefined"
      >
        <p class="mb-1 mt-0 text-xs tracking-[0.22em] uppercase opacity-60">
          Tinted
        </p>
        <h3 class="mb-2 mt-0 text-xl font-semibold">
          染色玻璃
        </h3>
        <p class="m-0 text-sm leading-6 opacity-70">
          <code>look.color</code> 染色、<code>look.amount=0.2</code> 留出清透；<code>optics</code> 可再压一层饱和与镜像。
        </p>
      </GlassCard>
    </div>
  </div>
</template>

<style scoped>
.gc-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 340px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.gc-demo--dark {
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
  width: 220px;
  height: 220px;
  top: -50px;
  left: 5%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
  animation: gc-float 7s ease-in-out infinite;
}

.gc-demo__blob--rose {
  width: 180px;
  height: 180px;
  right: 6%;
  top: 14%;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gc-demo__blob--amber {
  width: 200px;
  height: 200px;
  bottom: -70px;
  left: 30%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
  animation: gc-float 9s ease-in-out infinite reverse;
}

@keyframes gc-float {
  0%,
  100% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(36px, -24px, 0);
  }
}

.gc-demo__toolbar {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: flex-end;
  padding: 14px 18px 0;
}

.gc-demo__toggle {
  cursor: pointer;
  border: 1px solid rgb(0 0 0 / 0.12);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.7);
  padding: 6px 14px;
  font-size: 12px;
  color: #171717;
}

.gc-demo--dark .gc-demo__toggle {
  border-color: rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.12);
  color: #fff;
}

.gc-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: center;
  gap: 20px;
  padding: 24px 20px 36px;
}

.gc-demo__card {
  color: #171717;
}

.gc-demo--dark .gc-demo__card {
  color: #fff;
}
</style>
