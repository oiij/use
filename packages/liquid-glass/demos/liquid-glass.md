# Liquid Glass

## 功能描述

`@oiij/liquid-glass` 是 [liquid-glass](https://github.com/bilalgursen/liquid-glass)（MIT）的 Vue 移植版本。玻璃表面由同一套 WebGL2 引擎绘制：每个组件把一块 canvas 放在你自己的 DOM 背后，因此路由、样式和标签结构都可以继续使用。

渲染引擎（`engine.ts`、`dom-snapshot.ts`）来自上游仓库，保持原样未做修改。

## 组件

| 组件                             | 说明                                   |
| -------------------------------- | -------------------------------------- |
| [GlassButton](./glass-button.md) | 会随指针膨胀、可拖动的玻璃按钮         |
| [GlassCard](./glass-card.md)     | 磨砂玻璃卡片，卡片边缘会弯曲背后的内容 |
| [GlassLayer](./glass-layer.md)   | 玻璃渲染层，可放在任意定位宿主元素中   |
| [GlassSwap](./glass-swap.md)     | 标签或图标变化时的模糊入场动画         |

## 基本使用

<demo vue="./liquid-glass.vue" title="Liquid Glass" />

```vue
<script setup lang="ts">
import { GlassButton, GlassCard } from '@oiij/liquid-glass'
</script>

<template>
  <GlassCard class="w-80 p-6">
    <p>卡片内容</p>
    <GlassButton>保存</GlassButton>
    <GlassButton material="tinted" class="bg-sky-500 text-white">
      着色玻璃
    </GlassButton>
  </GlassCard>
</template>
```

## 工作方式

- **一个引擎**：整页共用一套 WebGL2 上下文绘制所有玻璃表面，每个表面再拷贝到自身的 2D canvas，避免触达浏览器的 WebGL 上下文上限。
- **你自己的 DOM**：玻璃只是宿主元素背后的一层 canvas，路由、样式和语义结构都保持原样。
- **静止即停**：渲染循环只在弹簧运动时运行，静止后完全停止。
- **自动回退**：没有 WebGL2 或首帧绘制完成前，组件保留普通 CSS 外观，不会出现空白块。

## 暗色模式

玻璃会读取页面中最接近的不透明背景色以及宿主自身的颜色，因此会跟随任意主题方案。文字颜色通过宿主上的 `data-glass-tone="light" | "dark"` 自动切换，也可以在样式中使用：

```css
[data-glass-host][data-glass-tone='dark'] {
  color: #fff;
}
```

## 浏览器支持

- 需要 WebGL2，当前桌面与移动浏览器均支持。
- 开启 `prefers-reduced-motion: reduce` 时，弹簧动画停止，标签切换降级为淡入。
- 玻璃样式通过运行时注入的单个 `<style data-liquid-glass>` 提供，不需要额外引入 CSS 文件。

## 许可

渲染引擎、玻璃行为与视觉常量来自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)，MIT License。Vue 封装由 oiij 维护，同样以 MIT 发布。
