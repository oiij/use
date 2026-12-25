# UseAoraBot

## 功能描述

**UseAoraBot** 是 [Aora Bot](https://github.com/sam70361/aora-bot) 的 Vue 封装，包含一个组合式函数 `useAoraBot` 与一个组件 `AoraBot`。

Aora Bot 的角色完全由代码绘制，不依赖精灵图与 Lottie：每个表情由弹簧驱动过渡，每一帧由 `requestAnimationFrame` 写入 SVG。核心引擎 `@aora-bot/engine` 不依赖 React，因此 Vue 层只负责宿主生命周期、选项同步与样式注入。

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/aora-bot @aora-bot/engine

# 使用 npm
npm install @oiij/aora-bot @aora-bot/engine

# 使用 yarn
yarn add @oiij/aora-bot @aora-bot/engine
```

## 依赖

- `vue`: ^3.5.0
- `@aora-bot/engine`: ^0.3.0

## 基本使用

<demo vue="./use-aora-bot.vue" title="UseAoraBot" />

示例按「组件状态与动作 → 形状 / 颜色 / 脸型 → 画风系列与变体 → 尺寸 / 暂停 / 强调 → HUD → 墨色 → 指针与视线 → 共享外观 → 组合式函数」排布，覆盖 `AoraBot` 的全部 props、实例方法与 `useAoraBot` 的选项和返回值；组合式函数那一节的按钮会实时改 ref 选项，可以直接看到增量同步的结果。

## 组件

```vue
<script setup lang="ts">
import { AoraBot } from '@oiij/aora-bot'
</script>

<template>
  <AoraBot preset="mochi" state="happy" :size-px="96" />
</template>
```

### 共享外观默认值

`AoraBotAppearanceProvider` 为子树提供 `styleId`、`variant`、`styleOptions`、`face`、`nose`、`lineWeight` 的默认值，避免逐个角色重复传递。角色自身 props 优先级最高；内层 Provider 未设置的字段会继承外层。

```vue
<script setup lang="ts">
import { AoraBot, AoraBotAppearanceProvider } from '@oiij/aora-bot'
</script>

<template>
  <AoraBotAppearanceProvider style-id="pixel" face="line" :line-weight="1.1">
    <AoraBot preset="mochi" state="happy" :size-px="64" />
    <AoraBot preset="dot" state="thinking" :size-px="64" />
  </AoraBotAppearanceProvider>
</template>
```

也可以通过 `useAoraBotAppearance()` 读取当前子树生效的外观默认值。

### Props

| 属性            | 类型                               | 默认值   | 说明                                             |
| --------------- | ---------------------------------- | -------- | ------------------------------------------------ |
| `preset`        | `CastId`                           | -        | 预置角色，未指定的形状、颜色、脸型、鼻子由它补齐 |
| `shape`         | `ShapeId`                          | `dot`    | 身体形状                                         |
| `color`         | `ColorId`                          | `black`  | 调色板颜色                                       |
| `emotionId`     | `EmotionId`                        | -        | 情绪协议 id，未指定 `state` 时自动转换           |
| `state`         | `CharacterState`                   | `idle`   | 动画状态，优先级高于 `emotionId`                 |
| `face`          | `FaceStyle`                        | `cute`   | 脸型                                             |
| `nose`          | `NoseId \| null`                   | -        | 线条脸的鼻子，`null` 表示不绘制                  |
| `styleId`       | `StyleId`                          | `vector` | 画风系列：`vector`、`pixel`、`kaomoji`、`ascii`  |
| `variant`       | `StyleVariant`                     | 系列默认 | 画风变体，例如 `outline`、`dot`、`bubble`        |
| `styleOptions`  | `Record<string, unknown>`          | -        | 画风参数，由引擎合并并裁剪到合法范围             |
| `faceTune`      | `Partial<FaceTune>`                | -        | 五官拟合参数                                     |
| `poseHome`      | `Partial<PoseHome>`                | -        | 静止时的基础姿态                                 |
| `sizePx`        | `number`                           | `32`     | 渲染尺寸（像素）                                 |
| `sizeCss`       | `string \| number`                 | -        | 任意 CSS 长度，优先级高于 `sizePx`               |
| `paused`        | `boolean`                          | `false`  | 冻结当前帧                                       |
| `emphasis`      | `boolean`                          | `false`  | 放大并聚拢眼睛，常用于 hover                     |
| `gazeTarget`    | `{ x: number, y: number } \| null` | `null`   | 眼睛看向的点，分量范围 `[-1, 1]`                 |
| `followPointer` | `boolean`                          | `false`  | 自动跟随指针（全页面共享一个监听器）             |
| `hud`           | `HudSpec \| null`                  | `null`   | 角色外圈的进度、计时、波形等表盘                 |
| `ink`           | `InkPaint \| null`                 | `null`   | 覆盖身体墨色，支持纯色与渐变                     |
| `lineWeight`    | `number`                           | -        | 线条权重，范围 `0.8 ~ 1.25`                      |
| `autoPause`     | `boolean \| AutoPauseOptions`      | `false`  | 离屏、页面隐藏或减少动态时暂停，仅挂载时读取     |
| `antics`        | `boolean`                          | `false`  | 空闲时偶尔自动跳跃或旋转                         |

`autoPause`、`reducedMotion`、`seed`、`sourceId` 仅在挂载时生效，其余选项运行中修改会增量同步到引擎。

角色用到的主题形状、预置、画风或颜色会自动通过 `loadThemes` 加载；加载期间保持宿主尺寸且暂不渲染，完成后自动挂载。样式层（tokens、`color-scheme` 明暗切换、徽标强调色与角色基础布局）由 `@oiij/css-render` 自动注入，无需额外引入 CSS 文件。

### 事件

| 事件     | 参数                                         | 说明                           |
| -------- | -------------------------------------------- | ------------------------------ |
| `settle` | `(from: CharacterState, to: CharacterState)` | 有限状态自然结束并回到下一状态 |

### 实例方法

通过模板引用获取 `AoraBotInstance`：

```vue
<script setup lang="ts">
import type { AoraBotInstance } from '@oiij/aora-bot'
import { AoraBot } from '@oiij/aora-bot'
import { ref } from 'vue'

const bot = ref<AoraBotInstance | null>(null)

function celebrate() {
  bot.value?.spin(2)
  bot.value?.burst(24)
}
</script>

<template>
  <AoraBot ref="bot" preset="mochi" state="celebrate" />
</template>
```

| 方法                | 说明                       |
| ------------------- | -------------------------- |
| `spin(turns?)`      | 让身体旋转指定圈数，默认 1 |
| `bounce(strength?)` | 跳跃一次，默认强度 1       |
| `burst(count?)`     | 撒出彩纸，默认 16 片       |
| `pause()`           | 暂停动画，保留当前帧       |
| `resume()`          | 恢复动画                   |
| `settle()`          | 立即结束所有过渡并重绘     |

## 组合式函数

`useAoraBot(host, options?)` 接收一个宿主元素引用，返回与组件实例相同的能力。

```vue
<script setup lang="ts">
import { useAoraBot } from '@oiij/aora-bot'
import { useTemplateRef } from 'vue'

const host = useTemplateRef<HTMLSpanElement>('host')

const { style, state, ready, spin, bounce, burst } = useAoraBot(host, {
  preset: 'dot',
  state: 'thinking',
  sizePx: 72,
  followPointer: true,
})
</script>

<template>
  <span ref="host" :style="style" @click="burst()" />
</template>
```

`style` 已包含尺寸、`--aora-fg` 墨色变量与 `--aora-leaf` 叶子颜色，直接绑定到宿主元素即可。

### 返回值

| 属性          | 类型                                           | 说明                             |
| ------------- | ---------------------------------------------- | -------------------------------- |
| `controller`  | `ShallowRef<CharacterController \| undefined>` | 引擎控制器，挂载前为 `undefined` |
| `ready`       | `ComputedRef<boolean>`                         | 是否已挂载完成                   |
| `themesReady` | `ComputedRef<boolean>`                         | 所需主题是否已加载完成           |
| `element`     | `ComputedRef<SVGSVGElement \| undefined>`      | 引擎生成的 SVG 根元素            |
| `state`       | `ComputedRef<CharacterState>`                  | 当前动画状态                     |
| `style`       | `ComputedRef<CSSProperties>`                   | 宿主元素样式                     |
| `spin`        | `(turns?: number) => void`                     | 旋转                             |
| `bounce`      | `(strength?: number) => void`                  | 跳跃                             |
| `burst`       | `(count?: number) => void`                     | 撒彩纸                           |
| `pause`       | `() => void`                                   | 暂停                             |
| `resume`      | `() => void`                                   | 恢复                             |
| `settle`      | `() => void`                                   | 立即结束过渡并重绘               |

选项支持普通对象、`ref`、`reactive` 或 getter。运行中修改选项会按字段增量调用引擎的 `update`，不会重建角色。

`followPointer` 开启后，同一页面上的所有角色共用一个 `pointermove` 监听器：Vue 层只记录指针的 viewport 坐标并写入引擎的 `followTarget`，换算成视线的部分由引擎按自身 bbox 每帧完成，因此滚动、缩放或元素尺寸变化都不需要重新注册监听。开启期间以指针为准，显式传入的 `followTarget` 会被忽略。
