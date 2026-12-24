# GlassActionButton

## 功能描述

用于一个异步动作的玻璃按钮。右侧的箭头是一枚独立的玻璃液滴：按下时液滴并入按钮主体，动作执行期间在原位换成旋转的加载图标，成功后仍保持合并，对勾自绘出现、玻璃膨胀一次并带标签一起拉伸。

- 空闲：箭头作为液滴浮在右端；
- 执行中：液滴并入主体，箭头位置显示加载图标；
- 成功：保持合并，对勾画出，玻璃膨胀后回落；
- 失败：液滴重新分离，标签换成错误文案，直到下次点击。

字符串标签逐字从模糊中浮出；带结构的标签整体升起入场。

<demo vue="./glass-action-button.vue" title="GlassActionButton" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassActionButton } from '@oiij/liquid-glass'

async function deploy() {
  await fetch('/api/deploy', { method: 'POST' })
}
</script>

<template>
  <GlassActionButton :action="deploy" pending-label="部署中" success-label="已部署">
    部署
  </GlassActionButton>
</template>
```

`action` 返回 Promise 时，按钮保持 `pending` 直到它 settle；同步抛错与 Promise reject 都会进入失败态并触发 `error` 事件。

## 状态流转

| 状态      | 液滴 | 图标     | 标签                             |
| --------- | ---- | -------- | -------------------------------- |
| `idle`    | 分离 | 箭头     | 默认插槽 / `errorLabel` 之后     |
| `pending` | 合并 | 加载旋转 | `pendingLabel`，缺省沿用空闲标签 |
| `success` | 合并 | 对勾自绘 | `successLabel`，缺省沿用空闲标签 |

失败后回到 `idle`，但标签替换为 `errorLabel`，直到下一次点击。

## 整页转场

对「支付、登录、发布」这类会把整页翻过去的动作，用 `sweep` 接上波浪转场：动作执行期间页面向波浪来的方向倾身，动作成功后按钮落地，同时一道彩色波浪横过屏幕，新页面在它背后出现。

```vue
<script setup lang="ts">
import { GlassActionButton } from '@oiij/liquid-glass'
import { useRouter } from 'vue-router'

const router = useRouter()

async function publish() {
  await fetch('/api/publish', { method: 'POST' })
}
</script>

<template>
  <GlassActionButton
    :action="publish"
    :sweep="{ change: () => router.push('/published'), from: 'center' }"
    pending-label="发布中"
    success-label="已发布"
  >
    发布
  </GlassActionButton>
</template>
```

- `change` 在 View Transitions 回调里执行，返回或 resolve 时新页面必须已经就位（按钮已在此前刷新一次）；
- `from` 决定波浪从哪来：`top` / `bottom` / `left` / `right` 是屏幕的边，`center` 是从按钮里开出的光环；
- `colors` 给四种自定义颜色（从尾部到前缘），`tune` 覆盖任意 `SWEEP` 数字；
- 条件不满足（减弱动效、页面隐藏、没有 View Transitions 或 WebGL2、已有一次转场在播）时按钮退回原来的行为：动作成功后直接落地，不做转场；
- 动作失败时页面自己回位，按钮进入失败态并触发 `error`。

清透玻璃（`material="clear"`）会让光环像穿过页面一样穿过按钮；着色玻璃则保持自己在波浪之上。

## Props

| 属性           | 类型                              | 默认值   | 说明                                                   |
| -------------- | --------------------------------- | -------- | ------------------------------------------------------ |
| `action`       | `() => unknown`                   | -        | 点击后执行的动作，返回 Promise 时保持 pending 直到结束 |
| `material`     | `'clear' \| 'tinted'`             | `clear`  | 玻璃外观。`tinted` 从宿主自身的 CSS 背景取色           |
| `size`         | `'sm' \| 'md' \| 'lg'`            | `md`     | 按钮尺寸                                               |
| `tint`         | `number`                          | -        | 清透玻璃的底色覆盖程度（0–1）                          |
| `pendingLabel` | `VNodeChild`                      | -        | 执行中的标签，缺省沿用空闲标签                         |
| `successLabel` | `VNodeChild`                      | -        | 成功后的标签，缺省沿用空闲标签                         |
| `errorLabel`   | `VNodeChild`                      | -        | 失败后的标签，直到下次点击                             |
| `resetAfter`   | `number`                          | `0`      | 成功后多少毫秒回到空闲，`0` 表示保持成功态             |
| `resetKey`     | `unknown`                         | -        | 改变该值立即回到空闲，并丢弃进行中动作的结果           |
| `sweep`        | `boolean \| GlassActionSweep`     | `false`  | 成功时整页转场；`true` 用默认设置，或给出具体参数      |
| `disabled`     | `boolean`                         | `false`  | 禁用                                                   |
| `type`         | `'button' \| 'submit' \| 'reset'` | `button` | 按钮类型                                               |
| `surface` | `'frosted' \| 'hybrid' \| 'clear'` | - | 用哪套玻璃；不写是本引擎的清透玻璃（`liquid`） |

## Slots

| 插槽      | 说明                     |
| --------- | ------------------------ |
| `default` | 空闲状态的标签           |
| `icon`    | 液滴中的图标，默认是箭头 |

## Events

| 事件    | 参数               | 说明                      |
| ------- | ------------------ | ------------------------- |
| `error` | `(error: unknown)` | 动作抛错或 Promise reject |

```vue
<GlassActionButton :action="submit" error-label="提交失败，再试一次" @error="onError">
  提交
</GlassActionButton>
```

## 类型定义

```ts
type GlassActionState = 'idle' | 'pending' | 'success'
type GlassActionButtonSize = 'sm' | 'md' | 'lg'

type GlassActionSweep = {
  /** 随波浪翻过页面：返回或 resolve 时新页面必须已就位 */
  change?: () => unknown
  /** 波浪从哪来，默认 `SWEEP.from` */
  from?: SweepFrom
  /** 四种自定义颜色（从尾部到前缘），`null` 用内置调色板 */
  colors?: readonly string[] | null
  /** 只对这一枚按钮生效的 `SWEEP` 数字 */
  tune?: Partial<typeof SWEEP>
}
```

## 样式

默认是胶囊形；传入任意 `rounded-*` 类会替换默认圆角。`class` 与 `style` 都会合并到根元素，`tinted` 模式的通透程度由背景色的透明度决定：

```vue
<GlassActionButton material="tinted" class="bg-sky-500/60 text-white">
  着色玻璃
</GlassActionButton>
```

## 与上游的差异

`action`、`pendingLabel`、`successLabel`、`errorLabel`、`resetAfter`、`resetKey`、`sweep` 的行为与上游一致。上游在 `change` 里用 `flushSync` 同步刷新 DOM，这里改用 `await nextTick()`：View Transitions 只等 200ms，一个 tick 的延迟在预算之内。

带动画的整页转场子系统（`sweepPage` / `sweepFrom` / `warmSweep` / `SWEEP`）已作为公共 API 导出，见 [Liquid Glass](./liquid-glass.md) 的「整页转场」；上游拖拽式的 `pullPage` 与配套的 `GlassSlideToConfirm` 尚未移植。
