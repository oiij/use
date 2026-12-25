# Liquid Glass

## 功能描述

`@oiij/liquid-glass` 是 [liquid-glass](https://github.com/bilalgursen/liquid-glass)（MIT）的 Vue 移植版本。玻璃表面由同一套 WebGL2 引擎绘制：每个组件把一块 canvas 放在你自己的 DOM 背后，因此路由、样式和标签结构都可以继续使用。

渲染引擎（`engine.ts`、`dom-snapshot.ts`）来自上游仓库，保持原样未做修改。

## 组件

| 组件                                               | 说明                                       |
| -------------------------------------------------- | ------------------------------------------ |
| [GlassActionButton](./glass-action-button.md)      | 异步动作按钮，箭头是并入主体的玻璃液滴     |
| [GlassButton](./glass-button.md)                   | 会随指针膨胀、可拖动的玻璃按钮             |
| [GlassButtonGroup](./glass-button-group.md)        | 共享同一块玻璃的按钮组                     |
| [GlassCard](./glass-card.md)                       | 磨砂玻璃卡片，卡片边缘会弯曲背后的内容     |
| [GlassCheckbox](./glass-checkbox.md)               | 玻璃盖悬在凹陷盒子上、透过镜片看对勾       |
| [GlassDialog](./glass-dialog.md)                   | 模态对话框，磨砂遮罩上的 38px 圆角玻璃面板 |
| [GlassInput](./glass-input.md)                     | 末端清除按钮会分离成液滴的玻璃输入框       |
| [GlassSearch](./glass-search.md)                   | 多层搜索：层会冒成液滴，输入后长成结果     |
| [GlassSlider](./glass-slider.md)                   | 拇指可按住膨胀、拖动会挤压拉伸的滑杆       |
| [GlassSlideToConfirm](./glass-slide-to-confirm.md) | 必须滑动才能确认的动作按钮，拇指是玻璃液滴 |
| [GlassSwitch](./glass-switch.md)                   | 旋钮可拖动、可甩动的玻璃开关               |
| [GlassTabs](./glass-tabs.md)                       | 分段控件，选中高亮由滑动镜片接管           |
| [GlassBadge](./glass-badge.md)                     | 文字从玻璃中循环流动的徽标                 |
| [GlassLayer](./glass-layer.md)                     | 玻璃渲染层，可放在任意定位宿主元素中       |
| [GlassLens](./glass-lens.md)                       | 分段控件里滑动、膨胀的玻璃镜片             |
| [GlassPopup](./glass-popup.md)                     | 从触发器长出来的浮层，整条浮层家族的地基   |
| [GlassPopover](./glass-popover.md)                 | 触发器展开成的气泡卡片                     |
| [GlassSelect](./glass-select.md)                   | 从触发器长出的选择列表                     |
| [GlassDropdownMenu](./glass-dropdown-menu.md)      | 从触发器长出的菜单                         |
| [GlassMenu](./glass-menu.md)                       | 触发器玻璃直接长成的菜单                   |
| [GlassSwap](./glass-swap.md)                       | 标签或图标变化时的模糊入场动画             |
| [GlassReveal](./glass-reveal.md)                   | 图标与词之间的展开 / 叠化切换              |
| [GlassIcon](./glass-icon.md)                       | 与 canvas 共用路径数据的描边图标集         |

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

## 表面（surface）

每块玻璃长什么样由「表面」决定，默认 `liquid`——这套组件本来的清透玻璃。另外三套是它上面再铺一层面：

| 表面 | 背后 | 边光 | 适合 |
| --- | --- | --- | --- |
| `liquid` | 清透、折射 | 有 | 默认。卡片、按钮、透镜 |
| `frosted` | 磨砂、提亮 | 一道细线 | 需要读字的浮层、弹窗 |
| `hybrid` | 磨砂 | 随指针走 | 浮在页面上的控件、标签栏 |
| `clear` | 不磨砂 | 有 | 只想留弯边与边光 |

表面只在 `material: 'clear'`（默认）时生效：`tinted` 画的是宿主自己的 CSS 底色，再盖一层面会和它打架。单个组件传 `surface`，一片区域用 `provideGlassSurface('frosted')` 一起改。细节与全部字段见 [GlassSurface](./glass-surface.md)。

## 工作方式

- **一个引擎**：整页共用一套 WebGL2 上下文绘制所有玻璃表面，每个表面再拷贝到自身的 2D canvas，避免触达浏览器的 WebGL 上下文上限。
- **你自己的 DOM**：玻璃只是宿主元素背后的一层 canvas，路由、样式和语义结构都保持原样。
- **静止即停**：渲染循环只在弹簧运动时运行，静止后完全停止。
- **自动回退**：没有 WebGL2 或首帧绘制完成前，组件保留普通 CSS 外观，不会出现空白块。

## 整页转场（Sweep）

在一个「页面被要求做某件事、随后变成另一页」的瞬间，可以让页面在一道彩色波浪后翻过去。`GlassActionButton` 用 `sweep` 接上它，也可以直接调用函数：

```ts
import { sweepFrom, sweepPage, warmSweep } from '@oiij/liquid-glass'

const button = document.querySelector('#sign-in') as HTMLElement
// 页面空闲时提前编译着色器，首次点击不会卡在编译上
const stop = warmSweep(button)

sweepPage({
  ...sweepFrom(button),
  work: fetch('/api/session'), // 等待期间页面持续朝波浪来的方向倾身
  change: () => router.push('/home'), // 在 View Transitions 回调里执行，最多等 200ms
})
```

`sweepPage` 返回 `false` 表示什么都没播：`change` 不会被调用，按原来的方式翻页即可。会降级的情况包括减弱动效、页面处于隐藏、浏览器没有 View Transitions 或 WebGL2、已有一次 sweep 正在播放。

| 导出                        | 说明                                                                 |
| --------------------------- | -------------------------------------------------------------------- |
| `sweepPage(options)`        | 播放一次整页转场，返回是否播放                                       |
| `sweepFrom(control, from?)` | 以控件为基准算出 `at` / `keep` / `under` / `span` / `above` / `from` |
| `warmSweep(control, from?)` | 页面空闲时预热倾身与着色器，返回停止函数                             |
| `SWEEP`                     | 默认数字，可用 `tune` 为单次调用覆盖                                 |
| `SWEEP_CSS`                 | 转场期间手动摆放 View Transitions 图层的样式，首次播放自动注入       |

`from` 为 `top` / `bottom` / `left` / `right` 时波浪从屏幕的一条边过来，为 `center` 时是从触发点开出的光环。`colors` 给四种自定义颜色（从尾部到前缘），`tune` 覆盖任意 `SWEEP` 数字。

## 暗色模式

玻璃会读取页面中最接近的不透明背景色以及宿主自身的颜色，因此会跟随任意主题方案。文字颜色通过宿主上的 `data-glass-tone="light" | "dark"` 自动切换，也可以在样式中使用：

```css
[data-glass-host][data-glass-tone='dark'] {
  color: #fff;
}
```

打开 `look.adaptive` 后，字色先听玻璃真正读到的画面（清透玻璃）：它按采样到的明暗给自己定调，读到偏亮就写 `light`、偏暗就写 `dark`，不再只看页面底色。`optics.dye` 给了强色时，字色由那个颜色的明度决定，不再问画面。

## 浏览器支持

- 需要 WebGL2，当前桌面与移动浏览器均支持。
- 整页转场（Sweep）还需要 View Transitions，缺少任一能力时 `sweepPage` 直接返回 `false`，不播放也不翻页。
- 开启 `prefers-reduced-motion: reduce` 时，弹簧动画停止，标签切换降级为淡入。
- 玻璃样式通过运行时注入的单个 `<style data-liquid-glass>` 提供，不需要额外引入 CSS 文件。

## 许可

渲染引擎、玻璃行为与视觉常量来自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)，MIT License。Vue 封装由 oiij 维护，同样以 MIT 发布。
