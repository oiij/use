# @oiij/aora-bot

[![NPM version](https://img.shields.io/npm/v/@oiij/aora-bot)](https://www.npmjs.com/package/@oiij/aora-bot)
[![MIT-license](https://img.shields.io/npm/l/@oiij/aora-bot)](https://github.com/oiij/use/blob/main/packages/aora-bot/LICENSE)

## 简介

Aora Bot 的 Vue 3 封装，基于无框架依赖的 `@aora-bot/engine`，同时提供组合式函数与组件，用来渲染、控制并组合可动画的角色。

同一个 `id` 会通过确定性哈希得到稳定的形状与颜色，不需要持久化任何角色状态；服务端与客户端也会得到一致结果。

## 特点

- 单角色、群组、计数徽标与状态圆点开箱即用
- `useAoraBot` 支持 ref / getter / 普通值参数，选项按字段增量同步
- 主题按需异步加载，加载期间保持宿主尺寸
- 内置 `spin` / `bounce` / `burst` / `pause` / `resume` / `settle` 动作
- `AoraBotAppearanceProvider` 为子树提供共享外观默认值
- 样式通过 `@oiij/css-render` 自动注入，无需额外引入 CSS 文件
- 完整的 TypeScript 类型与 SSR 安全处理

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/aora-bot @aora-bot/engine @oiij/css-render

# 使用 npm
npm install @oiij/aora-bot @aora-bot/engine @oiij/css-render

# 使用 yarn
yarn add @oiij/aora-bot @aora-bot/engine @oiij/css-render
```

## 依赖

- `vue`: ^3.5.0
- `@aora-bot/engine`: ^0.3.0
- `@oiij/css-render`: workspace:^

## 快速开始

```vue
<script setup lang="ts">
import { AoraBot } from '@oiij/aora-bot'
</script>

<template>
  <AoraBot
    preset="mochi"
    state="happy"
    :size-px="96"
  />
</template>
```

## 组合式函数

`useAoraBot` 负责宿主生命周期、主题加载、样式注入与引擎同步。

```vue
<script setup lang="ts">
import { useAoraBot } from '@oiij/aora-bot'
import { useTemplateRef } from 'vue'

const host = useTemplateRef<HTMLSpanElement>('host')

const { style, ready, spin, bounce, burst, pause, resume, settle } = useAoraBot(host, {
  preset: 'mochi',
  state: 'thinking',
  sizePx: 72,
  followPointer: true,
})
</script>

<template>
  <span
    ref="host"
    :style="style"
    @click="burst()"
  />
</template>
```

返回值：

| 成员          | 类型                                           | 说明                             |
| ------------- | ---------------------------------------------- | -------------------------------- |
| `controller`  | `ShallowRef<CharacterController \| undefined>` | 引擎控制器，挂载前为 `undefined` |
| `ready`       | `ComputedRef<boolean>`                         | 角色是否已挂载完成               |
| `themesReady` | `ComputedRef<boolean>`                         | 所需主题是否已加载完成           |
| `element`     | `ComputedRef<SVGSVGElement \| undefined>`      | 引擎生成的 SVG 根元素            |
| `state`       | `ComputedRef<CharacterState>`                  | 当前动画状态                     |
| `style`       | `ComputedRef<CSSProperties>`                   | 宿主样式，含尺寸与墨色变量       |

动作：

| 方法     | 参数           | 说明                   |
| -------- | -------------- | ---------------------- |
| `spin`   | `turns = 1`    | 让身体旋转指定圈数     |
| `bounce` | `strength = 1` | 跳跃一次               |
| `burst`  | `count = 16`   | 撒出彩纸               |
| `pause`  | -              | 暂停动画，保留当前帧   |
| `resume` | -              | 恢复动画               |
| `settle` | -              | 立即结束所有过渡并重绘 |

`autoPause`、`reducedMotion`、`seed`、`sourceId` 只在挂载时读取；其余选项变更会增量同步到引擎，不会重建角色。

## 角色组件

### Character

按 `pictureUrl`、群组成员、单角色的顺序选择表现；单角色默认动画，也可以通过 `still` 输出静态图。

```vue
<script setup lang="ts">
import { Character } from '@oiij/aora-bot'
</script>

<template>
  <Character
    :agent="{ id: 'user-1', name: 'Ada', preset: 'mochi' }"
    size="lg"
    halo
    :badge="{ value: 12 }"
  />
</template>
```

常用属性：

| 属性              | 类型                                   | 默认值  | 说明                         |
| ----------------- | -------------------------------------- | ------- | ---------------------------- |
| `agent`           | `AgentLike`                            | -       | 角色描述，必填               |
| `size`            | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `md`    | 16 / 24 / 32 / 40 / 80px     |
| `sizePx`          | `number`                               | -       | 精确像素尺寸，优先于 `size`  |
| `fillPx`          | `number`                               | -       | 圆形内角色尺寸               |
| `state`           | `CharacterState`                       | `idle`  | 动画状态                     |
| `emotionId`       | `EmotionId`                            | -       | 情绪协议 id，`state` 优先    |
| `isMorphingShape` | `boolean`                              | `false` | 形变期间保持上一个稳定状态   |
| `still`           | `boolean`                              | `false` | 输出静态 SVG                 |
| `halo`            | `boolean`                              | `false` | 角色背后的颜色光晕           |
| `badge`           | `BadgeProps`                           | -       | 右上角角标，自动渲染 `Badge` |

### CharacterGroup

重叠的群组角色，超出可见数量时显示 `+N`。

```vue
<script setup lang="ts">
import { CharacterGroup } from '@oiij/aora-bot'

const members = [
  { id: 'ada', name: 'Ada', preset: 'mochi' },
  { id: 'lin', name: 'Lin', preset: 'pip' },
  { id: 'kai', name: 'Kai', preset: 'dot' },
]
</script>

<template>
  <CharacterGroup
    :members="members"
    :size-px="40"
    :badge="{ value: 5 }"
  />
</template>
```

支持 `overlap`、`showOverflow`、`maxVisible`、`face`、`nose`、`lineWeight` 与 `badge`。

### Badge

合并未读计数与状态圆点，可以独立使用，也可以通过 `Character` 的 `badge` 属性内嵌。

```vue
<script setup lang="ts">
import { Badge } from '@oiij/aora-bot'
</script>

<template>
  <Badge :value="12" />
  <Badge :value="120" :max="99" />
  <Badge tone="working" processing />
  <Badge dot color="#22c55e" />
</template>
```

| 属性         | 类型                                   | 默认值  | 说明                                       |
| ------------ | -------------------------------------- | ------- | ------------------------------------------ |
| `value`      | `string \| number \| null`             | -       | 计数值，小于等于 0 时不显示数字            |
| `max`        | `number`                               | `99`    | 数字上限，超过时显示 `${max}+`             |
| `dot`        | `boolean`                              | `false` | 只显示圆点                                 |
| `show`       | `boolean`                              | `true`  | 是否显示                                   |
| `tone`       | `StatusTone`                           | -       | 状态色调                                   |
| `color`      | `string`                               | -       | 自定义颜色，覆盖 `tone`                    |
| `processing` | `boolean`                              | `false` | 缓慢脉冲                                   |
| `ring`       | `boolean`                              | -       | 扩散光环，`working` / `attention` 默认开启 |
| `offset`     | `[string \| number, string \| number]` | -       | 相对默认位置的偏移                         |
| `label`      | `string`                               | -       | 可访问名称                                 |

## 共享外观

`AoraBotAppearanceProvider` 为子树提供 `styleId`、`variant`、`styleOptions`、`face`、`nose`、`lineWeight` 默认值，角色自身的同名 props 优先级更高。

```vue
<script setup lang="ts">
import { AoraBot, AoraBotAppearanceProvider } from '@oiij/aora-bot'
</script>

<template>
  <AoraBotAppearanceProvider
    style-id="pixel"
    face="line"
    :line-weight="1.1"
  >
    <AoraBot preset="mochi" state="happy" />
    <AoraBot preset="pip" state="thinking" />
  </AoraBotAppearanceProvider>
</template>
```

`useAoraBotAppearance()` 可以读取当前子树生效的外观默认值。

## 角色身份

`AgentLike` 只需要 `id`：

```ts
import {
  agentColor,
  agentFace,
  agentNose,
  agentShape,
  characterStateForAgent,
} from '@oiij/aora-bot'

const agent = { id: 'user-1', name: 'Ada', preset: 'mochi' }

agentShape(agent)
agentColor(agent)
agentFace(agent)
agentNose(agent)

characterStateForAgent({ running: true, activity: 'search' }) // searching
characterStateForAgent({ awaitingUser: true }) // waiting
```

群组布局工具：`layoutCharacterGroup`、`groupMetricsForPx`、`participantsFromMembers`。

## 样式

角色、徽标与基础 tokens 会按需自动注入，通常不需要手动引入 CSS。

需要提前注入或自定义挂载时机时：

```ts
import {
  AORA_BADGE_STYLE_ID,
  AORA_CHARACTER_STYLE_ID,
  aoraBadgeStyleCssr,
  aoraCharacterStyleCssr,
  useAoraBadgeStyle,
  useAoraCharacterStyle,
} from '@oiij/aora-bot'

useAoraCharacterStyle()
useAoraBadgeStyle()

// 或手动挂载
aoraCharacterStyleCssr().mount({ id: AORA_CHARACTER_STYLE_ID })
aoraBadgeStyleCssr().mount({ id: AORA_BADGE_STYLE_ID })
```

样式包含 `prefers-reduced-motion` 与 `forced-colors` 处理。

## SSR 与主题

- 组合式函数与组件在 `setup` 阶段不会访问 `window` / `document`
- 主题会按需异步加载，未就绪时保持宿主尺寸并暂不渲染
- `still` 与图片分支可以在服务端直接输出静态内容
- 动画实例在客户端挂载后创建；没有 Stage 时每个角色使用独立引擎

## API 一览

| 导出                                                                     | 说明               |
| ------------------------------------------------------------------------ | ------------------ |
| `AoraBot`                                                                | 单角色组件         |
| `useAoraBot`                                                             | 单角色组合式函数   |
| `AoraBotAppearanceProvider`                                              | 子树共享外观       |
| `useAoraBotAppearance`                                                   | 读取子树外观       |
| `Character`                                                              | 角色头像组件       |
| `CharacterGroup`                                                         | 群组角色组件       |
| `Badge`                                                                  | 计数 / 状态徽标    |
| `agentShape` / `agentColor` / `agentFace` / `agentNose`                  | 身份解析           |
| `characterStateForAgent`                                                 | 运行事实转角色状态 |
| `CHARACTER_SIZES`                                                        | 角色尺寸档位       |
| `layoutCharacterGroup` / `groupMetricsForPx` / `participantsFromMembers` | 群组布局           |
| `useAoraBotStyle` / `useAoraCharacterStyle` / `useAoraBadgeStyle`        | 样式注入           |

## 许可证

[MIT](https://github.com/oiij/use/blob/main/packages/aora-bot/LICENSE)
