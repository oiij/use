<script setup lang="ts">
import type { GlassSearchItem, GlassSearchLayer } from '@oiij/liquid-glass'
import { GlassSearch } from '@oiij/liquid-glass'
import { h, ref } from 'vue'

const svg = { 'viewBox': '0 0 24 24', 'fill': 'none', 'stroke': 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }

function LayoutGrid() {
  return h('svg', svg, [
    h('rect', { x: 3, y: 3, width: 7, height: 7, rx: 1.5 }),
    h('rect', { x: 14, y: 3, width: 7, height: 7, rx: 1.5 }),
    h('rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.5 }),
    h('rect', { x: 14, y: 14, width: 7, height: 7, rx: 1.5 }),
  ])
}

function Folder() {
  return h('svg', svg, [
    h('path', { d: 'M3 7.5A2.5 2.5 0 0 1 5.5 5h3.9l1.8 2h6.3A2.5 2.5 0 0 1 20 9.5v7A2.5 2.5 0 0 1 17.5 19h-12A2.5 2.5 0 0 1 3 16.5z' }),
  ])
}

function Users() {
  return h('svg', svg, [
    h('circle', { cx: 9, cy: 8, r: 3.2 }),
    h('path', { d: 'M3.5 19a5.5 5.5 0 0 1 11 0' }),
    h('path', { d: 'M16 5.4a3.2 3.2 0 0 1 0 5.2M17.5 13.6a5.5 5.5 0 0 1 3 4.9' }),
  ])
}

function Zap() {
  return h('svg', svg, [h('path', { d: 'M13 3 4.5 13.5H11l-1 7.5 8.5-10.5H12z' })])
}

const DOCS: GlassSearchItem[] = [
  { value: 'start', label: '快速开始', description: '5 分钟跑起来' },
  { value: 'install', label: '安装', description: 'pnpm add @oiij/liquid-glass' },
  { value: 'theme', label: '主题与变量', description: '玻璃外观' },
  { value: 'shape', label: '玻璃与形状', description: '引擎', keywords: ['光学', '折射'] },
  { value: 'button', label: 'GlassButton', description: '组件' },
  { value: 'search', label: 'GlassSearch', description: '组件', keywords: ['搜索', '快捷键'] },
  { value: 'dialog', label: 'GlassDialog', description: '组件' },
]
const FILES = [
  '发布清单.md',
  '液体玻璃设计稿.fig',
  '季度预算.xlsx',
  '会议纪要-搜索组件.md',
  '组件截图.png',
  '变更日志.md',
]

const layers: GlassSearchLayer[] = [
  { value: 'docs', label: '文档', icon: LayoutGrid, items: DOCS },
  {
    value: 'files',
    label: '文件',
    icon: Folder,
    // 需要等待的一层：半秒后才回答，到达时并入列表
    search: (query, signal) => new Promise((resolve) => {
      const timer = setTimeout(() => {
        const text = query.toLowerCase()
        resolve(FILES
          .filter(name => name.toLowerCase().includes(text))
          .map(name => ({ value: name, label: name, description: '文件' })))
      }, 500)
      signal.addEventListener('abort', () => clearTimeout(timer))
    }),
  },
  {
    value: 'people',
    label: '联系人',
    icon: Users,
    items: [
      { value: 'hollis', label: 'Hollis Zhang', description: '设计' },
      { value: 'oiij', label: 'oiij', description: '维护者' },
      { value: 'lin', label: '林可', description: '前端' },
    ],
  },
  {
    value: 'actions',
    label: '操作',
    icon: Zap,
    items: [
      { value: 'new-note', label: '新建笔记', keywords: ['创建', '写'] },
      { value: 'copy', label: '复制链接', keywords: ['分享'] },
      { value: 'dark', label: '深色模式', keywords: ['夜间'] },
      { value: 'mute', label: '静音一小时', keywords: ['关闭通知'], disabled: true },
    ],
  },
]

const picked = ref('')
const query = ref('')
const summon = ref(0)

function onAction(item: GlassSearchItem, layer: GlassSearchLayer) {
  picked.value = `${layer.label} · ${item.label}`
  return new Promise((resolve) => {
    setTimeout(resolve, 320)
  })
}
</script>

<template>
  <div class="ls-demo">
    <div class="ls-demo__grid" aria-hidden="true" />

    <div class="ls-demo__stage">
      <GlassSearch
        v-model:query="query"
        label="Search"
        placeholder="搜索应用、文件、联系人与操作"
        :layers="layers"
        :limit="4"
        :layers-after="1200"
        :action="onAction"
      />
    </div>

    <p class="ls-demo__hint">
      已执行：{{ picked || '—' }} · 查询：{{ query || '—' }}
    </p>
    <p class="ls-demo__note">
      聚焦后等一下：层会从末端冒成液滴，点一颗只看那一层；输入后液滴回吸，字段向下长成结果，
      最好的匹配会补全文字（Tab 或行尾 → 接受）。
    </p>

    <div class="ls-demo__summon">
      <button type="button" class="ls-demo__button" @click="summon++">
        召唤一个 search
      </button>
      <p class="ls-demo__note">
        `arrive` + `tempo="quick"`：挂载时略大、带模糊地落下，快慢用 Emil Kowalski 的时间。
      </p>
    </div>

    <div class="ls-demo__stage ls-demo__stage--arrive">
      <GlassSearch
        :key="summon"
        label="Quick search"
        placeholder="再召唤一次"
        :layers="layers.slice(0, 3)"
        :limit="3"
        :layers-after="900"
        arrive
        tempo="quick"
      />
    </div>
  </div>
</template>

<style scoped>
.ls-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  padding: 28px 24px 32px;
  background-color: #eef2f7;
  background-image: linear-gradient(140deg, #f8fafc 0%, #eef2ff 52%, #fdf2f8 100%);
}

.dark .ls-demo {
  background-color: #0b1020;
  background-image: linear-gradient(140deg, #0b1020 0%, #171233 52%, #2a0f2e 100%);
}

.ls-demo__grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgb(15 23 42 / 0.08) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(15 23 42 / 0.08) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(closest-side, #000, transparent);
  -webkit-mask-image: radial-gradient(closest-side, #000, transparent);
}

.dark .ls-demo__grid {
  background-image:
    linear-gradient(to right, rgb(255 255 255 / 0.1) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(255 255 255 / 0.1) 1px, transparent 1px);
}

.ls-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  /* 结果从字段下方展开、压在页面上，这里给它留出位置 */
  min-height: 23rem;
  padding-bottom: 12px;
}

.ls-demo__stage--arrive {
  min-height: 19rem;
  padding-top: 4px;
}

.ls-demo__hint,
.ls-demo__note {
  position: relative;
  z-index: 1;
  margin: 0;
  text-align: center;
  font-size: 13px;
  color: #475569;
}

.dark .ls-demo__hint,
.dark .ls-demo__note {
  color: #cbd5e1;
}

.ls-demo__note {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: #64748b;
}

.dark .ls-demo__note {
  color: #94a3b8;
}

.ls-demo__summon {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 26px 0 14px;
}

.ls-demo__button {
  padding: 7px 14px;
  border: 1px solid rgb(15 23 42 / 0.1);
  border-radius: 999px;
  background-color: rgb(255 255 255 / 0.7);
  color: #0f172a;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  backdrop-filter: blur(10px);
}

.ls-demo__button:hover {
  background-color: rgb(255 255 255 / 0.9);
}

.dark .ls-demo__button {
  border-color: rgb(255 255 255 / 0.18);
  background-color: rgb(30 41 59 / 0.6);
  color: #e2e8f0;
}
</style>
