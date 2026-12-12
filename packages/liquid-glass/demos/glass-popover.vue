<script setup lang="ts">
import { GlassPopover, GlassPopupText } from '@oiij/liquid-glass'
import { computed, ref } from 'vue'

type Time = { id: string, icon: string, label: string }

const times: Time[] = [
  { id: 'hour', icon: '◷', label: '一小时后' },
  { id: 'tonight', icon: '☾', label: '今晚八点' },
  { id: 'tomorrow', icon: '☀', label: '明早' },
]

const picked = ref<string | null>(null)
const label = computed(() => times.find(time => time.id === picked.value)?.label ?? '提醒我')
const hint = computed(() => times.find(time => time.id === picked.value)?.label ?? '还没有')
</script>

<template>
  <div class="pop-demo">
    <div class="pop-demo__stage">
      <GlassPopover title="提醒我" description="只会提醒一次，之后不再打扰。">
        <template #trigger="{ attrs }">
          <button v-bind="attrs" type="button" class="lg-popup__trigger">
            <span aria-hidden="true">◷</span>
            <GlassPopupText :text="label" />
          </button>
        </template>

        <template #default="{ close }">
          <button
            v-for="time in times"
            :key="time.id"
            type="button"
            data-glass-pick
            class="lg-popover__action"
            @click="picked = time.id; close()"
          >
            <span aria-hidden="true">{{ time.icon }}</span>
            {{ time.label }}
          </button>
        </template>
      </GlassPopover>

      <p class="pop-demo__hint">
        已选择：{{ hint }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.pop-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 340px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image:
    linear-gradient(to right, rgb(0 0 0 / 6%) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(0 0 0 / 6%) 1px, transparent 1px),
    linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
  background-size:
    40px 40px,
    40px 40px,
    100% 100%;
}

.dark .pop-demo {
  background-color: #0b1020;
  background-image:
    linear-gradient(to right, rgb(255 255 255 / 8%) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(255 255 255 / 8%) 1px, transparent 1px),
    linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.pop-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  min-height: 276px;
  justify-content: center;
}

.pop-demo__hint {
  margin: 0;
  font-size: 13px;
  color: #52525b;
}

.dark .pop-demo__hint {
  color: #a1a1aa;
}
</style>
