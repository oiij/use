# GlassSurface 表面

一块玻璃长什么样，由「表面」决定。默认是 `liquid`——这套组件本来的清透玻璃：折射背后的页面、弯边、一圈边光。另外三套是它上面再铺一层面：

| 表面 | 背后 | 边光 | 适合 |
| --- | --- | --- | --- |
| `liquid` | 清透、折射 | 有 | 默认。卡片、按钮、透镜 |
| `frosted` | 磨砂、提亮 | 一道细线 | 需要读字的浮层、弹窗 |
| `hybrid` | 磨砂 | 随指针走 | 浮在页面上的控件、标签栏 |
| `clear` | 不磨砂 | 有 | 只想留弯边与边光 |

表面只在 `material: 'clear'` 时生效：`tinted` 画的是宿主自己的 CSS 底色，再盖一层面会和它打架。

<demo vue="./glass-surface.vue" title="四套表面" />

## 怎么指定

单个组件传 `surface`：

```vue
<GlassCard surface="frosted" :tintAmount="0.7" />
<GlassButton surface="hybrid">继续</GlassButton>
```

一片区域一起改，用 `provideGlassSurface`，里面的玻璃都跟着走（自己传了 `surface` 的照自己的）：

```vue
<script setup lang="ts">
import { provideGlassSurface } from '@oiij/liquid-glass'

provideGlassSurface('frosted')
</script>
```

## Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `surface` | `'liquid' \| 'frosted' \| 'hybrid' \| 'clear'` | `'liquid'` | 用哪套玻璃 |
| `darkSurface` | `'liquid' \| 'frosted' \| 'hybrid' \| 'clear'` | 同 `surface` | 深色页上换成这套 |
| `look` | `GlassLook` | — | `frosted` 与 `clear` 的微调 |
| `floating` | `boolean` | `false` | 浮在页面之上：投影更深 |

`darkSurface` 与 `floating` 在 `GlassLayer` 上直接可用。直接画玻璃的组件都吃 `surface`：`GlassButton`、`GlassButtonGroup`、`GlassCard`、`GlassDialog`、`GlassInput`、`GlassSearch`、`GlassTabBar`、`GlassToast`；其中 `GlassCard` 不单独收 `look`（与上游一致：磨砂与清透玻璃的 `amount` / `color` / `adaptive` 由 `tintAmount` / `tintColor` / `adaptive` 给），`GlassTabBar` 另外吃 `floating`。

### GlassLook

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `amount` | `number` | `0.5` | 磨砂程度，0.5 是本来的样子；越大越白越糊 |
| `color` | `string` | — | 染色，任意 CSS 颜色；玻璃会保留一部分背后的明暗 |
| `adaptive` | `boolean` | `false` | 跟着背后的画面调玻璃：读到背后偏暗/偏杂就自己加实度、换字色，最多每 160ms 一次 |

## 导出的常量

| 名字 | 说明 |
| --- | --- |
| `DEFAULT_SURFACE` | `'hybrid'`，上游的默认值；本包的默认仍是 `liquid` |
| `provideGlassSurface` | 给一片区域定表面 |
| `useGlassSurface` | 读当前表面（自己传的 > 外层 > `'liquid'`） |

## 与上游的差别

- 上游组件的默认表面是 `hybrid`（磨砂）；本包保持 `liquid`，不改变已有页面的外观，要磨砂请显式传 `surface="hybrid"`。
- `look.adaptive` 在本包改的是表面层：`GlassLayer` 用同一次背板取样（也就是写 `--lg-on-glass` 的那次）喂给 `createAdapting`，玻璃按读数调 `frost/dim/lift/gain/curve/saturation/shadow`。`GlassCard` 的 `adaptive` 属性是另一条路——它只改卡片自己的 CSS 底色（`--glass-card-tint`），两者可以各自独立开启。
- 上游 `optics.frame`（没有面时把边勾成一条线）与 `optics.overText`（背后有字时加实度）都已接通，默认都关，需要时在 `optics` 里显式打开。
- 引擎靠第一个有 `background-color` 的祖先判断「玻璃坐在什么颜色上」。渐变或背景图铺的容器通常没有这个值，会一路穿到页面底色（深色渐变页上玻璃外圈会被按白底补齐）。这类容器上加一行 `--lg-surface: <实际底色>` 就能纠正。
- 白磨砂在浅色页上亮到接近纯白，指针边光没有余量可加，`hybrid` 的「随指针走」看不出来。本包把背光的那一侧压暗，方向才读得出来。
- 暗色页上的 `hybrid` 面不自带光：`faceOf` 给它 `kitLight: 0.6`、`hairline: 0`，光与边线交给引擎按 `liquid` 的代码画（与上游一致）。此前这两项漏掉，面会自己打一圈强光，暗色页上的小控件（例如滑块的拇指）整体被照成一块亮色。
