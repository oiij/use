<script setup lang="ts">
import { GlassBadge } from '@oiij/liquid-glass'
</script>

<template>
  <div class="relative flex min-h-64 flex-wrap items-center justify-center gap-8 overflow-hidden rounded-3xl p-10">
    <div class="pointer-events-none absolute -left-8 top-6 size-52 rounded-full bg-sky-400/70 blur-2xl" />
    <div class="pointer-events-none absolute -right-6 bottom-2 size-48 rounded-full bg-rose-400/60 blur-2xl" />
    <div class="pointer-events-none absolute left-1/3 top-1/2 size-40 rounded-full bg-amber-300/60 blur-2xl" />

    <div class="relative flex flex-col items-start gap-3">
      <span class="text-xs font-medium tracking-wide text-neutral-500">默认</span>
      <GlassBadge>
        New
      </GlassBadge>
    </div>

    <div class="relative flex flex-col items-start gap-3">
      <span class="text-xs font-medium tracking-wide text-neutral-500">自定义分隔点</span>
      <GlassBadge dot-color="#f43f5e">
        12 条新消息
      </GlassBadge>
    </div>

    <div class="relative flex flex-col items-start gap-3">
      <span class="text-xs font-medium tracking-wide text-neutral-500">加宽 + 自定义尺寸</span>
      <GlassBadge class="h-7 w-44 text-[13px]">
        正在同步 · 请稍候
      </GlassBadge>
    </div>

    <div class="relative flex flex-col items-start gap-3">
      <span class="text-xs font-medium tracking-wide text-neutral-500">底色可覆盖</span>
      <GlassBadge class="bg-emerald-500/60" dot-color="#ecfdf5">
        Beta
      </GlassBadge>
    </div>
  </div>
</template>
