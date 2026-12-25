<script setup lang="ts">
// Character / CharacterGroup / Badge 的完整示例：覆盖三个组件全部公开 props，
// 按「尺寸 → 形态 → 脸型 → 画风 → 状态 → 群组 → 角标 → 可访问性」排布。
// 需要看动画的分组保持动图，纯对照的分组用 still 走静态图，避免一页几十个逐帧实例。

import type {
  AgentLike,
  CharacterSize,
  CharacterState,
  EmotionId,
  FaceStyle,
  NoseId,
  StatusTone,
} from '@oiij/aora-bot'
import {
  AoraBotAppearanceProvider,
  Badge,
  Character,
  CHARACTER_SIZES,
  CharacterGroup,
} from '@oiij/aora-bot'
import { ref } from 'vue'

// ── 尺寸 ────────────────────────────────────────────────────────────────
const sizes: CharacterSize[] = ['xs', 'sm', 'md', 'lg', 'xl']
const sizeOptions = sizes.map(size => ({ size, px: CHARACTER_SIZES[size] }))

// ── 角色 ────────────────────────────────────────────────────────────────
const ada: AgentLike = { id: 'ada', name: 'Ada', preset: 'mochi' }
const lin: AgentLike = { id: 'lin', name: 'Lin', preset: 'pip' }
const kai: AgentLike = { id: 'kai', name: 'Kai', preset: 'dot' }
const mira: AgentLike = { id: 'mira', name: 'Mira', preset: 'byte' }
const noah: AgentLike = { id: 'noah', name: 'Noah' }
const members: AgentLike[] = [ada, lin, kai, mira, noah]

const group: AgentLike = { id: 'product-team', name: '产品组', members }

// 非圆形形状：猫耳与星角都落在内切圆之外，用来确认常态下不会被圆形裁掉。
const shapeAgents: AgentLike[] = [
  { id: 'shape-cat', name: 'Cat', shape: 'cat', color: 'butter' },
  { id: 'shape-ghost', name: 'Ghost', shape: 'ghost', color: 'lilac' },
  { id: 'shape-star', name: 'Star', shape: 'star', color: 'sky' },
  { id: 'shape-heart', name: 'Heart', shape: 'heart', color: 'meadow' },
]

const pictureAgent: AgentLike = {
  id: 'picture',
  name: '图片角色',
  pictureUrl: `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#7cc4a4"/><circle cx="40" cy="31" r="14" fill="#fff"/><path d="M14 74c5-20 47-20 52 0" fill="#fff"/></svg>',
  )}`,
}

// ── 脸型 / 鼻子 / 线宽 ──────────────────────────────────────────────────
const faces: FaceStyle[] = ['cute', 'line', 'eyes', 'glossy', 'sparkle', 'shades', 'bigmouth', 'specs']
const noses: NoseId[] = ['slant', 'hook', 'bow']

// ── 状态 / 情绪 ─────────────────────────────────────────────────────────
const states: CharacterState[] = ['idle', 'happy', 'thinking', 'surprised', 'celebrate']
const state = ref<CharacterState>('happy')
const emotions: EmotionId[] = ['05', '12', '30']

// ── 角标 ────────────────────────────────────────────────────────────────
const tones: StatusTone[] = ['online', 'busy', 'away', 'offline', 'working', 'attention', 'error', 'info']
const count = ref(12)
const counts = [0, 5, 42, 120]
</script>

