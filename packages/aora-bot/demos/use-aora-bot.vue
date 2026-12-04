<script setup lang="ts">
import type { AoraBotInstance, CastId, CharacterState } from '@oiij/aora-bot'
import { AoraBot, AoraBotAppearanceProvider, useAoraBot } from '@oiij/aora-bot'
import { ref, useTemplateRef } from 'vue'

const states: CharacterState[] = ['idle', 'happy', 'thinking', 'surprised', 'celebrate']
const presets: CastId[] = ['mochi', 'dot', 'pip', 'byte']

const state = ref<CharacterState>('happy')
const preset = ref<CastId>('mochi')
const bot = ref<AoraBotInstance | null>(null)

const gallery = [
  { preset: 'dot', state: 'happy' },
  { preset: 'pip', state: 'thinking' },
  { preset: 'byte', state: 'surprised' },
] satisfies { preset: CastId, state: CharacterState }[]

const host = useTemplateRef<HTMLSpanElement>('host')
const {
  style,
  state: composedState,
  spin,
  bounce,
  burst,
} = useAoraBot(host, {
  preset: 'dot',
  state: 'thinking',
  sizePx: 72,
  followPointer: true,
})
</script>

<template>
  <div class="demo">
    <div class="demo__row">
      <AoraBot
        ref="bot"
        :preset="preset"
        :state="state"
        :size-px="128"
        @settle="(from, to) => console.log(`settle: ${from} -> ${to}`)"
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
            spin
          </button>
          <button @click="bot?.bounce()">
            bounce
          </button>
          <button @click="bot?.burst(24)">
            burst
          </button>
        </div>
      </div>
    </div>

    <div class="demo__row">
      <AoraBot
        v-for="item in gallery"
        :key="item.preset"
        :preset="item.preset"
        :state="item.state"
        :size-px="64"
      />
    </div>

    <div class="demo__row">
      <AoraBotAppearanceProvider style-id="pixel" face="line" :line-weight="1.1">
        <AoraBot preset="mochi" state="happy" :size-px="64" />
        <AoraBot preset="pip" state="thinking" :size-px="64" />
      </AoraBotAppearanceProvider>
    </div>

    <div class="demo__row">
      <span ref="host" :style="style" />
      <div class="demo__panel">
        <p class="demo__title">
          useAoraBot · {{ composedState }} · 跟随指针
        </p>
        <div class="demo__buttons">
          <button @click="spin(1)">
            spin
          </button>
          <button @click="bounce()">
            bounce
          </button>
          <button @click="burst(16)">
            burst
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
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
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
