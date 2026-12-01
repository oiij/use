# @oiij/three-js

[![NPM version](https://img.shields.io/npm/v/@oiij/three-js)](https://www.npmjs.com/package/@oiij/three-js)
[![MIT-license](https://img.shields.io/npm/l/@oiij/three-js)](https://github.com/oiij/use/blob/main/packages/three-js/LICENSE)

## 简介

基于 Three.js 的 Vue 3 组合式函数封装，提供渲染循环、场景与相机管理、光照/辅助线/加载器工具以及可选的物理、补间、调试面板与后期处理插件。

## 特点

- 自动跟随容器尺寸调整渲染器与相机，并限制高 DPR 屏幕的像素比
- 支持 `always` / `demand` 两种渲染模式，静态场景可显著降低 GPU 占用
- 渲染循环提供正确的 `delta` / `elapsed`，可在帧内按「前 → 渲染 → 后」顺序插入逻辑
- 渲染器与控制器在客户端创建，服务端渲染（SSR）下安全返回 `undefined`
- 销毁流程幂等，可选择递归释放几何体、材质与纹理
- 插件依赖均为可选 peer，按需安装

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/three-js three vue @vueuse/core

# 使用 npm
npm install @oiij/three-js three vue @vueuse/core

# 使用 yarn
yarn add @oiij/three-js three vue @vueuse/core
```

插件依赖按需安装：

```bash
pnpm add postprocessing              # 后期处理
pnpm add @tweenjs/tween.js           # 补间动画
pnpm add cannon-es                   # 物理引擎
pnpm add tweakpane @tweakpane/core @tweakpane/plugin-essentials # 调试面板
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0
- `three`: ^0.186.0

## 快速开始

```vue
<script setup lang="ts">
import { useThreeJs } from '@oiij/three-js'
import { AmbientLight, BoxGeometry, Mesh, MeshStandardMaterial } from 'three'
import { useTemplateRef } from 'vue'

const { scene, onLoop } = useThreeJs(useTemplateRef('canvas'), {
  lights: [new AmbientLight(0xFFFFFF, 0.5)],
})

const cube = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: 0x00FF00 }))
cube.castShadow = true
scene.add(cube)

onLoop(({ delta }) => {
  cube.rotation.y += delta
})
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

## API

### `useThreeJs(templateRef, options?)`

创建渲染器、场景、相机与渲染循环。

#### 参数

| 参数          | 类型                                                 | 说明         |
| ------------- | ---------------------------------------------------- | ------------ |
| `templateRef` | `MaybeRefOrGetter<HTMLElement \| null \| undefined>` | 画布容器引用 |
| `options`     | `ThreeJsOptions`                                     | 配置选项     |

#### ThreeJsOptions

| 选项               | 类型                       | 默认值     | 说明                                      |
| ------------------ | -------------------------- | ---------- | ----------------------------------------- |
| `rendererOptions`  | `WebGLRendererParameters`  | -          | 渲染器构造参数                            |
| `cameraOptions`    | `CameraOptions`            | -          | 相机选项                                  |
| `shadow`           | `boolean \| ShadowOptions` | `true`     | 阴影开关与类型（默认 `PCFSoftShadowMap`） |
| `pixelRatio`       | `number`                   | -          | 固定像素比，优先级高于 `maxPixelRatio`    |
| `maxPixelRatio`    | `number`                   | `2`        | 自动像素比上限                            |
| `renderMode`       | `'always' \| 'demand'`     | `'always'` | 渲染模式                                  |
| `disableRender`    | `boolean`                  | `false`    | 是否禁用内置渲染（接管渲染时使用）        |
| `manual`           | `boolean`                  | `false`    | 是否手动启动渲染循环                      |
| `lights`           | `Light[]`                  | `[]`       | 初始化时加入场景的光源                    |
| `helpers`          | `Object3D[]`               | `[]`       | 初始化时加入场景的辅助对象                |
| `disposeResources` | `boolean`                  | `false`    | 销毁时是否递归释放几何体、材质与纹理      |

#### 返回值

| 属性                                     | 类型                                     | 说明                           |
| ---------------------------------------- | ---------------------------------------- | ------------------------------ |
| `renderer`                               | `ShallowRef<WebGLRenderer \| undefined>` | 渲染器（SSR 下为 `undefined`） |
| `scene`                                  | `Scene`                                  | 场景                           |
| `camera`                                 | `PerspectiveCamera`                      | 透视相机                       |
| `controls`                               | `ShallowRef<OrbitControls \| undefined>` | 轨道控制器                     |
| `clock`                                  | `Clock`                                  | 时钟                           |
| `ready`                                  | `ComputedRef<boolean>`                   | 渲染器是否已创建               |
| `isActive`                               | `Ref<boolean>`                           | 渲染循环是否运行中             |
| `pause()`                                | `() => void`                             | 暂停渲染循环                   |
| `resume()`                               | `() => void`                             | 恢复渲染循环                   |
| `resize(width, height)`                  | `(w: number, h: number) => void`         | 手动调整尺寸                   |
| `invalidate()`                           | `() => void`                             | 标记下一帧需要渲染（按需模式） |
| `dispose()`                              | `() => void`                             | 销毁并清理资源，可重复调用     |
| `onIntersectObject(objects, event, cb?)` | `Function`                               | 检测鼠标与对象是否相交         |
| `onRendered(callback)`                   | `Function`                               | 画布挂载完成                   |
| `onResized(callback)`                    | `Function`                               | 尺寸变化                       |
| `onDisposed(callback)`                   | `Function`                               | 销毁                           |
| `onBeforeLoop(callback)`                 | `Function`                               | 渲染循环前                     |
| `onLoop(callback)`                       | `Function`                               | 渲染循环（内置渲染之前）       |
| `onAfterLoop(callback)`                  | `Function`                               | 渲染循环后                     |
| `onClicked(callback)`                    | `Function`                               | 点击                           |
| `onDoubleClicked(callback)`              | `Function`                               | 双击                           |
| `onRightClicked(callback)`               | `Function`                               | 右键菜单                       |

#### 渲染循环

每帧顺序为：`controls.update()` → `onBeforeLoop` → `onLoop` → 内置 `renderer.render()` → `onAfterLoop`。
循环回调接收 `(context, rafArgs)`，其中 `context` 包含 `renderer`、`scene`、`camera`、`controls`、`clock`、`delta`、`elapsed`。

按需渲染示例：

```ts
const { invalidate, onLoop } = useThreeJs(canvasRef, { renderMode: 'demand' })

onLoop(() => {
  // 修改场景后主动标记
  invalidate()
})
```

#### 与后期处理配合

```ts
const { renderer, scene, camera, onResized } = useThreeJs(canvasRef, { disableRender: true })
const { composer, resize } = usePostprocessing(renderer.value!, scene, camera)
onResized(({ width, height }) => resize({ width, height }))
onLoop(() => composer.render())
```

## 工具函数

### 光照

```ts
import {
  useAmbientLight,
  useDirectionalLight,
  useHemisphereLight,
  usePointLight,
  useRectAreaLight,
  useSpotLight,
} from '@oiij/three-js/utils'

const { ambientLight } = useAmbientLight({ color: 0xFFFFFF, intensity: 0.5 })
const { directionalLight, directionalLightHelper, show, showHelper } = useDirectionalLight({
  position: [5, 5, 5],
  castShadow: true,
  shadowMapSize: 2048,
})
```

### 辅助线

```ts
import { useArrowHelper, useAxesHelper, useBoxHelper, useGridHelper, usePolarGridHelper } from '@oiij/three-js/utils'

const { gridHelper } = useGridHelper({ size: 20, divisions: 20 })
const { axesHelper } = useAxesHelper(5)
const { boxHelper } = useBoxHelper(mesh, { color: 0xFFFF00 })
```

### 加载器

```ts
import { cubeTextureLoader, gltfLoader, objLoader, textureLoader } from '@oiij/three-js/utils'

const { gltf } = await gltfLoader('/model.gltf', { draco: true })
const { texture } = await textureLoader({ map: '/diffuse.jpg', normalMap: '/normal.jpg' })
const { obj, map } = await objLoader('/model.obj', { mapPath: '/texture.jpg' })
const { cubeTexture } = await cubeTextureLoader(['/px.jpg', '/nx.jpg', '/py.jpg', '/ny.jpg', '/pz.jpg', '/nz.jpg'])
```

### useLoader

```ts
import { useLoader } from '@oiij/three-js/utils'
import { TextureLoader } from 'three'

const { data, loading, progress, onLoad, onError } = useLoader(TextureLoader, '/texture.jpg')
onLoad(texture => (material.map = texture))
```

### 其他

| 函数                                           | 说明               |
| ---------------------------------------------- | ------------------ |
| `intersectObjects(renderer, camera, objs, ev)` | 鼠标拾取           |
| `lon2xyz(R, longitude, latitude, offset?)`     | 经纬度转球面坐标   |
| `isMesh(object)`                               | 判断对象是否为网格 |

## 插件

### 物理引擎

```ts
import { useCannon } from '@oiij/three-js/plugins'

const { world, step } = useCannon({ gravity: [0, -9.82, 0] })
onLoop(({ delta }) => step(delta))
```

### 补间动画

```ts
import { useTween } from '@oiij/three-js/plugins'

const { createTween, update } = useTween()
onLoop(() => update())
createTween({ x: 0 }).to({ x: 10 }, 1000).onUpdate(({ x }) => (mesh.position.x = x)).start()
```

### 调试面板

```ts
import { usePane } from '@oiij/three-js/plugins'

const { pane, fpsGraph, show } = usePane()
onBeforeLoop(() => fpsGraph.begin())
onAfterLoop(() => fpsGraph.end())
```

### 后期处理

```ts
import { RendererOptions, usePostprocessing, useSmaaEffectPass } from '@oiij/three-js/plugins'

const { smaaEffectPass } = useSmaaEffectPass(camera)
const { composer, resize } = usePostprocessing(renderer.value!, scene, camera, {
  passes: [smaaEffectPass],
})
composer.render()
```

## 在线文档

[在线文档](https://oiij-use.vercel.app/three-js/three-js)
