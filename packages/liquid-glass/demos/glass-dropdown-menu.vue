<script setup lang="ts">
import {
  GlassDropdownMenu,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassPopupText,
} from '@oiij/liquid-glass'
import { nextTick, ref } from 'vue'

type Action = { icon: string, label: string }

const actions: Action[] = [
  { icon: '✎', label: '重命名' },
  { icon: '⧉', label: '创建副本' },
  { icon: '↗', label: '分享链接' },
]

const picked = ref('还没有选择')
const disabled = ref(false)
const showDefault = ref(false)

/** 先卸再挂，让 `default-open` 重新读一次初值。 */
async function remountDefault() {
  showDefault.value = false
  await nextTick()
  showDefault.value = true
}

function pick(label: string) {
  picked.value = label
}
</script>

<template>
  <div class="dd-demo">
    <div class="dd-demo__stage">
      <div class="dd-demo__row">
        <GlassDropdownMenu align="start">
          <template #trigger="{ attrs }">
            <button v-bind="attrs" type="button" class="lg-popup__trigger">
              操作
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="dd-demo__chevron"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </template>

          <template #default>
            <GlassDropdownMenuItem
              v-for="(action, index) in actions"
              :key="action.label"
              :index="index"
              @click="pick(action.label)"
            >
              <span aria-hidden="true">{{ action.icon }}</span>
              {{ action.label }}
            </GlassDropdownMenuItem>
            <GlassDropdownMenuSeparator :index="actions.length" />
            <GlassDropdownMenuItem :index="actions.length + 1" destructive @click="pick('删除')">
              <span aria-hidden="true">⌫</span>
              删除
            </GlassDropdownMenuItem>
          </template>
        </GlassDropdownMenu>

        <GlassDropdownMenu over="center">
          <template #trigger="{ attrs }">
            <button v-bind="attrs" type="button" class="lg-popup__trigger">
              <GlassPopupText text="变形出场" />
            </button>
          </template>

          <template #default>
            <GlassDropdownMenuItem
              v-for="(action, index) in actions"
              :key="action.label"
              :index="index"
              @click="pick(action.label)"
            >
              <span aria-hidden="true">{{ action.icon }}</span>
              {{ action.label }}
            </GlassDropdownMenuItem>
          </template>
        </GlassDropdownMenu>
      </div>

      <div class="dd-demo__row">
        <!-- 非受控初值：挂载那一刻就展开一次。默认不在一进页面就开（会抢焦点），
             改成按一下重挂载，看 default-open 的效果。 -->
        <button class="lg-popup__trigger" type="button" @click="remountDefault">
          {{ showDefault ? '再挂载一次' : '挂载并默认展开' }}
        </button>
        <GlassDropdownMenu v-if="showDefault" default-open align="start">
          <template #trigger="{ attrs }">
            <button v-bind="attrs" type="button" class="lg-popup__trigger">
              初始展开
            </button>
          </template>

          <template #default>
            <GlassDropdownMenuItem :index="0" @click="pick('来自初始展开')">
              这条菜单一挂载就是开的
            </GlassDropdownMenuItem>
          </template>
        </GlassDropdownMenu>

        <!-- over="edge"：面板贴着触发器内侧边缘长出，placement="right" 让它往右展开；
             边模式下不用 sideOffset，tempo="quick" 走更快的时长。 -->
        <GlassDropdownMenu
          over="edge"
          placement="right"
          tempo="quick"
          content-class="dd-demo__menu"
          :disabled="disabled"
        >
          <template #trigger="{ attrs }">
            <button v-bind="attrs" type="button" class="lg-popup__trigger">
              贴右侧
            </button>
          </template>

          <template #default>
            <GlassDropdownMenuItem
              v-for="(action, index) in actions"
              :key="action.label"
              :index="index"
              @click="pick(action.label)"
            >
              <span aria-hidden="true">{{ action.icon }}</span>
              {{ action.label }}
            </GlassDropdownMenuItem>
          </template>
        </GlassDropdownMenu>

        <label class="dd-demo__check">
          <input v-model="disabled" type="checkbox">
          禁用「贴右侧」
        </label>
      </div>

      <p class="dd-demo__hint">
        已选择：{{ picked }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.dd-demo {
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

.dark .dd-demo {
  background-color: #0b1020;
  background-image:
    linear-gradient(to right, rgb(255 255 255 / 8%) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(255 255 255 / 8%) 1px, transparent 1px),
    linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.dd-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  min-height: 276px;
  justify-content: center;
}

.dd-demo__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

.dd-demo__chevron {
  width: 16px;
  height: 16px;
  opacity: 0.6;
}

.dd-demo__hint {
  margin: 0;
  font-size: 13px;
  color: #52525b;
}

.dark .dd-demo__hint {
  color: #a1a1aa;
}

.dd-demo__check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #52525b;
  cursor: pointer;
}

.dark .dd-demo__check {
  color: #a1a1aa;
}

.dd-demo__menu {
  min-width: 160px;
}
</style>
