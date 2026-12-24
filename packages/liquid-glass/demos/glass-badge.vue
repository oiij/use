<script setup lang="ts">
import { GlassBadge } from '@oiij/liquid-glass'
</script>

<template>
  <div class="relative min-h-64 flex flex-wrap items-center justify-center gap-8 overflow-hidden rounded-3xl p-10">
    <div class="pointer-events-none absolute top-6 size-52 rounded-full bg-sky-400/70 blur-2xl -left-8" />
    <div class="pointer-events-none absolute bottom-2 size-48 rounded-full bg-rose-400/60 blur-2xl -right-6" />
    <div class="pointer-events-none absolute left-1/3 top-1/2 size-40 rounded-full bg-amber-300/60 blur-2xl" />

    <div class="relative flex flex-col items-start gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">默认</span>
      <GlassBadge>
        New
      </GlassBadge>
    </div>

    <div class="relative flex flex-col items-start gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">自定义分隔点</span>
      <GlassBadge dot-color="#f43f5e">
        12 条新消息
      </GlassBadge>
    </div>

    <div class="relative flex flex-col items-start gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">加宽 + 自定义尺寸</span>
      <GlassBadge class="h-7 w-44 text-[13px]">
        正在同步 · 请稍候
      </GlassBadge>
    </div>

    <div class="relative flex flex-col items-start gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">底色可覆盖</span>
      <GlassBadge class="bg-emerald-500/60" dot-color="#ecfdf5">
        Beta
      </GlassBadge>
    </div>

    <div class="relative flex flex-col items-start gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">滚得更快 + 更实的底</span>
      <GlassBadge :speed="1.1" :tint="0.94">
        VitePress 正在构建 · 2 个页面已更新
      </GlassBadge>
    </div>
  </div>
</template>
