# @oiij/ogl

[![NPM version](https://img.shields.io/npm/v/@oiij/ogl)](https://www.npmjs.com/package/@oiij/ogl)
[![MIT-license](https://img.shields.io/npm/l/@oiij/ogl)](https://github.com/oiij/use/blob/main/packages/ogl/LICENSE)

## 简介

Use OGL 是基于 OGL 的 Vue 3 组合式函数封装，统一管理渲染器、相机、场景与渲染循环，帮助开发者在应用中创建高性能的 WebGL 图形和动画效果。

## 特点

- **WebGL 渲染**：提供渲染器、相机、场景与 WebGL 上下文的开箱即用封装
- **响应式尺寸**：自动监听容器尺寸，首次立即同步，后续变化 100ms 防抖
- **渲染循环**：内置 `requestAnimationFrame` 循环，支持手动暂停、恢复与自行渲染
- **事件系统**：画布挂载、尺寸变化、渲染循环、销毁事件
- **SSR 安全**：服务端环境下渲染器相关引用为 `undefined`，不会访问 DOM
- **类型安全**：完整的 TypeScript 类型定义与推断

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/ogl

# 使用 npm
npm install @oiij/ogl

# 使用 yarn
yarn add @oiij/ogl
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0
- `ogl`: ^1.0.11

## 快速开始

### 基础用法

```vue
<script setup lang="ts">
import { useOGL } from '@oiij/ogl'
import { useTemplateRef } from 'vue'

const { scene, onRendered, onLoop } = useOGL(useTemplateRef('canvas'))

onRendered(({ gl }) => {
  // 在 WebGL 上下文可用后创建几何体、材质等资源
})

onLoop(({ delta }) => {
  // 每帧更新，回调结束后自动渲染 scene
})
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

### 自定义着色器

```vue
<script setup lang="ts">
import { useOGL } from '@oiij/ogl'
import { Geometry, Mesh, Program } from 'ogl'
import { useTemplateRef } from 'vue'

const { onRendered, onLoop } = useOGL(useTemplateRef('canvas'), {
  disableRender: true,
})

onRendered(({ gl }) => {
  const geometry = new Geometry(gl, {
    position: { size: 2, data: new Float32Array([-1, -1, 3, -1, -1, 3]) },
    uv: { size: 2, data: new Float32Array([0, 0, 2, 0, 0, 2]) },
  })

  const program = new Program(gl, {
    vertex: `
      attribute vec2 uv;
      attribute vec2 position;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 0, 1);
      }
    `,
    fragment: `
      precision highp float;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        gl_FragColor.rgb = vec3(0.8, 0.7, 1.0) + 0.3 * cos(vUv.xyx + uTime);
        gl_FragColor.a = 1.0;
      }
    `,
    uniforms: {
      uTime: { value: 0 },
    },
  })

  const mesh = new Mesh(gl, { geometry, program })

  onLoop(({ delta, renderer }) => {
    program.uniforms.uTime.value += delta
    renderer.render({ scene: mesh })
  })
})
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

### 自定义相机

```vue
<script setup lang="ts">
import { useOGL } from '@oiij/ogl'
import { Vec3 } from 'ogl'
import { useTemplateRef } from 'vue'

const { camera, onRendered, onResized } = useOGL(useTemplateRef('canvas'), {
  cameraOptions: {
    position: [0, 0, 10],
    fov: 45,
  },
})

onResized(({ width, height, aspect, dpr }) => {
  console.log(`尺寸变化: ${width}x${height}, 宽高比: ${aspect}, DPR: ${dpr}`)
})

onRendered(() => {
  camera.value?.lookAt(new Vec3(0, 0, 0))
})
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

### 手动控制

```vue
<script setup lang="ts">
import { useOGL } from '@oiij/ogl'
import { useTemplateRef } from 'vue'

const { resume, pause, isActive, dispose } = useOGL(useTemplateRef('canvas'), {
  manual: true,
})
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
  <button @click="resume">
    开始渲染
  </button>
  <button @click="pause">
    暂停渲染
  </button>
  <button @click="dispose">
    销毁
  </button>
  <p>渲染状态: {{ isActive ? '运行中' : '已暂停' }}</p>
</template>
```

### 监听事件

```vue
<script setup lang="ts">
import { useOGL } from '@oiij/ogl'
import { useTemplateRef } from 'vue'

const { onRendered, onLoop, onDisposed } = useOGL(useTemplateRef('canvas'))

onRendered((renderer) => {
  console.log('画布已挂载', renderer)
})

onLoop(({ delta, elapsed }) => {
  // 每帧更新
})

onDisposed(() => {
  console.log('渲染器已销毁')
})
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

## SSR

渲染器在客户端 setup 阶段创建。服务端环境下 `renderer`、`gl`、`camera` 均为 `undefined`，`ready` 为 `false`。OGL 的几何体、材质等资源依赖 WebGL 上下文，请在 `onRendered` 回调中创建，或通过 `ready` 判断后再创建。

```ts
const { ready, onRendered } = useOGL(canvasRef)

if (ready.value) {
  // 仅在客户端可执行
}

onRendered(({ gl }) => {
  // 画布挂载后执行，同样只在客户端触发
})
```

## API

### `useOGL(templateRef, options?)`

使用 OGL 创建 WebGL 渲染实例。

#### 参数

| 参数          | 类型                                    | 说明               |
| ------------- | --------------------------------------- | ------------------ |
| `templateRef` | `MaybeRefOrGetter<HTMLElement \| null>` | OGL 容器的模板引用 |
| `options`     | `OGLOptions`                            | OGL 配置选项       |

#### OGLOptions

| 选项                     | 类型                       | 默认值      | 说明                                             |
| ------------------------ | -------------------------- | ----------- | ------------------------------------------------ |
| `rendererOptions`        | `Partial<RendererOptions>` | -           | 渲染器选项（含 `dpr`、`antialias` 等）           |
| `cameraOptions`          | `Partial<CameraOptions>`   | -           | 相机选项                                         |
| `cameraOptions.position` | `[number, number, number]` | `[0, 0, 5]` | 相机位置                                         |
| `manual`                 | `boolean`                  | `false`     | 是否手动控制渲染循环                             |
| `disableRender`          | `boolean`                  | `false`     | 是否禁用自动渲染，由使用者在 `onLoop` 中自行渲染 |
| `maxPixelRatio`          | `number`                   | `2`         | 设备像素比上限                                   |

尺寸变化时，首次会立即同步画布与相机，后续变化会做 100ms 防抖。渲染循环在画布挂载并完成首次尺寸同步后启动。

#### 返回值

| 属性                    | 类型                                                       | 说明                             |
| ----------------------- | ---------------------------------------------------------- | -------------------------------- |
| `renderer`              | `ShallowRef<Renderer \| undefined>`                        | 渲染器，服务端为 `undefined`     |
| `gl`                    | `ComputedRef<OGLRenderingContext \| undefined>`            | WebGL 上下文                     |
| `camera`                | `ShallowRef<Camera \| undefined>`                          | 相机                             |
| `scene`                 | `Transform`                                                | 场景根节点                       |
| `ready`                 | `ComputedRef<boolean>`                                     | 渲染器与相机是否已创建           |
| `isActive`              | `Readonly<ShallowRef<boolean>>`                            | 渲染循环是否运行中               |
| `resize(width, height)` | `(width: number, height: number) => void`                  | 按指定尺寸同步渲染器与相机       |
| `resume()`              | `() => void`                                               | 恢复渲染循环                     |
| `pause()`               | `() => void`                                               | 暂停渲染循环                     |
| `dispose()`             | `() => void`                                               | 销毁渲染器与 WebGL 上下文        |
| `onRendered(callback)`  | `EventHookOn<[Renderer]>`                                  | 画布挂载完成事件，仅触发一次     |
| `onResized(callback)`   | `EventHookOn<[OGLResizeContext]>`                          | 尺寸变化事件                     |
| `onLoop(callback)`      | `EventHookOn<[OGLLoopContext, UseRafFnCallbackArguments]>` | 渲染循环事件，自动渲染在其后执行 |
| `onDisposed(callback)`  | `EventHookOn<[]>`                                          | 销毁事件                         |

## 类型定义

```ts
import type { EventHookOn, UseRafFnCallbackArguments } from '@vueuse/core'
import type { CameraOptions, OGLRenderingContext, RendererOptions } from 'ogl'
import type { ComputedRef, MaybeRefOrGetter, ShallowRef } from 'vue'

export type OGLOptions = {
  rendererOptions?: Partial<RendererOptions>
  cameraOptions?: Partial<CameraOptions> & {
    /**
     * 相机位置
     * @default [0, 0, 5]
     */
    position?: [number, number, number]
  }
  /**
   * 是否手动控制渲染循环
   * @default false
   */
  manual?: boolean
  /**
   * 是否禁用自动渲染
   * @default false
   */
  disableRender?: boolean
  /**
   * 设备像素比上限
   * @default 2
   */
  maxPixelRatio?: number
}

export type OGLResizeContext = {
  width: number
  height: number
  aspect: number
  dpr: number
}

export type OGLLoopContext = {
  renderer: Renderer
  gl: OGLRenderingContext
  scene: Transform
  camera: Camera
  /** 距上一帧的秒数，首帧为 0 */
  delta: number
  /** 循环恢复后累计的秒数 */
  elapsed: number
}

export type UseOGLReturns = {
  renderer: ShallowRef<Renderer | undefined>
  gl: ComputedRef<OGLRenderingContext | undefined>
  camera: ShallowRef<Camera | undefined>
  scene: Transform
  ready: ComputedRef<boolean>
  isActive: Readonly<ShallowRef<boolean>>
  resize: (width: number, height: number) => void
  resume: () => void
  pause: () => void
  dispose: () => void
  onRendered: EventHookOn<[Renderer]>
  onResized: EventHookOn<[OGLResizeContext]>
  onLoop: EventHookOn<[OGLLoopContext, UseRafFnCallbackArguments]>
  onDisposed: EventHookOn<[]>
}

export declare function useOGL(
  templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: OGLOptions,
): UseOGLReturns
```

## 在线文档

[在线文档](https://oiij-use.vercel.app/ogl/ogl)
