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

// 第二个例子的开关：禁用触发器 / 点外面不关 / Esc 不关
const disabled = ref(false)
const keepOnOutside = ref(false)
const keepOnEscape = ref(false)
// 第三个例子：受控展开
const pinned = ref(false)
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

      <!-- over="edge"：面板贴着触发器内侧边缘长出，placement 决定往哪一侧展开。
           边模式下不再用 sideOffset（面板本来就压着锚点），align 也不参与。 -->
      <GlassPopover
        title="更多设置"
        description="edge 模式：面板左边缘贴住触发器，向右展开。"
        over="edge"
        placement="right"
        tempo="quick"
        content-class="pop-demo__sheet"
        :disabled="disabled"
        :close-on-outside-press="!keepOnOutside"
        :close-on-escape="!keepOnEscape"
      >
        <template #trigger="{ attrs }">
          <button v-bind="attrs" type="button" class="lg-popup__trigger">
            <span aria-hidden="true">⚙</span>
            更多设置
          </button>
        </template>
        <template #default="{ close }">
          <label class="pop-demo__check">
            <input v-model="keepOnOutside" type="checkbox">
            点外面不关
          </label>
          <button type="button" class="lg-popover__action" @click="close()">
            好了
          </button>
        </template>
      </GlassPopover>

      <!-- 受控展开：open 由外面说了算，组件只发 update:open。 -->
      <GlassPopover v-model:open="pinned" title="固定展开" description="这一张的展开状态由外面的按钮控制。">
        <template #trigger="{ attrs }">
          <button v-bind="attrs" type="button" class="lg-popup__trigger">
            受控：{{ pinned ? '已展开' : '已收起' }}
          </button>
        </template>
        <template #default="{ close }">
          <button type="button" class="lg-popover__action" @click="pinned = false; close()">
            收起
          </button>
        </template>
      </GlassPopover>

      <div class="pop-demo__controls">
        <label class="pop-demo__check">
          <input v-model="disabled" type="checkbox">
          禁用第二个触发器
        </label>
        <label class="pop-demo__check">
          <input v-model="keepOnEscape" type="checkbox">
          Esc 不关
        </label>
      </div>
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

.pop-demo__controls {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  justify-content: center;
}

.pop-demo__check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #52525b;
  cursor: pointer;
}

.dark .pop-demo__check {
  color: #a1a1aa;
}

.pop-demo__sheet {
  min-width: 180px;
}
</style>
