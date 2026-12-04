<script setup lang="ts">
import type { AgentLike, CharacterSize, CharacterState, StatusTone } from '@oiij/aora-bot'
import {
  Badge,
  Character,
  CHARACTER_SIZES,
  CharacterGroup,
} from '@oiij/aora-bot'
import { ref } from 'vue'

const sizes: CharacterSize[] = ['xs', 'sm', 'md', 'lg', 'xl']
const sizeOptions = sizes.map(size => ({ size, px: CHARACTER_SIZES[size] }))

const ada: AgentLike = { id: 'ada', name: 'Ada', preset: 'mochi' }
const lin: AgentLike = { id: 'lin', name: 'Lin', preset: 'pip' }
const kai: AgentLike = { id: 'kai', name: 'Kai', preset: 'dot' }
const mira: AgentLike = { id: 'mira', name: 'Mira', preset: 'byte' }
const noah: AgentLike = { id: 'noah', name: 'Noah' }

const members: AgentLike[] = [ada, lin, kai, mira, noah]

const group: AgentLike = {
  id: 'product-team',
  name: '产品组',
  members,
}

const states: CharacterState[] = ['idle', 'happy', 'thinking', 'surprised', 'celebrate']
const state = ref<CharacterState>('happy')

const tones: StatusTone[] = ['online', 'busy', 'away', 'offline', 'working', 'attention', 'error', 'info']

const count = ref(12)
const counts = [0, 5, 42, 120]

const pictureAgent: AgentLike = {
  id: 'picture',
  name: '图片角色',
  pictureUrl: `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#7cc4a4"/><circle cx="40" cy="31" r="14" fill="#fff"/><path d="M14 74c5-20 47-20 52 0" fill="#fff"/></svg>',
  )}`,
}
</script>

<template>
  <div class="demo">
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
    </div>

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
          :agent="kai"
          :size-px="64"
          :fill-px="48"
        />
        <span class="demo__label">fillPx 48</span>
      </div>
    </div>

    <div class="demo__row">
      <div class="demo__item">
        <Character
          :agent="group"
          :size-px="56"
          :badge="{ value: 3 }"
        />
        <span class="demo__label">Character · group + badge</span>
      </div>
      <div class="demo__item">
        <CharacterGroup
          :members="members"
          :size-px="40"
          :badge="{ value: 5 }"
        />
        <span class="demo__label">CharacterGroup + badge</span>
      </div>
    </div>

    <div class="demo__row">
      <div
        v-for="tone in tones"
        :key="tone"
        class="demo__item"
      >
        <Character
          :agent="ada"
          size="lg"
          :badge="{ tone }"
        />
        <span class="demo__label">{{ tone }}</span>
      </div>
    </div>

    <div class="demo__row">
      <div class="demo__item">
        <Character
          :agent="lin"
          size="lg"
          :badge="{ value: count }"
        />
        <span class="demo__label">badge.value {{ count }}</span>
      </div>
      <div class="demo__item">
        <Badge
          tone="working"
          processing
        />
        <span class="demo__label">独立 Badge</span>
      </div>
      <div class="demo__item">
        <Badge dot />
        <span class="demo__label">dot</span>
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
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  gap: 24px;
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
  font-size: 13px;
  opacity: 0.7;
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
