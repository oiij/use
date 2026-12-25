<script setup lang="ts">
// useAoraBot / AoraBot 的完整示例：组件侧覆盖状态、预设、形状、颜色、脸型、鼻子、线宽、
// 画风系列与变体、尺寸、暂停、强调、HUD、墨色与指针跟随；组合式函数侧展示 ref 选项、
// 运行中增量同步与返回值（ready / themesReady / state / element / controller）。
import type {
  AoraBotInstance,
  CastId,
  CharacterState,
  ColorId,
  FaceStyle,
  HudSpec,
  NoseId,
  ShapeId,
  StyleId,
  StyleVariant,
} from '@oiij/aora-bot'
import { AoraBot, AoraBotAppearanceProvider, useAoraBot } from '@oiij/aora-bot'
import { ref, useTemplateRef } from 'vue'

// ── 组件：状态与动作 ────────────────────────────────────────────────────
const states: CharacterState[] = ['idle', 'happy', 'thinking', 'surprised', 'celebrate']
const presets: CastId[] = ['mochi', 'dot', 'pip', 'byte']

const state = ref<CharacterState>('happy')
const preset = ref<CastId>('mochi')
const bot = useTemplateRef<AoraBotInstance>('bot')
const lastSettle = ref('—')

function onSettle(from: CharacterState, to: CharacterState) {
  lastSettle.value = `${from} → ${to}`
}

// ── 组装：形状 / 颜色 / 脸型 / 线宽 ─────────────────────────────────────
const shapeGallery: { shape: ShapeId, color: ColorId }[] = [
  { shape: 'cat', color: 'butter' },
  { shape: 'ghost', color: 'lilac' },
  { shape: 'star', color: 'sky' },
  { shape: 'heart', color: 'meadow' },
]

const faces: FaceStyle[] = ['cute', 'eyes', 'line']
const noses: NoseId[] = ['slant', 'bow']

// ── 画风 ────────────────────────────────────────────────────────────────
const styles: StyleId[] = ['vector', 'pixel', 'kaomoji', 'ascii']
const vectorVariants: StyleVariant[] = ['solid', 'outline', 'sticker', 'neon']

// ── HUD ─────────────────────────────────────────────────────────────────
const huds: { label: string, hud: HudSpec }[] = [
  { label: 'progress 0.72', hud: { kind: 'progress', value: 0.72 } },
  { label: 'context 60/100', hud: { kind: 'context', used: 60, total: 100 } },
  { label: 'voice 0.45', hud: { kind: 'voice', level: 0.45 } },
  { label: 'timer 2.5s/8s', hud: { kind: 'timer', remainingMs: 2500, totalMs: 8000 } },
]

// ── 指针与视线 ──────────────────────────────────────────────────────────
const gaze = ref<{ x: number, y: number } | null>(null)
const gazeButtons: { label: string, value: { x: number, y: number } | null }[] = [
  { label: '复位', value: null },
  { label: '←', value: { x: -1, y: 0 } },
  { label: '→', value: { x: 1, y: 0 } },
  { label: '↑', value: { x: 0, y: -1 } },
  { label: '↓', value: { x: 0, y: 1 } },
]

// ── 组合式函数 ──────────────────────────────────────────────────────────
const host = useTemplateRef<HTMLSpanElement>('host')
const hookState = ref<CharacterState>('thinking')
const hookPreset = ref<CastId>('dot')
const hookSize = ref(72)
const hookFollow = ref(true)

const {
  style,
  state: composedState,
  ready,
  themesReady,
  element,
  controller,
  spin,
  bounce,
  burst,
  pause,
  resume,
} = useAoraBot(host, () => ({
  preset: hookPreset.value,
  state: hookState.value,
  sizePx: hookSize.value,
  followPointer: hookFollow.value,
}))
</script>

