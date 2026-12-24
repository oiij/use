# GlassTabBar

浮动标签栏。一排标签按 icon 在上、文字在下的样式排在一块胶囊玻璃里；选中会从项里升起一块透镜，按住左右拖动时透镜跟着走、越快越长越薄，拖过两端整条会跟着指针拉伸再弹回。

<demo vue="./glass-tab-bar.vue" title="GlassTabBar" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassTabBar } from '@oiij/liquid-glass'
import { ref } from 'vue'

const tab = ref('home')
const items = [
  { value: 'home', label: '首页', icon: '🏠' },
  { value: 'search', label: '搜索', icon: '🔍' },
]
</script>

<template>
  <GlassTabBar v-model="tab" label="主导航" :items="items">
    <template #panel-home>首页内容</template>
    <template #panel-search>搜索内容</template>
  </GlassTabBar>
</template>
```

## 尺寸与选中

每项要 86px，整条宽度由 `items.length * 86 + 16` 算出，所以项数一多就变宽——放进窄容器时由外层决定是否横向滚动。不传 `v-model` 时组件自己记选中，`defaultValue` 定初值（默认第一项）。

## Props

| 属性           | 类型                          | 默认值     | 说明                                                                 |
| -------------- | ----------------------------- | ---------- | -------------------------------------------------------------------- |
| `items`        | `GlassTabBarItem[]`           | —          | 标签页，顺序即排列顺序                                               |
| `v-model`      | `string`                      | —          | 选中的项                                                             |
| `defaultValue` | `string`                      | 第一项     | 非受控时的初值                                                       |
| `material`     | `'clear' \| 'tinted'`         | `'tinted'` | 条本身是什么玻璃：着色（按宿主 CSS 底色）或清透（折射身后页面）      |
| `lens`         | `'frosted' \| 'liquid'`       | 随材质     | 升起的那块透镜：乳白顶光细边，或清透亮边。`tinted` → `frosted`，`clear` → `liquid` |
| `tint`         | `number`                      | `0.6`      | 玻璃自身颜色盖住背后多少（0–1）                                      |
| `blur`         | `number`                      | `0`        | 把背后画面糊开多少 px，像 CSS `blur()`                               |
| `optics`       | `GlassOptics`                 | —          | 微调玻璃外观                                                         |
| `live`         | `boolean`                     | `false`    | 条后面有东西会动时设上，玻璃每帧重读页面                             |
| `label`        | `string`                      | —          | 整排的可访问名称，渲染成 `aria-label`，必填                          |

### GlassTabBarItem

| 字段       | 类型      | 说明                                     |
| ---------- | --------- | ---------------------------------------- |
| `value`    | `string`  | 这一项的值                               |
| `label`    | `string`  | 文字，图标下面那一行                     |
| `icon`     | `string`  | 图标字符或 emoji；要 SVG 就用 `#icon`    |
| `disabled` | `boolean` | 置灰且不可选，方向键会跳过它             |

## 事件

| 事件                | 参数     | 说明               |
| ------------------- | -------- | ------------------ |
| `update:modelValue` | `string` | 选中变化，配 `v-model` |
| `change`            | `string` | 同上，值变化时      |

## 插槽

| 插槽            | 参数                    | 说明                                     |
| --------------- | ----------------------- | ---------------------------------------- |
| `icon`          | `{ value, item }`       | 替换图标，默认渲染 `item.icon` 的文字    |
| `panel-<value>` | —                       | 对应项的面板内容，切换时用 `v-show` 保留状态 |

## 键盘与语义

整排是 `role="tablist"`，每项 `role="tab"` 且带 `aria-controls`，面板 `role="tabpanel"` 且带 `aria-labelledby`。

- `←` `→`（以及 `↑` `↓`）：换项并立即选中，跳过 `disabled` 项
- `Home` / `End`：到首项 / 末项
- roving tabindex：只有选中项是 `tabindex="0"`，整排只占一个 Tab 停靠点

焦点环走 `--lg-focus`（默认 `#3291ff`），颜色走 `--tab-bar-accent`、其次 `--lg-accent`，深色页面上换 `--lg-accent-dark`。

## 降级

- 不支持 WebGL2，或系统开启 `prefers-reduced-motion: reduce`：透镜不抬起，选中直接落位（pill 照常移动）
- `prefers-reduced-transparency` 与强制色模式下，条改用实底与粗描边，见 `glass-layer-core.ts` 的 `GLASS_CSS`
- 上下文丢失（GPU 复位、长时间切后台）：玻璃退回 CSS 外观，上下文恢复后由引擎接管重建

## 与上游的差异

本组件移植自 `bilalgursen/liquid-glass` 的 `glass-tab-bar`（v4.0.3）。形状与弹簧来自 `glass-tab-bar-motion.ts`（原文照搬），透镜的面来自 `glass-face.ts`（`glass-surface` 的非 React 部分）。三处本地适配：

- 上游的 `stretchGlass()` 不搬：本地玻璃画布挂在宿主里，跟着拉伸约 1.2%（344px 的条上 `scale = 1.0116`），差异在亚像素量级
- 上游用 `paintOptions()` 把标签按强调色重画，这里用一次性类 `lg-tab-bar--lens-paint` 接管颜色后直接拍 DOM 快照
- 上游的键盘与选中语义来自 `@ui-sdk/react/tabs`，这里按 tablist 规范自己实现（见上）
