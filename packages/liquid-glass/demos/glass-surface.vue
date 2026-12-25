<script setup lang="ts">
import type { GlassSurface } from '@oiij/liquid-glass'
import { GlassCard } from '@oiij/liquid-glass'
import { ref } from 'vue'

const light = ref(true)
const amount = ref(0.5)
const dyed = ref(false)
const adaptive = ref(false)
const frame = ref(false)
const overText = ref(false)

const faces: { surface: GlassSurface | 'clear', title: string, text: string }[] = [
  { surface: 'liquid', title: 'liquid', text: '这套组件本来的清透玻璃：折射、弯边、边光，没有磨砂。' },
  { surface: 'frosted', title: 'frosted', text: '发白的磨砂：背后糊开、提亮，配深色细线。' },
  { surface: 'hybrid', title: 'hybrid', text: '磨砂 + 随指针走的边光，浮在页面上的控件用它。' },
  { surface: 'clear', title: 'clear', text: '无磨砂无色调，只剩弯边与边光。' },
]

// 面的微调与上游一致：`amount` / `color` / `adaptive` 分别由 tintAmount / tintColor / adaptive 给。
const tintOf = (surface: GlassSurface | 'clear') => (surface === 'liquid' ? undefined : amount.value)
const colorOf = (surface: GlassSurface | 'clear') => (surface === 'liquid' || !dyed.value ? undefined : 'rgb(99 102 241)')
</script>

<template>
  <div class="gs-demo" :class="{ 'gs-demo--dark': !light, 'dark': !light, 'light': light }">
    <div class="gs-demo__blobs" aria-hidden="true">
      <span class="gs-demo__blob gs-demo__blob--sky" />
      <span class="gs-demo__blob gs-demo__blob--rose" />
      <span class="gs-demo__blob gs-demo__blob--amber" />
    </div>

    <div class="gs-demo__toolbar">
      <label class="gs-demo__field">
        <span>磨砂程度 {{ amount.toFixed(2) }}</span>
        <input v-model.number="amount" type="range" min="0" max="1" step="0.05">
      </label>
      <label class="gs-demo__field">
        <input v-model="dyed" type="checkbox">
        <span>染色（look.color）</span>
      </label>
      <label class="gs-demo__field">
        <input v-model="adaptive" type="checkbox">
        <span>跟随背景（look.adaptive）</span>
      </label>
      <label class="gs-demo__field">
        <input v-model="frame" type="checkbox">
        <span>勾边（optics.frame）</span>
      </label>
      <label class="gs-demo__field">
        <input v-model="overText" type="checkbox">
        <span>压字加实（optics.overText）</span>
      </label>
      <button class="gs-demo__toggle" type="button" @click="light = !light">
        {{ light ? '切换暗色背景' : '切换亮色背景' }}
      </button>
    </div>

    <div class="gs-demo__stage">
      <GlassCard
        v-for="face in faces"
        :key="`${face.surface}-${light}-${dyed}`"
        class="gs-demo__card w-64 p-5" :class="[{ 'gs-demo__card--dyed': dyed && face.surface !== 'liquid' }]"
        :surface="face.surface"
        :tint-amount="tintOf(face.surface)"
        :tint-color="colorOf(face.surface)"
        :adaptive="face.surface !== 'liquid' && adaptive"
        :optics="{ frame }"
        :tint="0.28"
        :blur="0"
      >
        <p class="mb-1 mt-0 text-xs tracking-[0.22em] uppercase opacity-60">
          surface
        </p>
        <h3 class="mb-2 mt-0 text-xl font-semibold">
          {{ face.title }}
        </h3>
        <p class="m-0 text-sm leading-6 opacity-70">
          {{ face.text }}
        </p>
      </GlassCard>
    </div>

    <div class="gs-demo__prose">
      <p>
        这段话被上面那块玻璃压住了一部分。它一直在那儿——玻璃变实、字变糊，
        就说明 <code>optics.overText</code> 读到了背后的文字；关掉它，字会重新清楚起来。
        读数最多每 500ms 采一次，所以玻璃的反应会比翻页慢半拍，这是故意的。
      </p>
      <GlassCard class="gs-demo__cover" surface="liquid" :optics="{ overText }" :tint="0.16" :blur="0">
        <span class="text-sm font-medium">浮在正文上</span>
      </GlassCard>
    </div>

    <p class="gs-demo__note">
      <code>look.amount</code> 只对 <code>frosted</code> 与 <code>clear</code> 生效；<code>darkSurface</code> 与 <code>floating</code> 直接用 <code>GlassLayer</code> 试。
    </p>
  </div>
</template>

<style scoped>
.gs-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 340px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.gs-demo--dark {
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
  width: 220px;
  height: 220px;
  top: -50px;
  left: 5%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
  animation: gs-float 7s ease-in-out infinite;
}

.gs-demo__blob--rose {
  width: 180px;
  height: 180px;
  right: 6%;
  top: 14%;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gs-demo__blob--amber {
  width: 200px;
  height: 200px;
  bottom: -110px;
  left: -60px;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
  animation: gs-float 9s ease-in-out infinite reverse;
}

@keyframes gs-float {
  0%,
  100% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(36px, -24px, 0);
  }
}

.gs-demo__toolbar {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  padding: 14px 18px 0;
  font-size: 12px;
  color: #171717;
}

.gs-demo--dark .gs-demo__toolbar {
  color: #fff;
}

.gs-demo__field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.gs-demo__toggle {
  cursor: pointer;
  border: 1px solid rgb(0 0 0 / 0.12);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.7);
  padding: 6px 14px;
  font-size: 12px;
  color: #171717;
}

.gs-demo--dark .gs-demo__toggle {
  border-color: rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.12);
  color: #fff;
}

.gs-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: center;
  gap: 20px;
  padding: 24px 20px 12px;
}

.gs-demo__card {
  color: #171717;
}

/* 染成深色玻璃时，字跟着换浅色 */
.gs-demo__card--dyed {
  color: #f8fafc;
}

.gs-demo--dark .gs-demo__card {
  color: #fff;
}

.gs-demo__note {
  position: relative;
  z-index: 1;
  margin: 0;
  padding: 0 20px 24px;
  font-size: 12px;
  text-align: center;
  color: #171717;
  opacity: 0.7;
}
.gs-demo--dark .gs-demo__note {
  color: #fff;
}

/* 浮在正文上的玻璃：正文只露出一部分，好看出 overText 有没有读到它 */
.gs-demo__prose {
  position: relative;
  z-index: 1;
  margin: 4px 20px 8px;
  border: 1px solid rgb(0 0 0 / 0.08);
  border-radius: 16px;
  padding: 18px;
  font-size: 13px;
  line-height: 1.85;
  color: #171717;
  background: rgb(255 255 255 / 0.35);
}

.gs-demo--dark .gs-demo__prose {
  border-color: rgb(255 255 255 / 0.14);
  color: #f8fafc;
  background: rgb(255 255 255 / 0.06);
}

.gs-demo__cover {
  position: absolute;
  top: 50%;
  left: 50%;
  translate: -50% -50%;
  padding: 14px 22px;
  color: #171717;
}

.gs-demo--dark .gs-demo__cover {
  color: #fff;
}
</style>
