# @oiij/use

[![NPM version](https://img.shields.io/npm/v/@oiij/use)](https://www.npmjs.com/package/@oiij/use)
[![MIT-license](https://img.shields.io/npm/l/@oiij/use)](https://github.com/oiij/use/blob/main/LICENSE)

一个功能丰富的 Vue 3 工具库集合，提供了一系列实用的 composables、组件和工具，帮助开发者更高效地构建 Vue 应用。

## 特点

- 🧩 **模块化设计**：每个功能独立封装，支持按需导入，减小打包体积
- 🔒 **类型安全**：完整的 TypeScript 类型定义，提供准确的类型推断和代码提示
- 🚀 **轻量高效**：核心代码精简，支持 Tree Shaking，最小化运行时开销
- 🎯 **功能丰富**：涵盖音频、动画、网络、UI、图表、3D 等多个领域

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/use

# 使用 npm
npm install @oiij/use

# 使用 yarn
yarn add @oiij/use
```

## 包列表

### @oiij/use

[![NPM version](https://img.shields.io/npm/v/@oiij/use)](https://www.npmjs.com/package/@oiij/use)

Vue 3 组合式 API 工具库，提供实用的 composables。

```bash
pnpm add @oiij/use
```

[在线文档](https://oiij-use.vercel.app/core/core)

### @oiij/ai-editor

[![NPM version](https://img.shields.io/npm/v/@oiij/ai-editor)](https://www.npmjs.com/package/@oiij/ai-editor)

AI 编辑器组件，提供智能编辑能力。

```bash
pnpm add @oiij/ai-editor
```

[在线文档](https://oiij-use.vercel.app/ai-editor/ai-editor)

### @oiij/aora-bot

[![NPM version](https://img.shields.io/npm/v/@oiij/aora-bot)](https://www.npmjs.com/package/@oiij/aora-bot)

Aora Bot 的 Vue 3 组件与组合式封装。

```bash
pnpm add @oiij/aora-bot
```

[在线文档](https://oiij-use.vercel.app/aora-bot/use-aora-bot)

### @oiij/auto-i18n

[![NPM version](https://img.shields.io/npm/v/@oiij/auto-i18n)](https://www.npmjs.com/package/@oiij/auto-i18n)

Vue I18n 工具库，提供自动国际化管理。

```bash
pnpm add @oiij/auto-i18n
```

[在线文档](https://oiij-use.vercel.app/auto-i18n/auto-i18n)

### @oiij/auto-router

[![NPM version](https://img.shields.io/npm/v/@oiij/auto-router)](https://www.npmjs.com/package/@oiij/auto-router)

Vue Router 工具库，提供自动路由管理。

```bash
pnpm add @oiij/auto-router
```

[在线文档](https://oiij-use.vercel.app/auto-router/auto-router)

### @oiij/chat

[![NPM version](https://img.shields.io/npm/v/@oiij/chat)](https://www.npmjs.com/package/@oiij/chat)

全栈消息系统：Vue 组合式前端 + Node 后端（h3 + crossws WebSocket）。

```bash
pnpm add @oiij/chat
```

[在线文档](https://oiij-use.vercel.app/chat/use-chat)

### @oiij/css-render

[![NPM version](https://img.shields.io/npm/v/@oiij/css-render)](https://www.npmjs.com/package/@oiij/css-render)

CSS 渲染工具，提供动态样式渲染能力。

```bash
pnpm add @oiij/css-render
```

[在线文档](https://oiij-use.vercel.app/css-render/css-render)

### @oiij/directives

[![NPM version](https://img.shields.io/npm/v/@oiij/directives)](https://www.npmjs.com/package/@oiij/directives)

Vue 3 自定义指令集合。

```bash
pnpm add @oiij/directives
```

[在线文档](https://oiij-use.vercel.app/directives/directives)

### @oiij/e-charts

[![NPM version](https://img.shields.io/npm/v/@oiij/e-charts)](https://www.npmjs.com/package/@oiij/e-charts)

基于 Apache ECharts 的 Vue 3 图表组件封装。

```bash
pnpm add @oiij/e-charts
```

[在线文档](https://oiij-use.vercel.app/e-charts/e-charts)

### @oiij/emoji-picker

[![NPM version](https://img.shields.io/npm/v/@oiij/emoji-picker)](https://www.npmjs.com/package/@oiij/emoji-picker)

表情选择器组件。

```bash
pnpm add @oiij/emoji-picker
```

[在线文档](https://oiij-use.vercel.app/emoji-picker/emoji-picker)

### @oiij/hucre

[![NPM version](https://img.shields.io/npm/v/@oiij/hucre)](https://www.npmjs.com/package/@oiij/hucre)

Hucre 的工具与组件封装。

```bash
pnpm add @oiij/hucre
```

[在线文档](https://oiij-use.vercel.app/hucre/hucre)

### @oiij/js-pdf

[![NPM version](https://img.shields.io/npm/v/@oiij/js-pdf)](https://www.npmjs.com/package/@oiij/js-pdf)

基于 jsPDF 的 Vue 3 封装，提供 PDF 生成功能。

```bash
pnpm add @oiij/js-pdf
```

[在线文档](https://oiij-use.vercel.app/js-pdf/js-pdf)

### @oiij/liquid-glass

[![NPM version](https://img.shields.io/npm/v/@oiij/liquid-glass)](https://www.npmjs.com/package/@oiij/liquid-glass)

Vue 3 液态玻璃组件库：27 个组件全部由**同一个 WebGL2 引擎**绘制（折射、磨砂、边光、拉伸与形变），组件层只负责布局、交互与无障碍。

```bash
pnpm add @oiij/liquid-glass
```

- **三种表面**：`surface="hybrid"`（默认，亮边磨砂）/ `frosted`（奶白磨砂）/ `liquid`（清透折射）；玻璃层、浮层族以及按钮 / 卡片 / 标签栏 / Toast 等 20 个组件都接受该 prop。
- **浮层族共用一条形变**：`GlassPopup` / `GlassSelect` / `GlassMenu` / `GlassDropdownMenu` / `GlassPopover` 的浮层从触发器里长出来（`opening: stretch | morph | grow`），`surface` 与 `tempo`（`default` / `quick`）都可局部覆盖。
- **可组合的基础件**：`GlassLayer`（把任意元素变成玻璃）、`GlassSurface`、`GlassLens`、`GlassSweep`、`GlassReveal`、`GlassSwap` 等，透明与模糊强度走 `optics`。
- **兜底**：无 WebGL2 时退化为 CSS 磨砂；`prefers-reduced-motion`、`forced-colors`、`prefers-contrast` 均有对应处理。

渲染核心 vendored 自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) v4.0.3（MIT），组件层为 Vue 适配；逐项差异见 `packages/liquid-glass/UPSTREAM-PARITY.md`。

[在线文档](https://oiij-use.vercel.app/liquid-glass/liquid-glass)

### @oiij/math-curve-loaders

[![NPM version](https://img.shields.io/npm/v/@oiij/math-curve-loaders)](https://www.npmjs.com/package/@oiij/math-curve-loaders)

数学曲线加载动画的 Vue 3 组件。

```bash
pnpm add @oiij/math-curve-loaders
```

[在线文档](https://oiij-use.vercel.app/math-curve-loaders/math-curve-loaders)

### @oiij/naive-ui

[![NPM version](https://img.shields.io/npm/v/@oiij/naive-ui)](https://www.npmjs.com/package/@oiij/naive-ui)

基于 Naive UI 的 Vue 3 组件库封装。

```bash
pnpm add @oiij/naive-ui
```

[在线文档](https://oiij-use.vercel.app/naive-ui/naive-ui)

### @oiij/ogl

[![NPM version](https://img.shields.io/npm/v/@oiij/ogl)](https://www.npmjs.com/package/@oiij/ogl)

基于 OGL 的 Vue 3 封装，提供 WebGL 渲染功能。

```bash
pnpm add @oiij/ogl
```

[在线文档](https://oiij-use.vercel.app/ogl/ogl)

### @oiij/spline

[![NPM version](https://img.shields.io/npm/v/@oiij/spline)](https://www.npmjs.com/package/@oiij/spline)

基于 Spline Runtime 的 Vue 3 封装，提供 3D 模型加载功能。

```bash
pnpm add @oiij/spline @splinetool/runtime
```

[在线文档](https://oiij-use.vercel.app/spline/spline)

### @oiij/tabs

[![NPM version](https://img.shields.io/npm/v/@oiij/tabs)](https://www.npmjs.com/package/@oiij/tabs)

由 options 驱动的 Vue 3 Tabs 组件，动画基于 motion-v。

```bash
pnpm add @oiij/tabs
```

[在线文档](https://oiij-use.vercel.app/tabs/tabs)

### @oiij/three-js

[![NPM version](https://img.shields.io/npm/v/@oiij/three-js)](https://www.npmjs.com/package/@oiij/three-js)

基于 Three.js 的 Vue 3 封装，提供 3D 图形渲染功能。

```bash
pnpm add @oiij/three-js
```

[在线文档](https://oiij-use.vercel.app/three-js/three-js)

### @oiij/tiptap

[![NPM version](https://img.shields.io/npm/v/@oiij/tiptap)](https://www.npmjs.com/package/@oiij/tiptap)

基于 TipTap 的 Vue 3 封装，提供富文本编辑器。

```bash
pnpm add @oiij/tiptap
```

[在线文档](https://oiij-use.vercel.app/tiptap/tiptap)

### @oiij/tsconfig

[![NPM version](https://img.shields.io/npm/v/@oiij/tsconfig)](https://www.npmjs.com/package/@oiij/tsconfig)

共享的 TypeScript 配置，适用于 Vite / tsdown 等现代前端工程。

```bash
pnpm add -D @oiij/tsconfig
```

[在线文档](https://oiij-use.vercel.app/tsconfig/tsconfig)

### @oiij/unocss-preset

[![NPM version](https://img.shields.io/npm/v/@oiij/unocss-preset)](https://www.npmjs.com/package/@oiij/unocss-preset)

UnoCSS 预设，内置 `line-clamp-*` 规则与常用快捷类。

```bash
pnpm add -D @oiij/unocss-preset
```

[在线文档](https://oiij-use.vercel.app/unocss-preset/unocss-preset)

### @oiij/utils

[![NPM version](https://img.shields.io/npm/v/@oiij/utils)](https://www.npmjs.com/package/@oiij/utils)

实用的 JavaScript/TypeScript 工具函数库。

```bash
pnpm add @oiij/utils
```

[在线文档](https://oiij-use.vercel.app/utils/utils)

### @oiij/v-charts

[![NPM version](https://img.shields.io/npm/v/@oiij/v-charts)](https://www.npmjs.com/package/@oiij/v-charts)

基于 ECharts 的 Vue 3 图表组件封装。

```bash
pnpm add @oiij/v-charts
```

[在线文档](https://oiij-use.vercel.app/v-charts/v-charts)

### @oiij/viselect

[![NPM version](https://img.shields.io/npm/v/@oiij/viselect)](https://www.npmjs.com/package/@oiij/viselect)

Viselect 框选的 Vue 3 组合式封装。

```bash
pnpm add @oiij/viselect
```

[在线文档](https://oiij-use.vercel.app/viselect/viselect)

### @oiij/vite-plugin-deploy

[![NPM version](https://img.shields.io/npm/v/@oiij/vite-plugin-deploy)](https://www.npmjs.com/package/@oiij/vite-plugin-deploy)

基于 ssh2-sftp-client 的 Vite 部署插件，支持原子部署与失败回滚。

```bash
pnpm add -D @oiij/vite-plugin-deploy
```

[在线文档](https://oiij-use.vercel.app/vite-plugin-deploy/vite-plugin-deploy)

### @oiij/web-rtc

[![NPM version](https://img.shields.io/npm/v/@oiij/web-rtc)](https://www.npmjs.com/package/@oiij/web-rtc)

Vue 3 的 WebRTC 实时通信：`useWebRTC` 组合式 + 基于 h3 / crossws 的信令服务。

```bash
pnpm add @oiij/web-rtc
```

[在线文档](https://oiij-use.vercel.app/web-rtc/use-web-rtc)

## 在线文档

[在线文档](https://oiij-use.vercel.app)

## 许可证

MIT
