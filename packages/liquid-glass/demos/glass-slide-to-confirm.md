# GlassSlideToConfirm

## 功能描述

必须滑动才能确认的动作按钮。拇指静止时是这套组件自己的清透玻璃（`hybrid` 面），按住拖动时变成一枚更清的镜片、被速度拉成水滴形，身后拖出填充与标签的另一份拷贝，整条轨道像薄膜一样在它周围鼓起。

- 空闲：拇指停在起点，轨道里写着指令，一道光带反复掠过（`shimmer`）；
- 拖动：镜片弯折它经过的填充与标签，图标取填充的文字色，填充的尾巴落后约 90ms，两者之间拉出一条随距离变细的桥；
- 执行中：拇指到末端后玻璃转成白色、轨道向左收进拇指，镂空处换成旋转的加载图标，`pendingLabel` 随轨道左缘离开；
- 成功：白玻璃染上填充色，箭头的三段笔画弯成对勾，拇指膨胀一下，同时按「按下」的方式点亮一次，光向四外晕出一圈；
- 失败：轨道重新打开，拇指飞回起点并压扁落地，指令换成 `errorLabel`，直到下一次滑动。

没有 WebGL2 或开启减弱动效时，拇指退化为跟随手指的普通白色圆盘，行为一致。

<demo vue="./glass-slide-to-confirm.vue" title="GlassSlideToConfirm" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassSlideToConfirm } from '@oiij/liquid-glass'

async function send() {
  await fetch('/api/transfer', { method: 'POST' })
}
</script>

<template>
  <GlassSlideToConfirm
    label="滑动以发送 £240"
    :action="send"
    pending-label="发送中"
    success-label="已发送"
    :reset-after="2000"
  />
</template>
```

`action` 返回 Promise 时保持 `pending` 直到它 settle；抛错或 reject 会先让拇指弹回、换用 `errorLabel`，再触发 `error` 事件。

## 手势与键盘

| 操作           | 结果                                 |
| -------------- | ------------------------------------ |
| 拖动拇指       | 跟手移动；越过起点只靠上去，不会越界 |
| 松手           | 走过 `threshold` 即确认；未到则弹回  |
| 甩一下         | 松手时速度够快且已过半，同样确认     |
| 拖到末端       | 不需要松手，立即确认                 |
| `→` / `↑`      | 前进 10%                             |
| `←` / `↓`      | 后退 10%                             |
| `PageUp`       | 前进 20%                             |
| `PageDown`     | 后退 20%                             |
| `Home` / `End` | 回到起点 / 直接确认                  |
| 长按空格或回车 | 0.9 秒内滑到末端并确认               |

组件带 `role="slider"` 与 `role="status"` 的状态播报，键盘与读屏都能用。

- `aria-valuenow` 是「滑动被送到了哪儿」：一次按键的一步、末端 `100`、或者又回到 `0`，不是每一像素的位置；
- 每一帧拇指的真实位置（百分比）写在根元素的 `data-glass-value` 上，`pullPage` 读它让页面倾身；
- 动作在跑或已确认时保留焦点、`aria-readonly`，而不是 `aria-disabled`：控件还在，只是暂时不接受输入；
- 成功不只靠颜色：箭头变成对勾，`successLabel` 同时写出来；
- 触屏上控件上方的纵向滚动照常可用（`touch-action: pan-y`）。

## 拇指是哪套玻璃

拇指静止时用它所在环境的表面（`useGlassSurface(undefined, DEFAULT_SURFACE)`）：

| 环境                                   | 拇指静止时                    |
| -------------------------------------- | ----------------------------- |
| 没套 provider（默认）                  | `hybrid`：清透；浅色页边缘随指针发亮 |
| `<GlassSurfaceProvider surface="frosted">` | 白色磨砂，图标不用按下就看得清 |
| `<GlassSurfaceProvider surface="liquid">`  | 白色，与「动作正在跑」时一样  |

按住时它总是让位给镜片（清透、随速度拉伸）；动作一开跑，玻璃沿 24 的阻尼弹簧转成白色，成功时再染上填充色。没有 WebGL2 时这一层就是普通的白圆盘。

暗色页上这层 `hybrid` 面不自带光：`faceOf` 给它 `kitLight: 0.6`、`hairline: 0`，光与边线都由引擎按 `liquid` 的那套代码画（与上游一致）。这一点很关键——面自己打光时，88px 的拇指会被照成一整块亮色，看不出玻璃。

## Props

| 属性            | 类型                           | 默认值  | 说明                                              |
| --------------- | ------------------------------ | ------- | ------------------------------------------------- |
| `label`         | `string`                       | -       | 轨道里的指令，同时作为滑块的可访问名称            |
| `action`        | `() => unknown`                | -       | 到达末端后执行的动作，返回 Promise 时保持 pending |
| `pendingLabel`  | `string`                       | -       | 执行中随轨道收进、出现在拇指左侧的文字            |
| `successLabel`  | `string`                       | -       | 成功后写在拇指左侧的文字                          |
| `errorLabel`    | `string`                       | -       | 失败后替换指令，直到下一次滑动                    |
| `threshold`     | `number`                       | `0.9`   | 松手时需走过的比例；到末端本身不需要松手          |
| `resetAfter`    | `number`                       | `0`     | 成功后多少毫秒轨道重新打开，`0` 表示保持确认态    |
| `hint`          | `boolean`                      | `true`  | 被触碰前每 4.2 秒轻推拇指一次                     |
| `shimmer`       | `boolean`                      | `true`  | 标签变暗并有一道光带反复掠过                      |
| `size`          | `'sm' \| 'md' \| 'lg' \| 'xl'` | `md`    | 尺寸                                              |
| `fillClassName` | `string`                       | -       | 覆盖填充色的类，如 `bg-rose-500 text-white`       |
| `fill`          | `boolean`                      | `true`  | `false` 时轨道不留填充，拇指后面不拖颜色          |
| `mirror`        | `boolean`                      | `false` | 按住时拇指边缘映出轨道周围的页面                  |
| `sweep`         | `boolean \| GlassSlideSweep`   | `false` | 确认时整页转场；`true` 用默认设置，或给出具体参数 |
| `disabled`      | `boolean`                      | `false` | 禁用                                              |

## Slots

| 插槽   | 说明                             |
| ------ | -------------------------------- |
| `icon` | 拇指空闲时的图标，默认是一个箭头 |

## Events

| 事件    | 参数               | 说明                                    |
| ------- | ------------------ | --------------------------------------- |
| `error` | `(error: unknown)` | 动作抛错或 Promise reject，拇指弹回起点 |

## 类型定义

```ts
type GlassSlideSize = 'sm' | 'md' | 'lg' | 'xl'
type GlassSlideState = 'idle' | 'pending' | 'success'

