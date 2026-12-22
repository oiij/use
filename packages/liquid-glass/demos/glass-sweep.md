# GlassSweep

## 功能描述

整页转场：页面先朝波浪来的方向倾身，等待的动作结束后，一道彩色波浪横过屏幕、沿途弯曲并模糊旧页面，新页面在它背后出现。

它不是页面切换动画，而是「一个瞬间」——适合登录、提交、跳转这类关键操作，用一次即可，不要给每个链接都加。下面的示例用**切换主题**来演示：点击后页面倾身，波浪横过，翻过之后亮色已经变成暗色。

<demo vue="./glass-sweep.vue" title="GlassSweep" />

## 单独使用

`sweepPage` 与 `sweepFrom` 是独立导出的，不依赖任何组件：

```ts
import { sweepFrom, sweepPage } from '@oiij/liquid-glass'

const button = document.querySelector('#toggle-theme') as HTMLElement

const played = sweepPage({
  // 倾身朝向的点、被按下的控件、倾身范围等，通常由 sweepFrom 一次给全
  ...sweepFrom(button, 'center'),
  // 页面等待的事情：请求、加载路由……等待期间页面持续倾身
  work: saveTheme(),
  // 翻页动作，在 View Transitions 回调里执行（最多等 200ms）
  change: () => applyTheme(),
})

// false：本次什么都没播，change 也没有执行，需要自己完成切换
if (!played)
  applyTheme()
```

没有具体控件时，可以直接给视口坐标：

```ts
sweepPage({
  at: { x: innerWidth / 2, y: innerHeight },
  from: 'bottom',
  work: Promise.resolve(),
  change: () => toggleDark(),
})
```

只想看波浪、不改变页面时，`change` 传空函数即可（它仍是必填项）。

## API

### `sweepPage(options)`

播放一次整页转场，返回是否真的播放。

| 参数     | 类型                        | 说明                                                                                                   |
| -------- | --------------------------- | ------------------------------------------------------------------------------------------------------ |
| `at`     | `{ x: number, y: number }`  | 必填，倾身朝向的视口坐标（CSS px）                                                                     |
| `work`   | `Promise<unknown>`          | 必填，页面等待的事情；最短也等 `SWEEP.gather`，保证倾身可见                                            |
| `change` | `() => unknown`             | 必填，翻页动作；在转场中执行，返回值最多等 200ms                                                       |
| `from`   | `SweepFrom`                 | `'top' \| 'bottom' \| 'left' \| 'right' \| 'center'`，默认 `SWEEP.from`；`center` 是从 `at` 扩散的光环 |
| `keep`   | `Element`                   | 被按下的控件，倾身期间对它设 `inert`                                                                   |
| `under`  | `Element \| null`           | 光环从哪个元素底下穿出，默认 `keep`；透明玻璃控件传 `null`                                             |
| `span`   | `number`                    | 倾身范围（CSS px），默认屏幕较短边                                                                     |
| `above`  | `number`                    | 倾身不越过的上边界（CSS px），用于固定导航栏                                                           |
| `colors` | `readonly string[] \| null` | 自定义四色（深→浅），覆盖 `SWEEP.colors`                                                               |
| `tune`   | `Partial<typeof SWEEP>`     | 只对本次生效的时长等数字覆盖                                                                           |

### `sweepFrom(control, from?)`

以某个控件为基准，算出 `sweepPage` 需要的 `at` / `keep` / `under` / `span` / `above` / `from`，可直接展开。`from` 默认 `SWEEP.from`。

### `warmSweep(control?, from?)`

在页面空闲时提前准备好倾身上下文、着色器与首帧快照，避免首次点击边播边建造成卡顿。返回停止预热的函数。

```ts
onMounted(() => {
  stopWarm = warmSweep(button, 'center')
})
onBeforeUnmount(() => stopWarm())
```

### `pullPage(slider, from?)`

让页面随滑杆被拉动而倾身，随后调用 `sweepPage` 会从滑杆停下的位置继续，而不是从平的页面重新开始。返回停止监听的函数。

### `SWEEP` / `SWEEP_CSS`

- `SWEEP`：整份默认数字（`look`、`from`、`colors`、`gather` / `snap` / `run`、`warm`、`drag`），可直接改全局默认；
- `SWEEP_CSS`：转场所需样式，首次播放会自动注入；需要随 SSR 输出预置时手动插入。

## 行为说明

- 以下情况 `sweepPage` 返回 `false` 且不调用 `change`：开启 `prefers-reduced-motion: reduce`、浏览器缺少 View Transitions 或 WebGL2、页面处于隐藏状态、已有一场转场正在播放。
- 缺少 WebGL2 时会用 `band` 色带降级，API 不变；完全不支持 View Transitions 时才整体跳过。
- 被 `keep` 的控件在倾身期间为 `inert`，不会误触；用 `data-sweep-keep` 可以把 `keep` 提升到最近的容器。
- 固定元素可用 `data-sweep-above` 标出，倾身不会越过它的底边。
- 透明玻璃控件请传 `under: null`，否则波浪里会留出一块页面颜色的洞。
