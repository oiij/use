<script setup lang="ts">
import { GlassTabBar } from '@oiij/liquid-glass'
import { ref } from 'vue'

const tab = ref('home')
const clearTab = ref('day')
const iconTab = ref('inbox')
const gridTab = ref('music')
const frostedTab = ref('home')
const liquidTab = ref('home')

const items = [
  { value: 'home', label: '首页', icon: '🏠' },
  { value: 'search', label: '搜索', icon: '🔍' },
  { value: 'bell', label: '通知', icon: '🔔' },
  { value: 'me', label: '我的', icon: '👤' },
]

const few = [
  { value: 'day', label: '日', icon: '☀️' },
  { value: 'week', label: '周', icon: '📅' },
  { value: 'month', label: '月', icon: '🗓️' },
]

const disabled = [
  { value: 'inbox', label: '收件箱', icon: '📥' },
  { value: 'sent', label: '已发送', icon: '📤' },
  { value: 'draft', label: '草稿', icon: '📝', disabled: true },
]

/** 上游 basic 示例的四项：一块音乐库的四个分区。 */
const sections = [
  { value: 'music', label: '音乐', icon: '🎵' },
  { value: 'library', label: '曲库', icon: '📚' },
  { value: 'saved', label: '收藏', icon: '❤️' },
  { value: 'profile', label: '我的', icon: '👤' },
]

/** 一个透镜的两个条：只有透镜不同。 */
const lensItems = [
  { value: 'home', label: '首页', icon: '🏠' },
  { value: 'search', label: '搜索', icon: '🔍' },
  { value: 'inbox', label: '收信', icon: '✉️' },
  { value: 'profile', label: '我的', icon: '👤' },
]

// 细网格背景（上游 basic 示例）：13 × 7 个 40px 的格子，每格自画上边与左边一条 1px 线，
// 越靠边越淡。纯 DOM，不用 SVG，也不随主题变色。
const COLS = 13
const ROWS = 7
/** 到网格中心为 1，到边缘落到 0。 */
function fade(col: number, row: number) {
  const d = Math.hypot((col - (COLS - 1) / 2) / (COLS / 2), (row - (ROWS - 1) / 2) / (ROWS / 2))
  return Math.min(1, Math.max(0, (1 - d) / 0.45))
}
const cells = Array.from({ length: COLS * ROWS }, (_, i) => ({ col: i % COLS, row: Math.floor(i / COLS) }))
</script>

<template>
  <div class="relative flex flex-col items-center gap-10 overflow-hidden rounded-3xl bg-neutral-50/60 p-10">
    <div class="pointer-events-none absolute top-4 size-56 rounded-full bg-sky-400/70 blur-2xl -left-10" />
    <div class="pointer-events-none absolute top-16 size-52 rounded-full bg-rose-400/60 blur-2xl -right-8" />
    <div class="pointer-events-none absolute bottom-0 left-1/3 size-48 rounded-full bg-amber-300/60 blur-2xl" />

    <div class="relative w-full flex flex-col items-center gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">默认（着色条 + 乳白透镜）：按住即起，拖动跟随</span>
      <GlassTabBar v-model="tab" label="主导航" :items="items">
        <template #panel-home>
          <p class="text-sm text-neutral-600">
            首页面板。按住任意一项，选中就抬进一块透镜；左右拖动，透镜跟着走，甩得快时它会变长变薄。
          </p>
        </template>
        <template #panel-search>
          <p class="text-sm text-neutral-600">
            搜索面板。方向键 ← → 切换，Home / End 到两端。
          </p>
        </template>
        <template #panel-bell>
          <p class="text-sm text-neutral-600">
            通知面板。系统开启「减少动态效果」时透镜直接落位，不做抬起。
          </p>
        </template>
        <template #panel-me>
          <p class="text-sm text-neutral-600">
            「我的」面板。
          </p>
        </template>
      </GlassTabBar>
    </div>

    <div class="relative w-full flex flex-col items-center gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">清透条（clear）+ 清透透镜（liquid）</span>
      <GlassTabBar v-model="clearTab" label="时间范围" material="clear" lens="liquid" :items="few">
        <template #panel-day>
          <p class="text-sm text-neutral-600">
            日视图。清透玻璃会弯折身后的色块。
          </p>
        </template>
        <template #panel-week>
          <p class="text-sm text-neutral-600">
            周视图。
          </p>
        </template>
        <template #panel-month>
          <p class="text-sm text-neutral-600">
            月视图。
          </p>
        </template>
      </GlassTabBar>
    </div>

    <div class="relative w-full flex flex-col items-center gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">含禁用项：方向键会跳过「草稿」</span>
      <GlassTabBar v-model="iconTab" label="邮件" :items="disabled">
        <template #icon="{ item }">
          <span class="text-lg leading-none">{{ item.icon }}</span>
        </template>
        <template #panel-inbox>
          <p class="text-sm text-neutral-600">
            收件箱。
          </p>
        </template>
        <template #panel-sent>
          <p class="text-sm text-neutral-600">
            已发送。
          </p>
        </template>
        <template #panel-draft>
          <p class="text-sm text-neutral-600">
            草稿（禁用，进不来）。
          </p>
        </template>
      </GlassTabBar>
    </div>

    <!-- 上游 basic 示例：条落在一片细网格上，按住拖出两端看它拉伸再弹回。 -->
    <div class="relative isolate h-[22rem] max-w-xl w-full flex flex-col items-center justify-center gap-6 rounded-3xl bg-white">
      <div
        aria-hidden="true"
        class="pointer-events-none absolute left-1/2 top-1/2 grid grid-cols-[repeat(13,40px)] -z-10 -translate-x-1/2 -translate-y-1/2"
      >
        <span
          v-for="(cell, i) in cells"
          :key="i"
          class="relative size-10"
          :style="{ opacity: fade(cell.col, cell.row) }"
        >
          <span class="absolute inset-x-0 top-0 h-px bg-black/15" />
          <span class="absolute inset-y-0 left-0 w-px bg-black/15" />
        </span>
      </div>
      <span class="text-xs text-neutral-500 font-medium tracking-wide">细网格背景（上游 basic 同款）</span>
      <GlassTabBar v-model="gridTab" label="音乐库" :items="sections">
        <template v-for="item in sections" :key="item.value" #[`panel-${item.value}`]>
          <p class="text-sm text-neutral-600">
            {{ item.label }}分区。
          </p>
        </template>
      </GlassTabBar>
    </div>

    <!-- 上游 Two lenses 示例：同一个条，只换透镜。 -->
    <div class="relative w-full flex flex-col items-center gap-10">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">同一个条，两种透镜：乳白（默认）与清透（liquid）</span>
      <div class="w-full flex flex-col items-center gap-8">
        <GlassTabBar v-model="frostedTab" label="乳白透镜" :items="lensItems" />
        <GlassTabBar v-model="liquidTab" label="清透透镜" lens="liquid" :items="lensItems" />
      </div>
    </div>
  </div>
</template>
