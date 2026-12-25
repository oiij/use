# GlassTabBar

浮动标签栏。一排标签按 icon 在上、文字在下的样式排在一块胶囊玻璃里；按住就有一块透镜从选中的项里升起，左右拖动时透镜跟着走、越快越长越薄，拖过两端整条会跟着指针拉伸再弹回。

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
| `material`     | `'clear' \| 'tinted'`         | `'clear'` | 条本身是什么玻璃：清透（折射身后页面）或着色（按宿主 CSS 底色）      |
| `lens`         | `'frosted' \| 'liquid'`       | 随 `surface` | 升起的那块透镜：乳白顶光细边（默认），或清透亮边。条是 `liquid` 时随之变 `liquid` |
| `surface`      | `'frosted' \| 'hybrid' \| 'liquid'` | `'frosted'` | 条本身用哪套面（上游默认 `hybrid`）；`clear` 即 `liquid`            |
| `floating`     | `boolean`                     | `true`     | 条浮在页面之上：投影更深                                             |
| `tint`         | `number`                      | `0.7`      | 玻璃自身颜色盖住背后多少（0–1），对应上游条的 `bg-white/70`          |
| `blur`         | `number`                      | `12`       | 把背后画面糊开多少 px，对应上游条的 `backdrop-blur-md`               |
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

本组件移植自 `bilalgursen/liquid-glass` 的 `glass-tab-bar`（v4.0.3）。形状与弹簧来自 `glass-tab-bar-motion.ts`（原文照搬），透镜的面来自 `glass-face.ts`（`glass-surface` 的非 React 部分）。行为与上游一致：

- 按住即抬透镜（`up` 一离开 0 就显形），不需要拖动；`up` 到 0.25 时透镜完全接管标签，标签随之隐去
- 拖出两端，宿主被 `scale` 拉长时玻璃自己不跟着变形（`stretchGlass()`），所以两端仍是圆角、透镜弯折的也是真正被拉长后的画面
- 整排关掉按下的指针光（`optics.pointerLight: false`）：条太长，整条点亮会在暗底上泛白，光的回应交给透镜与 `flash`
- 条本身是磨砂面（`surface: 'frosted'`），用 `tint: 0.7` 与 `blur: 12` 复刻上游的 `bg-white/70` + `backdrop-blur-md`：不这么做、改用 `material: 'tinted'` 照抄宿主 CSS 底色时，宿主底色被玻璃层清掉，条会画成一块比背景暗 40 的灰底，看起来像条上压了一层暗

两处本地适配：

- 上游用 `paintOptions()` 把标签按强调色重画，这里用一次性类 `lg-tab-bar--lens-paint` 接管颜色后直接拍 DOM 快照
- 上游的键盘与选中语义来自 `@ui-sdk/react/tabs`，这里按 tablist 规范自己实现（见上）

透镜里那块底和条一样白，靠的是上游同一条规矩：**任何 `getComputedStyle` 里背景色可见的元素都画进 `back`，不进 `front`**。`takeLabels()` 拍快照时先把条内所有可见底色的后代按各自圆角矩形收进一张 tint 图，再把它们的 `background-color` 临时抹成透明后拍标签层，tint 图随后垫在透镜的背景之上。于是选中项的胶囊底（`rgba(0,0,0,.075)`）跟字一起被放大的情况在结构上不会发生：按住当前选中项，透镜里只有条的颜色，拖开也看不到胶囊的边界。条自己的底色不算后代，仍由 `takePage()` 按条的面打底（白 / 暗色页上近黑），而不是去读外面那层壳的 `background-color`——demo 的卡片常是半透明色，摊平成实色会比条暗 20 多。
