<script setup lang="ts">
import { GlassTabBar } from '@oiij/liquid-glass'
import { ref } from 'vue'

const tab = ref('home')
const clearTab = ref('day')
const iconTab = ref('inbox')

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
</script>

<template>
  <div class="relative flex flex-col items-center gap-10 overflow-hidden rounded-3xl bg-neutral-50/60 p-10">
    <div class="pointer-events-none absolute top-4 size-56 rounded-full bg-sky-400/70 blur-2xl -left-10" />
    <div class="pointer-events-none absolute top-16 size-52 rounded-full bg-rose-400/60 blur-2xl -right-8" />
    <div class="pointer-events-none absolute bottom-0 left-1/3 size-48 rounded-full bg-amber-300/60 blur-2xl" />

    <div class="relative w-full flex flex-col items-center gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">默认（着色条 + 乳白透镜）：按下并拖动</span>
      <GlassTabBar v-model="tab" label="主导航" :items="items">
        <template #panel-home>
          <p class="text-sm text-neutral-600">
            首页面板。按住任意一项左右拖动，选中会跟着走；拖到两端外，整条会跟过去再弹回。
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
  </div>
</template>