<template>
  <div class="demo">
    <section class="demo__section">
      <p class="demo__title">
        尺寸档位
      </p>
      <p class="demo__caption">
        <code>size</code> 取 <code>CHARACTER_SIZES</code> 的档位；40 与 80 之间没有档位，这个区间用 <code>sizePx</code> 直接给像素。
      </p>
      <div class="demo__row">
        <div
          v-for="item in sizeOptions"
          :key="item.size"
          class="demo__item"
        >
          <Character
            :agent="ada"
            :size="item.size"
          />
          <span class="demo__label">{{ item.size }} · {{ item.px }}px</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="ada"
            :size-px="56"
          />
          <span class="demo__label">sizePx 56</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        表现形态
      </p>
      <p class="demo__caption">
        按 <code>pictureUrl</code>、<code>members</code>、单角色的顺序选择；<code>still</code> 出静态图，<code>halo</code> 加色晕，<code>fillPx</code> 控制角色在圆内的占比。只有 <code>fillPx</code> 超出容器时才按圆形裁切，猫耳、星角这类轮廓在常态下保持完整。
      </p>
      <div class="demo__row">
        <div class="demo__item">
          <Character
            :agent="ada"
            size="xl"
            halo
          />
          <span class="demo__label">halo</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="lin"
            size="xl"
            still
          />
          <span class="demo__label">still</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="pictureAgent"
            size="xl"
          />
          <span class="demo__label">pictureUrl</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="group"
            :size-px="56"
          />
          <span class="demo__label">agent.members</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="kai"
            :size-px="64"
            :fill-px="48"
          />
          <span class="demo__label">fillPx 48</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="kai"
            :size-px="64"
            :fill-px="160"
          />
          <span class="demo__label">fillPx 160（裁切）</span>
        </div>
      </div>
      <div class="demo__row">
        <div
          v-for="item in shapeAgents"
          :key="item.id"
          class="demo__item"
        >
          <Character
            :agent="item"
            size="xl"
          />
          <span class="demo__label">{{ item.shape }}</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        脸型、鼻子与线宽
      </p>
      <p class="demo__caption">
        <code>face</code> 覆盖角色身份解析出的脸型；鼻子只在线稿脸绘制，<code>nose: null</code> 表示明确不画；<code>lineWeight</code> 是线条权重倍数。
      </p>
      <div class="demo__row">
        <div
          v-for="face in faces"
          :key="face"
          class="demo__item"
        >
          <Character
            :agent="lin"
            size="xl"
            :face="face"
            still
          />
          <span class="demo__label">{{ face }}</span>
        </div>
      </div>
      <div class="demo__row">
        <div
          v-for="nose in noses"
          :key="nose"
          class="demo__item"
        >
          <Character
            :agent="lin"
            size="xl"
            face="line"
            :nose="nose"
            still
          />
          <span class="demo__label">nose · {{ nose }}</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="lin"
            size="xl"
            face="line"
            :nose="null"
            still
          />
          <span class="demo__label">nose · null</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="lin"
            size="xl"
            face="line"
            :line-weight="0.8"
            still
          />
          <span class="demo__label">lineWeight 0.8（下限）</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="lin"
            size="xl"
            face="line"
            :line-weight="1.25"
            still
          />
          <span class="demo__label">lineWeight 1.25（上限）</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        画风
      </p>
      <p class="demo__caption">
        <code>AoraBotAppearanceProvider</code> 把画风、变体与线条权重送给子树里所有角色；静态图也会读到同一套设置。
      </p>
      <AoraBotAppearanceProvider
        style-id="pixel"
        :line-weight="1.1"
      >
        <div class="demo__row">
          <div class="demo__item">
            <Character
              :agent="lin"
              size="xl"
            />
            <span class="demo__label">pixel · 动图</span>
          </div>
          <div class="demo__item">
            <Character
              :agent="lin"
              size="xl"
              still
            />
            <span class="demo__label">pixel · still</span>
          </div>
          <div class="demo__item">
            <Character
              :agent="group"
              :size-px="56"
            />
            <span class="demo__label">pixel · 群组</span>
          </div>
        </div>
      </AoraBotAppearanceProvider>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        状态与情绪
      </p>
      <p class="demo__caption">
        <code>state</code> 直接指定动画状态；<code>emotionId</code> 走情绪协议，只在其生效的画风里换帧，且存在 <code>state</code> 时被忽略。
      </p>
      <div class="demo__row">
        <Character
          :agent="{ id: 'demo', name: 'Demo', preset: 'mochi' }"
          :state="state"
          :size-px="96"
          halo
          :badge="{ tone: 'working', processing: true }"
        />
        <div class="demo__panel">
          <p class="demo__title">
            state: {{ state }}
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
        </div>
      </div>
      <div class="demo__row">
        <div
          v-for="emotion in emotions"
          :key="emotion"
          class="demo__item"
        >
          <Character
            :agent="ada"
            size="xl"
            :emotion-id="emotion"
          />
          <span class="demo__label">emotionId {{ emotion }}</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        群组
      </p>
      <p class="demo__caption">
        <code>sizePx</code> 定单张圆盘直径，<code>overlap</code> / <code>maxVisible</code> 缺省时按最近尺寸档位取值；<code>showOverflow: false</code> 直接丢掉多余成员，不画 <code>+N</code>。
      </p>
      <div class="demo__row">
        <div
          v-for="item in sizeOptions"
          :key="item.size"
          class="demo__item"
        >
          <CharacterGroup
            :members="members"
            :size-px="item.px"
          />
          <span class="demo__label">group {{ item.size }} · {{ item.px }}px</span>
        </div>
      </div>
      <div class="demo__row">
        <div class="demo__item">
          <CharacterGroup
            :members="members"
            :size-px="40"
            :overlap="0.6"
          />
          <span class="demo__label">overlap 0.6</span>
        </div>
        <div class="demo__item">
          <CharacterGroup
            :members="members"
            :size-px="40"
            :overlap="0.1"
          />
          <span class="demo__label">overlap 0.1</span>
        </div>
        <div class="demo__item">
          <CharacterGroup
            :members="members"
            :size-px="40"
            :max-visible="2"
          />
          <span class="demo__label">maxVisible 2</span>
        </div>
        <div class="demo__item">
          <CharacterGroup
            :members="members"
            :size-px="40"
            :show-overflow="false"
          />
          <span class="demo__label">showOverflow false</span>
        </div>
        <div class="demo__item">
          <CharacterGroup
            :members="members"
            :size-px="40"
            face="line"
            :line-weight="1.2"
          />
          <span class="demo__label">face line</span>
        </div>
        <div class="demo__item">
          <CharacterGroup
            :members="members"
            :size-px="40"
            label="产品组，五个成员"
          />
          <span class="demo__label">label 覆盖</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        角标
      </p>
      <p class="demo__caption">
        传入 <code>badge</code> 后组件自己定位，不需要再包一层；<code>tone</code> 决定颜色，<code>value</code> 走计数模式，<code>dot</code> 与 <code>ring</code> 只画圆点。
      </p>
      <div class="demo__row">
        <div class="demo__item">
          <Character
            :agent="ada"
            size="lg"
            :badge="{ value: count }"
          />
          <span class="demo__label">Character + value</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="group"
            :size-px="56"
            :badge="{ value: 3 }"
          />
          <span class="demo__label">群组 + value</span>
        </div>
        <div class="demo__panel">
          <p class="demo__title">
            badge.value
          </p>
          <div class="demo__buttons">
            <button
              v-for="item in counts"
              :key="item"
              :class="{ active: item === count }"
              @click="count = item"
            >
              {{ item }}
            </button>
          </div>
        </div>
      </div>
      <div class="demo__row">
        <div
          v-for="tone in tones"
          :key="tone"
          class="demo__item"
        >
          <Badge
            :tone="tone"
            processing
          />
          <span class="demo__label">{{ tone }}</span>
        </div>
      </div>
      <div class="demo__row">
        <div class="demo__item">
          <Badge dot />
          <span class="demo__label">dot</span>
        </div>
        <div class="demo__item">
          <Badge
            dot
            tone="working"
          />
          <span class="demo__label">dot + tone</span>
        </div>
        <div class="demo__item">
          <Badge
            dot
            tone="attention"
            ring
          />
          <span class="demo__label">ring</span>
        </div>
        <div class="demo__item">
          <Badge
            dot
            tone="online"
            color="#22c55e"
          />
          <span class="demo__label">color</span>
        </div>
        <div class="demo__item">
          <Badge
            :value="120"
            :max="9"
          />
          <span class="demo__label">max 9</span>
        </div>
        <div class="demo__item">
          <Badge
            :value="7"
            :offset="[-8, 8]"
          />
          <span class="demo__label">offset [-8, 8]</span>
        </div>
        <div class="demo__item">
          <Badge
            :value="4"
            label="收件箱，4 条未读"
          />
          <span class="demo__label">label 覆盖</span>
        </div>
      </div>
    </section>

    <section class="demo__section">
      <p class="demo__title">
        可访问性
      </p>
      <p class="demo__caption">
        角色只输出一句说明：有 <code>name</code> 就用自己的名字，群组拼成「N 位成员」，什么都没有时按装饰隐藏。下面三个看起来一样，读屏结果不同。
      </p>
      <div class="demo__row">
        <div class="demo__item">
          <Character
            :agent="noah"
            size="lg"
          />
          <span class="demo__label">有名称 · 读「Noah」</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="{ id: 'deco-only' }"
            size="lg"
          />
          <span class="demo__label">无名称 · 装饰隐藏</span>
        </div>
        <div class="demo__item">
          <Character
            :agent="{ id: 'deco-only-2' }"
            size="lg"
            label="后台助理"
          />
          <span class="demo__label">label 补名称</span>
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
  align-items: flex-start;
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