type GlassSlideSweep = {
  /** 随波浪翻过页面：返回或 resolve 时新页面必须已就位 */
  change?: () => unknown
  /** 波浪从哪来，默认 `SWEEP.from` */
  from?: SweepFrom
  /** 四种自定义颜色（从尾部到前缘），`null` 用内置调色板 */
  colors?: readonly string[] | null
  /** 只对这一枚滑块生效的 `SWEEP` 数字 */
  tune?: Partial<typeof SWEEP>
}
```

## 整页转场

「滑动以发送」这类确认往往就是一次翻页。加上 `sweep` 后：拖动的过程里页面已经朝波浪来的方向倾身，确认后波浪从拇指下方开出来，新页面在它背后出现。

```vue
<GlassSlideToConfirm
  label="滑动以发送 £240"
  :action="send"
  :sweep="{ change: () => router.push('/sent'), from: 'center' }"
  pending-label="发送中"
  success-label="已发送"
/>
```

- `change` 在 View Transitions 回调里执行，返回或 resolve 时新页面必须已就位（滑块在此之前已刷新一次）；
- `from` 决定波浪从哪来：`top` / `bottom` / `left` / `right` 是屏幕的边，`center` 是从拇指的圆盘下面开出的光环；
- `colors` 给四种自定义颜色（从尾部到前缘），`tune` 覆盖任意 `SWEEP` 数字；
- 条件不满足（减弱动效、页面隐藏、没有 View Transitions 或 WebGL2、已有一次转场在播）时退回普通行为：确认照常，页面不倾身也不翻页；
- 动作失败时页面自己松开，滑块弹回并换成 `errorLabel`。

倾身由组件内部的 `pullPage` 接上，不需要手动调用。给别的自定义滑杆接转场时，才需要自己来：

```ts
import { pullPage, sweepFrom, sweepPage } from '@oiij/liquid-glass'

const stop = pullPage(slider) // 组件卸载时 stop()
sweepPage({ ...sweepFrom(slider), work: send(), change: () => router.push('/sent') })
```

## 与上游的差异

交互、弹簧、光学数字与状态机与上游一致：拇指静止的表面（`rests` + `hybrid` 面）、按住时的镜片、动作开始后转白、成功时染上填充色、`share` 随清透程度收缩、暗页上静止玻璃的图标转白（`data-glass-tone`），都按上游的公式走。

差异只在 API 与几处实现取舍：

- 上游用 `children` 传指令、`onConfirm` / `onConfirmError` 回调；这里按包内约定改为 `label` 属性与 `action` + `error` 事件；
- 填充色的默认值从 Tailwind 类改为 CSS 变量 `--lg-slide-fill` / `--lg-slide-fill-ink`，不依赖 UnoCSS 也能正常显示，传入 `fillClassName` 仍可覆盖；
- 上游的值由 UI SDK 的 Slider 托管，这里自己实现 `role="slider"` 与键盘（`→`/`←` 10%、`PageUp`/`PageDown` 20%、`Home`/`End`、长按空格或回车 0.9 秒滑到底），并按上游口径把「每一帧的位置」与「送到的值」分成 `data-glass-value` 与 `aria-valuenow` 两个；
- 额外提供 `sweep`：确认时整页转场（上游没有这一项）。

成功的那一下光晕（`light(view, { press: true, brief: true })`）与画布为它多留的 72px（动作一开始就扩出来）都照上游做，因此成功瞬间光会越过拇指、在它周围晕开一圈。
