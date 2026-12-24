<script setup lang="ts">
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassButtonGroupText,
} from '@oiij/liquid-glass'
</script>

<template>
  <div class="gbg-demo flex flex-col items-center gap-10 overflow-hidden rounded-3xl p-10">
    <!-- 图标项：悬停或键盘聚焦时展开词 -->
    <div class="flex flex-col items-center gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">图标 + 展开词</span>
      <GlassButtonGroup>
        <GlassButtonGroupItem reveal="归档">
          <span aria-hidden="true">📦</span>
        </GlassButtonGroupItem>
        <GlassButtonGroupSeparator />
        <GlassButtonGroupItem reveal="报告">
          <span aria-hidden="true">📊</span>
        </GlassButtonGroupItem>
        <GlassButtonGroupSeparator />
        <GlassButtonGroupItem reveal="更多">
          <span aria-hidden="true">⋯</span>
        </GlassButtonGroupItem>
      </GlassButtonGroup>
    </div>

    <!-- 纯文字项 -->
    <div class="flex flex-col items-center gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">清透外观 + 文字项</span>
      <GlassButtonGroup material="clear">
        <GlassButtonGroupItem>复制</GlassButtonGroupItem>
        <GlassButtonGroupItem>粘贴</GlassButtonGroupItem>
        <GlassButtonGroupSeparator />
        <GlassButtonGroupItem disabled>
          删除
        </GlassButtonGroupItem>
      </GlassButtonGroup>
    </div>

    <!-- 三种尺寸 -->
    <div class="flex flex-wrap items-center justify-center gap-6">
      <GlassButtonGroup size="sm">
        <GlassButtonGroupItem>日</GlassButtonGroupItem>
        <GlassButtonGroupItem>周</GlassButtonGroupItem>
        <GlassButtonGroupItem>月</GlassButtonGroupItem>
      </GlassButtonGroup>
      <GlassButtonGroup size="md">
        <GlassButtonGroupItem>日</GlassButtonGroupItem>
        <GlassButtonGroupItem>周</GlassButtonGroupItem>
        <GlassButtonGroupItem>月</GlassButtonGroupItem>
      </GlassButtonGroup>
      <GlassButtonGroup size="lg">
        <GlassButtonGroupItem>日</GlassButtonGroupItem>
        <GlassButtonGroupItem>周</GlassButtonGroupItem>
        <GlassButtonGroupItem>月</GlassButtonGroupItem>
      </GlassButtonGroup>
    </div>

    <!-- 纵排 -->
    <div class="flex flex-wrap items-center justify-center gap-10">
      <div class="flex flex-col items-center gap-3">
        <span class="text-xs text-neutral-500 font-medium tracking-wide">纵排</span>
        <GlassButtonGroup orientation="vertical" size="sm">
          <GlassButtonGroupItem>上一页</GlassButtonGroupItem>
          <GlassButtonGroupSeparator />
          <GlassButtonGroupItem>下一页</GlassButtonGroupItem>
        </GlassButtonGroup>
      </div>

      <div class="flex flex-col items-center gap-3">
        <span class="text-xs text-neutral-500 font-medium tracking-wide">组中组（bare 外层）</span>
        <GlassButtonGroup bare>
          <GlassButtonGroup size="sm">
            <GlassButtonGroupItem reveal="加粗">
              <span aria-hidden="true">B</span>
            </GlassButtonGroupItem>
            <GlassButtonGroupItem reveal="斜体">
              <span aria-hidden="true">I</span>
            </GlassButtonGroupItem>
          </GlassButtonGroup>
          <GlassButtonGroup size="sm" material="clear">
            <GlassButtonGroupText>左对齐</GlassButtonGroupText>
          </GlassButtonGroup>
        </GlassButtonGroup>
      </div>

      <div class="flex flex-col items-center gap-3">
        <span class="text-xs text-neutral-500 font-medium tracking-wide">禁用整组</span>
        <GlassButtonGroup size="sm" disabled>
          <GlassButtonGroupItem>保存</GlassButtonGroupItem>
          <GlassButtonGroupItem>发布</GlassButtonGroupItem>
        </GlassButtonGroup>
      </div>
    </div>

    <!-- 作为链接 -->
    <div class="flex flex-col items-center gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">链接项</span>
      <GlassButtonGroup size="sm" material="clear">
        <GlassButtonGroupItem tag="a" href="#glassbuttongroup">
          文档
        </GlassButtonGroupItem>
        <GlassButtonGroupItem tag="a" href="#glassbuttongroup">
          GitHub
        </GlassButtonGroupItem>
      </GlassButtonGroup>
    </div>

    <!-- 三表面 + 底色深度 + 到头不循环 + 快节奏 -->
    <div class="flex flex-col items-center gap-3">
      <span class="text-xs text-neutral-500 font-medium tracking-wide">表面 / 底色 / 不循环 / 快节奏</span>
      <div class="flex flex-wrap items-center justify-center gap-6">
        <GlassButtonGroup surface="frosted">
          <GlassButtonGroupItem>磨砂</GlassButtonGroupItem>
          <GlassButtonGroupItem>表面</GlassButtonGroupItem>
        </GlassButtonGroup>
        <GlassButtonGroup surface="hybrid">
          <GlassButtonGroupItem>混合</GlassButtonGroupItem>
          <GlassButtonGroupItem>表面</GlassButtonGroupItem>
        </GlassButtonGroup>
        <GlassButtonGroup material="tinted" :tint="0.32">
          <GlassButtonGroupItem>低底色</GlassButtonGroupItem>
          <GlassButtonGroupItem>0.32</GlassButtonGroupItem>
        </GlassButtonGroup>
        <GlassButtonGroup :loop="false" tempo="quick">
          <GlassButtonGroupItem>到头停</GlassButtonGroupItem>
          <GlassButtonGroupItem>不循环</GlassButtonGroupItem>
        </GlassButtonGroup>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gbg-demo {
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gbg-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}
</style>