<template>
  <div class="demo">
    <section class="demo__section">
      <p class="demo__title">
        组件：状态与动作
      </p>
      <p class="demo__caption">
        <code>state</code> 与 <code>preset</code> 可以运行中切换；<code>spin</code> / <code>bounce</code> / <code>burst</code> 走组件实例，
        <code>pause</code> / <code>resume</code> / <code>settle</code> 控制时间线；有限状态自然结束时会触发 <code>settle</code>。
      </p>
      <div class="demo__row">
        <AoraBot
          ref="bot"
          :preset="preset"
          :state="state"
          :size-px="128"
          @settle="onSettle"
        />
        <div class="demo__panel">
          <p class="demo__caption">
            state: <code>{{ state }}</code> · preset: <code>{{ preset }}</code> · settle: <code>{{ lastSettle }}</code>
          </p>
          <div class="demo__buttons">
            <button
              v-for="item in states"
              :key="item"
              :class="{ active: item === state }"
              @click="state = item"
            >
              {{ item }}
            </button>
          </div>
          <div class="demo__buttons">
            <button
              v-for="item in presets"
              :key="item"
              :class="{ active: item === preset }"
              @click="preset = item"
            >
              {{ item }}
            </button>
          </div>
          <div class="demo__buttons">
            <button @click="bot?.spin(2)">
              spin(2)
            </button>
            <button @click="bot?.bounce(1.4)">
              bounce(1.4)
            </button>
            <button @click="bot?.burst(24)">
              burst(24)
            </button>
            <button @click="bot?.pause()">
              pause
            </button>
            <button @click="bot?.resume()">
              resume
            </button>
            <button @click="bot?.settle()">
              settle
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        形状、颜色与脸型
      </p>
      <p class="demo__caption">
        <code>preset</code> 补齐未显式指定的形状、颜色、脸型与鼻子；<code>shape</code> / <code>color</code> / <code>face</code> / <code>nose</code> / <code>lineWeight</code> 可以逐项覆盖。
      </p>
      <div class="demo__row">
        <div
          v-for="item in shapeGallery"
          :key="item.shape"
          class="demo__item"
        >
          <AoraBot
            :shape="item.shape"
            :color="item.color"
            :size-px="64"
          />
          <span class="demo__label">{{ item.shape }} · {{ item.color }}</span>
        </div>
      </div>
      <div class="demo__row">
        <div
          v-for="face in faces"
          :key="face"
          class="demo__item"
        >
          <AoraBot
            preset="mochi"
            :face="face"
            :size-px="72"
          />
          <span class="demo__label">face · {{ face }}</span>
        </div>
        <div
          v-for="nose in noses"
          :key="nose"
          class="demo__item"
        >
          <AoraBot
            preset="mochi"
            face="line"
            :nose="nose"
            :size-px="72"
          />
          <span class="demo__label">line + nose · {{ nose }}</span>
        </div>
        <div class="demo__item">
          <AoraBot
            preset="mochi"
            face="line"
            :line-weight="1.25"
            eye-color="#e11d48"
            :size-px="72"
          />
          <span class="demo__label">lineWeight 1.25 · eyeColor</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        画风系列与变体
      </p>
      <p class="demo__caption">
        <code>styleId</code> 选系列（<code>vector</code> / <code>pixel</code> / <code>kaomoji</code> / <code>ascii</code>），<code>variant</code> 选系列内的画法；运行中换系列会换渲染器，状态与动作保持。
      </p>
      <div class="demo__row">
        <div
          v-for="item in styles"
          :key="item"
          class="demo__item"
        >
          <AoraBot
            preset="mochi"
            state="happy"
            :style-id="item"
            :size-px="72"
          />
          <span class="demo__label">{{ item }}</span>
        </div>
      </div>
      <div class="demo__row">
        <div
          v-for="variant in vectorVariants"
          :key="variant"
          class="demo__item"
        >
          <AoraBot
            preset="mochi"
            :variant="variant"
            :size-px="72"
          />
          <span class="demo__label">variant · {{ variant }}</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        尺寸、暂停与强调
      </p>
      <p class="demo__caption">
        <code>sizePx</code> 给像素、<code>sizeCss</code> 给任意 CSS 长度且优先级更高；<code>paused</code> 冻结当前帧，<code>emphasis</code> 放大并聚拢眼睛（常用于 hover）。
      </p>
      <div class="demo__row">
        <div class="demo__item">
          <AoraBot
            preset="pip"
            :size-px="48"
          />
          <span class="demo__label">sizePx 48</span>
        </div>
        <div class="demo__item">
          <AoraBot
            preset="pip"
            size-css="5rem"
          />
          <span class="demo__label">sizeCss 5rem</span>
        </div>
        <div class="demo__item">
          <AoraBot
            preset="pip"
            state="thinking"
            paused
            :size-px="72"
          />
          <span class="demo__label">paused</span>
        </div>
        <div class="demo__item">
          <AoraBot
            preset="pip"
            emphasis
            :size-px="72"
          />
          <span class="demo__label">emphasis</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        HUD 表盘
      </p>
      <p class="demo__caption">
        <code>hud</code> 在角色外圈画表盘：进度、上下文占用、音量、倒计时都走同一套规格，尺寸太小时引擎会自动省略文字。
      </p>
      <div class="demo__row">
        <div
          v-for="item in huds"
          :key="item.label"
          class="demo__item"
        >
          <AoraBot
            preset="byte"
            :hud="item.hud"
            :size-px="96"
          />
          <span class="demo__label">{{ item.label }}</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        墨色
      </p>
      <p class="demo__caption">
        <code>ink</code> 覆盖身体墨色：纯色用于“必须和页面某个颜色完全一致”的场合，渐变交给引擎生成 <code>&lt;defs&gt;</code>。
      </p>
      <div class="demo__row">
        <div class="demo__item">
          <AoraBot
            preset="mochi"
            :ink="{ flat: '#0ea5e9' }"
            :size-px="72"
          />
          <span class="demo__label">ink · flat</span>
        </div>
        <div class="demo__item">
          <AoraBot
            preset="mochi"
            :ink="{ from: '#f472b6', to: '#7c3aed', angle: 45 }"
            :size-px="72"
          />
          <span class="demo__label">ink · gradient</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        指针与视线
      </p>
      <p class="demo__caption">
        <code>followPointer</code> 让全页面共享一个 <code>pointermove</code> 监听器，把 viewport 坐标写进引擎的 <code>followTarget</code>；显式给 <code>gazeTarget</code>（分量范围 −1~1）时以它为准。
      </p>
      <div class="demo__row">
        <div class="demo__item">
          <AoraBot
            preset="dot"
            state="happy"
            follow-pointer
            :size-px="96"
          />
          <span class="demo__label">followPointer</span>
        </div>
        <div class="demo__item">
          <AoraBot
            preset="dot"
            state="happy"
            :gaze-target="gaze"
            :size-px="96"
          />
          <span class="demo__label">gazeTarget</span>
        </div>
        <div class="demo__panel">
          <p class="demo__caption">
            gaze: <code>{{ gaze ? `${gaze.x}, ${gaze.y}` : 'null' }}</code>
          </p>
          <div class="demo__buttons">
            <button
              v-for="item in gazeButtons"
              :key="item.label"
              :class="{ active: gaze === item.value }"
              @click="gaze = item.value"
            >
              {{ item.label }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        共享外观默认值
      </p>
      <p class="demo__caption">
        <code>AoraBotAppearanceProvider</code> 给子树提供画风、变体、脸型、鼻子与线宽的默认值；角色自身 props 优先级最高，内层 Provider 未设置的字段继承外层。
      </p>
      <AoraBotAppearanceProvider
        style-id="pixel"
        face="line"
        :line-weight="1.1"
      >
        <div class="demo__row">
          <AoraBot
            preset="mochi"
            state="happy"
            :size-px="64"
          />
          <AoraBot
            preset="pip"
            state="thinking"
            :size-px="64"
          />
          <AoraBot
            preset="dot"
            state="surprised"
            :size-px="64"
          />
        </div>
      </AoraBotAppearanceProvider>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        组合式函数：ref 选项与返回值
      </p>
      <p class="demo__caption">
        <code>useAoraBot(host, options)</code> 的选项可以是普通对象、<code>ref</code>、<code>reactive</code> 或 getter；改字段会按项增量同步到引擎，不重建角色。
        <code>style</code> 已含尺寸与墨色变量，直接绑到宿主元素。
      </p>
      <div class="demo__row">
        <span
          ref="host"
          :style="style"
        />
        <div class="demo__panel">
          <p class="demo__caption">
            state: <code>{{ composedState }}</code> · preset: <code>{{ hookPreset }}</code> · sizePx: <code>{{ hookSize }}</code>
          </p>
          <p class="demo__caption">
            ready: <code>{{ ready }}</code> · themesReady: <code>{{ themesReady }}</code> · element: <code>{{ element ? 'svg' : '—' }}</code> · controller: <code>{{ controller ? 'mounted' : '—' }}</code>
          </p>
          <div class="demo__buttons">
            <button
              v-for="item in states"
              :key="item"
              :class="{ active: item === hookState }"
              @click="hookState = item"
            >
              {{ item }}
            </button>
          </div>
          <div class="demo__buttons">
            <button
              v-for="item in presets"
              :key="item"
              :class="{ active: item === hookPreset }"
              @click="hookPreset = item"
            >
              {{ item }}
            </button>
          </div>
          <div class="demo__buttons">
            <button
              v-for="px in [48, 72, 96]"
              :key="px"
              :class="{ active: px === hookSize }"
              @click="hookSize = px"
            >
              {{ px }}px
            </button>
            <button
              :class="{ active: hookFollow }"
              @click="hookFollow = !hookFollow"
            >
              followPointer · {{ hookFollow }}
            </button>
          </div>
          <div class="demo__buttons">
            <button @click="spin(1)">
              spin(1)
            </button>
            <button @click="bounce()">
              bounce()
            </button>
            <button @click="burst(16)">
              burst(16)
            </button>
            <button @click="pause()">
              pause
            </button>
            <button @click="resume()">
              resume
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.demo__section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.demo__row {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.demo__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.demo__label {
  font-size: 12px;
  opacity: 0.7;
}

.demo__panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.demo__title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.demo__caption {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 13px;
  line-height: 1.6;
}

.demo__caption code {
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--vp-c-default-soft);
  font-size: 12px;
}

.demo__buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.demo__buttons button {
  padding: 4px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-size: 12px;
  cursor: pointer;
}

.demo__buttons button.active {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}
</style>
