# UseThemeTransition

## 功能描述

**UseThemeTransition** 是一个带模糊圆形扩散动画的主题切换组合式函数，效果参考 BoardUI 官网的亮暗切换。

它只负责「动画」这一件事：主题状态由你传入的 `useTheme` 实例提供，内部不创建、也不持有主题存储，因此同一个主题实例可以在任意位置复用，`storageKey`、系统主题跟随等配置仍然只由 `useTheme` 决定。

动画基于 View Transitions API，内置四种类型：

| 类型             | 说明                                                      |
| ---------------- | --------------------------------------------------------- |
| `reveal`（默认） | 带高斯模糊的圆形 SVG 遮罩从原点扩散，新主题像柔和光圈铺开 |
| `circle`         | 硬边圆形从原点扩散，基于 `clip-path`，无需额外资源        |
| `fade`           | 新主题整体淡入                                            |
| `wipe`           | 从原点所在侧（左/右）线性擦除展开                         |

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/use

# 使用 npm
npm install @oiij/use

# 使用 yarn
yarn add @oiij/use
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0

## 基本使用

<demo vue="./use-theme-transition.vue" title="UseThemeTransition" />

## API

### `useThemeTransition(theme?, options?)`

为主题实例加上带过渡动画的切换能力。

#### 参数

| 参数      | 类型                                          | 默认值         | 说明                                      |
| --------- | --------------------------------------------- | -------------- | ----------------------------------------- |
| `theme`   | `UseThemeReturns`                             | `useTheme()`   | 主题实例，省略时使用页面共享的 `useTheme()` 实例；传自定义实例时需注意与页面其余部分保持同一份状态 |
| `options` | `MaybeRefOrGetter<UseThemeTransitionOptions>` | -              | 过渡动画配置，可传 ref 或 getter 动态调整 |

#### UseThemeTransitionOptions

只包含动画相关配置，不再包含 `storageKey`、`useDarkOptions` 等主题配置：

| 选项        | 类型                       | 默认值                            | 说明                                                 |
| ----------- | -------------------------- | --------------------------------- | ---------------------------------------------------- |
| `animation` | `ThemeTransitionAnimation` | `'reveal'`                        | 动画类型：`'reveal' \| 'circle' \| 'fade' \| 'wipe'` |
| `duration`  | `number`                   | `820`                             | 动画时长（毫秒）                                     |
| `easing`    | `string`                   | `'cubic-bezier(0.16, 1, 0.3, 1)'` | 动画缓动函数                                         |
| `blur`      | `number`                   | `2`                               | `reveal` 的遮罩边缘模糊程度，值越大边缘越柔和        |
| `scale`     | `number`                   | `2.5`                             | `reveal` 的遮罩最终尺寸相对扩散半径的倍数            |
| `disabled`  | `boolean`                  | `false`                           | 是否禁用动画，禁用后直接切换主题                     |

#### 返回值

只包含过渡动画相关的内容，主题状态直接从 `useTheme` 的返回值取：

| 属性                     | 类型                     | 说明                                                          |
| ------------------------ | ------------------------ | ------------------------------------------------------------- |
| `isTransitioning`        | `Readonly<Ref<boolean>>` | 当前是否正在执行主题切换动画（同一页面共享）                  |
| `toggle(origin?)`        | `Function`               | 切换暗色/亮色模式，可传入动画原点                             |
| `setMode(mode, origin?)` | `Function`               | 设置颜色模式（`'dark' \| 'light' \| 'auto'`），可传入动画原点 |

`origin` 支持以下形式，省略时以视口中心为圆心：

| 形式                   | 说明                                       |
| ---------------------- | ------------------------------------------ |
| `MouseEvent`           | 以鼠标点击位置为圆心                       |
| `Element`              | 以元素中心为圆心                           |
| `ThemeTransitionPoint` | 以 `{ x, y }` 指定坐标（视口坐标系）为圆心 |

> 目标主题与当前主题一致时（例如页面已是暗色再点「暗色」），只同步颜色模式状态，不会播放动画，与 BoardUI 的 `ThemeToggle`（`if (selected) return`）行为一致。

## 类型定义

