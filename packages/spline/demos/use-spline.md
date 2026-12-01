# UseSpline

## 功能描述

**UseSpline** 是一个用于加载 Spline 3D 场景的 Vue 组合式函数，统一管理场景的加载、切换、销毁与生命周期事件，支持响应式场景 URL、并发安全加载与自动资源清理。

`templateRef` 可以指向容器元素或 `<canvas>` 元素：指向容器时会在内部创建并挂载画布，指向 `<canvas>` 时直接复用该元素。

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/spline @splinetool/runtime

# 使用 npm
npm install @oiij/spline @splinetool/runtime

# 使用 yarn
yarn add @oiij/spline @splinetool/runtime
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0
- `@splinetool/runtime`: ^2.0.40

## 基本使用

<demo vue="./use-spline.vue" title="UseSpline" />

## API

### `useSpline(templateRef, options?)`

使用 Spline 加载 3D 场景。

#### 参数

| 参数          | 类型                                    | 说明                        |
| ------------- | --------------------------------------- | --------------------------- |
| `templateRef` | `MaybeRefOrGetter<HTMLElement \| null>` | Spline 容器或画布的模板引用 |
| `options`     | `UseSplineOptions`                      | Spline 配置选项             |

#### UseSplineOptions

| 选项                 | 类型                                                                         | 默认值 | 说明                                                        |
| -------------------- | ---------------------------------------------------------------------------- | ------ | ----------------------------------------------------------- |
| `scene`              | `MaybeRefOrGetter<string \| undefined>`                                      | -      | 场景 URL，变化时自动重新加载                                |
| `autoLoad`           | `boolean`                                                                    | `true` | 是否自动加载场景，为 `false` 时需手动调用 `load` / `reload` |
| `variables`          | `MaybeRefOrGetter<Record<string, string \| number \| boolean> \| undefined>` | -      | 场景变量，作为 `Application.load` 的第二个参数              |
| `fetchOptions`       | `RequestInit`                                                                | -      | 加载场景时的 fetch 选项                                     |
| `applicationOptions` | `SplineApplicationOptions`                                                   | -      | `Application` 构造选项，如 `renderMode`、`wasmPath`         |

#### 返回值

| 属性                     | 类型                                                       | 说明                                 |
| ------------------------ | ---------------------------------------------------------- | ------------------------------------ |
| `app`                    | `ShallowRef<Application \| undefined>`                     | Spline 应用实例                      |
| `isLoading`              | `ShallowRef<boolean>`                                      | 是否加载中                           |
| `error`                  | `ShallowRef<Error \| null>`                                | 最近一次加载错误                     |
| `ready`                  | `ComputedRef<boolean>`                                     | Spline 应用是否已创建                |
| `width`                  | `Readonly<Ref<number>>`                                    | 容器宽度                             |
| `height`                 | `Readonly<Ref<number>>`                                    | 容器高度                             |
| `load(sceneUrl?)`        | `(sceneUrl?: string) => Promise<Application \| undefined>` | 加载场景，缺省使用 `scene`           |
| `reload()`               | `() => Promise<Application \| undefined>`                  | 重新加载当前场景                     |
| `setSize(width, height)` | `(width: number, height: number) => void`                  | 手动设置画布尺寸，会停止自动尺寸更新 |
| `dispose()`              | `() => void`                                               | 销毁应用与画布，可重复调用           |
| `onCreated(callback)`    | `EventHookOn<[Application]>`                               | 应用创建事件                         |
| `onLoaded(callback)`     | `EventHookOn<[Application]>`                               | 场景加载完成事件                     |
| `onError(callback)`      | `EventHookOn<[Error]>`                                     | 加载错误事件                         |
| `onDisposed(callback)`   | `EventHookOn<[]>`                                          | 销毁事件                             |

## 类型定义

