# Liquid Glass

## 功能描述

`@oiij/liquid-glass` 是 [liquid-glass](https://github.com/bilalgursen/liquid-glass)（MIT）的 Vue 移植版本。玻璃表面由同一套 WebGL2 引擎绘制：每个组件把一块 canvas 放在你自己的 DOM 背后，因此路由、样式和标签结构都可以继续使用。

渲染引擎（`engine.ts`、`dom-snapshot.ts`）来自上游仓库，保持原样未做修改。

## 组件

| 组件                                          | 说明                                     |
| --------------------------------------------- | ---------------------------------------- |
| [GlassButton](./glass-button.md)              | 会随指针膨胀、可拖动的玻璃按钮           |
| [GlassButtonGroup](./glass-button-group.md)   | 共享同一块玻璃的按钮组                   |
| [GlassCard](./glass-card.md)                  | 磨砂玻璃卡片，卡片边缘会弯曲背后的内容   |
| [GlassCheckbox](./glass-checkbox.md)          | 玻璃盖悬在凹陷盒子上、透过镜片看对勾     |
| [GlassInput](./glass-input.md)                | 末端清除按钮会分离成液滴的玻璃输入框     |
| [GlassSlider](./glass-slider.md)              | 拇指可按住膨胀、拖动会挤压拉伸的滑杆     |
| [GlassSwitch](./glass-switch.md)              | 旋钮可拖动、可甩动的玻璃开关             |
| [GlassTabs](./glass-tabs.md)                  | 分段控件，选中高亮由滑动镜片接管         |
| [GlassBadge](./glass-badge.md)                | 文字从玻璃中循环流动的徽标               |
| [GlassLayer](./glass-layer.md)                | 玻璃渲染层，可放在任意定位宿主元素中     |
| [GlassLens](./glass-lens.md)                  | 分段控件里滑动、膨胀的玻璃镜片           |
| [GlassPopup](./glass-popup.md)                | 从触发器长出来的浮层，整条浮层家族的地基 |
| [GlassPopover](./glass-popover.md)            | 触发器展开成的气泡卡片                   |
| [GlassSelect](./glass-select.md)              | 从触发器长出的选择列表                   |
| [GlassDropdownMenu](./glass-dropdown-menu.md) | 从触发器长出的菜单                       |
| [GlassMenu](./glass-menu.md)                  | 触发器玻璃直接长成的菜单                 |
| [GlassSwap](./glass-swap.md)                  | 标签或图标变化时的模糊入场动画           |
| [GlassReveal](./glass-reveal.md)              | 图标与词之间的展开 / 叠化切换            |
| [GlassIcon](./glass-icon.md)                  | 与 canvas 共用路径数据的描边图标集       |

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