```ts
export type ThemeTransitionPoint = {
  /** 原点 X 坐标 */
  x: number
  /** 原点 Y 坐标 */
  y: number
}

export type ThemeTransitionOrigin = MouseEvent | Element | ThemeTransitionPoint | null | undefined

export type ThemeTransitionAnimation = 'reveal' | 'circle' | 'fade' | 'wipe'

export type UseThemeTransitionOptions = {
  animation?: ThemeTransitionAnimation
  duration?: number
  easing?: string
  blur?: number
  scale?: number
  disabled?: boolean
}

export type UseThemeTransitionReturns = {
  isTransitioning: Readonly<Ref<boolean>>
  toggle: (origin?: ThemeTransitionOrigin) => Promise<void>
  setMode: (mode: 'dark' | 'light' | 'auto', origin?: ThemeTransitionOrigin) => Promise<void>
}

export declare function useThemeTransition(
  theme?: UseThemeReturns,
  options?: MaybeRefOrGetter<UseThemeTransitionOptions>,
): UseThemeTransitionReturns
```

## 使用示例

### 基础用法

把 `toggle` 直接交给点击事件，会自动以点击位置为圆心。键盘触发（`clientX`、`clientY` 为 0）时退化为以触发元素中心为圆心。

```vue
<script setup lang="ts">
import { useTheme, useThemeTransition } from '@oiij/use'

const theme = useTheme()
const { isDark } = theme
const { toggle } = useThemeTransition(theme)
</script>

<template>
  <button @click="toggle">
    {{ isDark ? '切换到亮色' : '切换到暗色' }}
  </button>
</template>
```

### 复用一个主题实例

主题实例由外部持有，导航栏、设置页等多处都可以挂上同一套动画，`storageKey` 只配置一次：

```ts
// theme-store.ts
import { useTheme } from '@oiij/use'

export const theme = useTheme({ storageKey: 'my-app-theme' })
```

```ts
import { useThemeTransition } from '@oiij/use'
import { theme } from './theme-store'

export const { toggle, isTransitioning } = useThemeTransition(theme)
```

### 以指定元素为圆心

```vue
<script setup lang="ts">
import { useTheme, useThemeTransition } from '@oiij/use'
import { useTemplateRef } from 'vue'

const theme = useTheme()
const { toggle } = useThemeTransition(theme)
const buttonRef = useTemplateRef<HTMLButtonElement>('button')

function onClick() {
  toggle(buttonRef.value)
}
</script>

<template>
  <button ref="button" @click="onClick">
    切换主题
  </button>
</template>
```

### 选择动画类型

```ts
import { useTheme, useThemeTransition } from '@oiij/use'

const theme = useTheme()

// 硬边圆形扩散
const circle = useThemeTransition(theme, { animation: 'circle' })

// 整体淡入
const fade = useThemeTransition(theme, { animation: 'fade' })

// 线性擦除（原点在左半边从左往右展开，在右半边从右往左展开）
const wipe = useThemeTransition(theme, { animation: 'wipe' })
```

### 切换动画类型（响应式配置）

`options` 支持传入 getter 或 ref，读取发生在每次切换时：

```ts
import type { ThemeTransitionAnimation } from '@oiij/use'
import { useTheme, useThemeTransition } from '@oiij/use'
import { ref } from 'vue'

const theme = useTheme()
const animation = ref<ThemeTransitionAnimation>('reveal')
const { toggle } = useThemeTransition(theme, () => ({
  animation: animation.value,
  duration: 600,
}))
```

### 自定义动画参数

`blur`、`scale` 只对 `reveal` 生效，`circle`、`fade`、`wipe` 会忽略这两个参数。

```ts
import { useTheme, useThemeTransition } from '@oiij/use'

const theme = useTheme()
const { setMode } = useThemeTransition(theme, {
  animation: 'reveal',
  duration: 600,
  easing: 'ease-out',
  blur: 3,
  scale: 3,
})

// 从视口左上角扩散到暗色
await setMode('dark', { x: 0, y: 0 })
```

### 禁用动画

`disabled`、浏览器不支持 View Transitions、或用户开启「减少动态效果」时，都会直接切换主题：

```ts
import { useTheme, useThemeTransition } from '@oiij/use'

const theme = useTheme()
const { toggle } = useThemeTransition(theme, {
  disabled: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
})
```