```ts
import type { Application } from '@splinetool/runtime'
import type { EventHookOn } from '@vueuse/core'
import type { ComputedRef, MaybeRefOrGetter, Ref, ShallowRef } from 'vue'

export type SplineApplicationOptions = NonNullable<ConstructorParameters<typeof Application>[1]>

export type UseSplineOptions = {
  scene?: MaybeRefOrGetter<string | undefined>
  /**
   * 是否自动加载场景
   * @default true
   */
  autoLoad?: boolean
  variables?: MaybeRefOrGetter<Record<string, string | number | boolean> | undefined>
  fetchOptions?: RequestInit
  applicationOptions?: SplineApplicationOptions
}

export type UseSplineReturns = {
  app: ShallowRef<Application | undefined>
  isLoading: ShallowRef<boolean>
  error: ShallowRef<Error | null>
  ready: ComputedRef<boolean>
  width: Readonly<Ref<number>>
  height: Readonly<Ref<number>>
  load: (sceneUrl?: string) => Promise<Application | undefined>
  reload: () => Promise<Application | undefined>
  setSize: (width: number, height: number) => void
  dispose: () => void
  onCreated: EventHookOn<[Application]>
  onLoaded: EventHookOn<[Application]>
  onError: EventHookOn<[Error]>
  onDisposed: EventHookOn<[]>
}

export declare function useSpline(
  templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: UseSplineOptions,
): UseSplineReturns
```

## 使用示例

### 基础用法

```vue
<script setup lang="ts">
import { useSpline } from '@oiij/spline'
import { useTemplateRef } from 'vue'

const sceneUrl = 'https://prod.spline.design/<id>/scene.splinecode'

const { isLoading, error, onLoaded } = useSpline(useTemplateRef('canvas'), {
  scene: sceneUrl,
})

onLoaded((app) => {
  console.log('场景加载完成', app)
})
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
  <div v-if="isLoading">
    Loading...
  </div>
  <div v-if="error">
    {{ error.message }}
  </div>
</template>
```

### 动态切换场景

```vue
<script setup lang="ts">
import { useSpline } from '@oiij/spline'
import { computed, ref, useTemplateRef } from 'vue'

const scenes = {
  cube: 'https://prod.spline.design/6Wq1Q7YGyM-iab9i/scene.splinecode',
  sphere: 'https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode',
}

const currentScene = ref<keyof typeof scenes>('cube')
const sceneUrl = computed(() => scenes[currentScene.value])

const { isLoading } = useSpline(useTemplateRef('canvas'), {
  scene: sceneUrl,
})
</script>

<template>
  <button @click="currentScene = 'cube'">
    Cube
  </button>
  <button @click="currentScene = 'sphere'">
    Sphere
  </button>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

### 手动加载

```vue
<script setup lang="ts">
import { useSpline } from '@oiij/spline'
import { useTemplateRef } from 'vue'

const sceneUrl = 'https://prod.spline.design/<id>/scene.splinecode'

const { app, load, reload, dispose } = useSpline(useTemplateRef('canvas'), {
  scene: sceneUrl,
  autoLoad: false,
})

async function handleLoad() {
  await load()
}
</script>

<template>
  <button :disabled="!app" @click="handleLoad">
    加载场景
  </button>
  <button @click="reload">
    重新加载
  </button>
  <button @click="dispose">
    销毁
  </button>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

### 场景变量与构造选项

```vue
<script setup lang="ts">
import { useSpline } from '@oiij/spline'
import { ref, useTemplateRef } from 'vue'

const theme = ref<'light' | 'dark'>('dark')

const { app } = useSpline(useTemplateRef('canvas'), {
  scene: 'https://prod.spline.design/<id>/scene.splinecode',
  variables: () => ({ theme: theme.value }),
  applicationOptions: {
    renderMode: 'auto',
    htmlContentMode: 'sandbox',
  },
})

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  app.value?.setVariables({ theme: theme.value })
}
</script>

<template>
  <button @click="toggleTheme">
    切换主题
  </button>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

### 直接使用 canvas

```vue
<script setup lang="ts">
import { useSpline } from '@oiij/spline'
import { useTemplateRef } from 'vue'

const { onLoaded } = useSpline(useTemplateRef('canvas'), {
  scene: 'https://prod.spline.design/<id>/scene.splinecode',
})

onLoaded((app) => {
  app.setBackgroundColor('#ffffff')
})
</script>

<template>
  <canvas ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

### 监听事件

```vue
<script setup lang="ts">
import { useSpline } from '@oiij/spline'
import { useTemplateRef } from 'vue'

const { onCreated, onLoaded, onError, onDisposed } = useSpline(useTemplateRef('canvas'), {
  scene: 'https://prod.spline.design/<id>/scene.splinecode',
})

onCreated((app) => {
  console.log('应用已创建', app)
})

onLoaded((app) => {
  console.log('场景加载完成', app)
})

onError((err) => {
  console.error('加载失败', err)
})

onDisposed(() => {
  console.log('资源已清理')
})
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```
