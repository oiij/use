<script setup lang="ts">
import { GlassPopup, GlassPopupText } from '@oiij/liquid-glass'
import { ref } from 'vue'

type Action = { icon: string, label: string }

const actions: Action[] = [
  { icon: '◎', label: '重命名' },
  { icon: '⌘', label: '添加到收藏' },
  { icon: '↗', label: '分享链接' },
  { icon: '⌫', label: '删除' },
]

const stretchOpen = ref(false)
const morphOpen = ref(false)
const growOpen = ref(false)
const picked = ref('还没有选择')

function pick(action: Action, close: () => void) {
  picked.value = action.label
  close()
}
</script>

<template>
  <div class="gp-demo">
    <div class="gp-demo__blobs" aria-hidden="true">
      <span class="gp-demo__blob gp-demo__blob--sky" />
      <span class="gp-demo__blob gp-demo__blob--rose" />
      <span class="gp-demo__blob gp-demo__blob--amber" />
    </div>

    <div class="gp-demo__stage">
      <p class="gp-demo__picked">
        已选择：<strong>{{ picked }}</strong>
      </p>

      <div class="gp-demo__row">
        <GlassPopup v-model:open="stretchOpen" :side-offset="12">
          <template #trigger="{ attrs }">
            <button v-bind="attrs" class="lg-popup__trigger">
              拉伸出场
            </button>
          </template>
          <template #content="{ close }">
            <div data-glass-list class="gp-demo__list">
              <button
                v-for="(action, index) in actions"
                :key="action.label"
                role="menuitem"
                class="lg-popup__item"
                :style="{ '--glass-i': index }"
                @click="pick(action, close)"
              >
                <span class="gp-demo__icon" aria-hidden="true">{{ action.icon }}</span>
                {{ action.label }}
              </button>
            </div>
          </template>
        </GlassPopup>

        <GlassPopup v-model:open="morphOpen" opening="morph" over="center">
          <template #trigger="{ attrs }">
            <button v-bind="attrs" class="lg-popup__trigger">
              <GlassPopupText text="变形出场" />
            </button>
          </template>
          <template #content="{ close }">
            <div data-glass-list class="gp-demo__list gp-demo__list--wide">
              <p class="gp-demo__title">
                提醒我
              </p>
              <button class="lg-popup__item" role="menuitem" :style="{ '--glass-i': 0 }" @click="pick({ icon: '◷', label: '一小时后' }, close)">
                一小时后
              </button>
              <button class="lg-popup__item" role="menuitem" :style="{ '--glass-i': 1 }" @click="pick({ icon: '☀', label: '明早' }, close)">
                明早
              </button>
            </div>
          </template>
        </GlassPopup>

        <GlassPopup v-model:open="growOpen" opening="grow" align="start">
          <template #trigger="{ attrs }">
            <button v-bind="attrs" class="lg-popup__trigger">
              生长出场
            </button>
          </template>
          <template #content="{ close }">
            <div data-glass-list class="gp-demo__list">
              <button
                v-for="(action, index) in actions.slice(0, 3)"
                :key="action.label"
                role="menuitem"
                class="lg-popup__item"
                :style="{ '--glass-i': index }"
                @click="pick(action, close)"
              >
                <span class="gp-demo__icon" aria-hidden="true">{{ action.icon }}</span>
                {{ action.label }}
              </button>
            </div>
          </template>
        </GlassPopup>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gp-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 340px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gp-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gp-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gp-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gp-demo__blob--sky {
  width: 190px;
  height: 190px;
  top: -56px;
  left: 6%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gp-demo__blob--rose {
  width: 160px;
  height: 160px;
  right: 7%;
  bottom: -42px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gp-demo__blob--amber {
  width: 110px;
  height: 110px;
  right: 36%;
  top: 18%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gp-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.gp-demo__picked {
  margin: 0;
  font-size: 13px;
  color: #52525b;
}

.dark .gp-demo__picked {
  color: #a1a1aa;
}

.gp-demo__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.gp-demo__list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 208px;
  padding: 6px;
}

.gp-demo__list--wide {
  width: 264px;
  gap: 4px;
}

.gp-demo__title {
  margin: 0;
  padding: 8px 14px 4px;
  font-size: 15px;
  font-weight: 600;
}

.gp-demo__icon {
  display: inline-flex;
  width: 18px;
  justify-content: center;
  opacity: 0.7;
}
</style>
