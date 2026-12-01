# UseThreeJs

## 功能描述

**UseThreeJs** 是 Three.js 的 Vue 3 组合式函数封装，负责渲染器、场景、相机、轨道控制器与渲染循环的生命周期管理，并提供尺寸自适应、按需渲染、鼠标拾取与事件钩子。

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/three-js three vue @vueuse/core

# 使用 npm
npm install @oiij/three-js three vue @vueuse/core

# 使用 yarn
yarn add @oiij/three-js three vue @vueuse/core
```

## 依赖

- `vue`: ^3.5.0
- `@vueuse/core`: ^14.0.0
- `three`: ^0.186.0

## 基本使用

<demo vue="./use-three-js.vue" title="UseThreeJs" />

## API

### `useThreeJs(templateRef, options?)`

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
| `pixelRatio`       | `number`                   | -          | 固定像素比                                |
| `maxPixelRatio`    | `number`                   | `2`        | 自动像素比上限                            |
| `renderMode`       | `'always' \| 'demand'`     | `'always'` | 渲染模式                                  |
| `disableRender`    | `boolean`                  | `false`    | 是否禁用内置渲染                          |
| `manual`           | `boolean`                  | `false`    | 是否手动启动渲染循环                      |
| `lights`           | `Light[]`                  | `[]`       | 初始化时加入场景的光源                    |
| `helpers`          | `Object3D[]`               | `[]`       | 初始化时加入场景的辅助对象                |
| `disposeResources` | `boolean`                  | `false`    | 销毁时是否递归释放资源                    |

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
| `pause()` / `resume()`                   | `() => void`                             | 暂停 / 恢复渲染循环            |
| `resize(width, height)`                  | `Function`                               | 手动调整尺寸                   |
| `invalidate()`                           | `() => void`                             | 标记下一帧需要渲染             |
| `dispose()`                              | `() => void`                             | 销毁并清理资源                 |
| `onIntersectObject(objects, event, cb?)` | `Function`                               | 检测鼠标与对象是否相交         |

#### 事件钩子

| 钩子                        | 触发时机     |
| --------------------------- | ------------ |
| `onRendered(callback)`      | 画布挂载完成 |
| `onResized(callback)`       | 尺寸变化     |
| `onDisposed(callback)`      | 销毁         |
| `onBeforeLoop(callback)`    | 渲染循环前   |
| `onLoop(callback)`          | 内置渲染之前 |
| `onAfterLoop(callback)`     | 渲染循环后   |
| `onClicked(callback)`       | 点击         |
| `onDoubleClicked(callback)` | 双击         |
| `onRightClicked(callback)`  | 右键菜单     |

#### 渲染循环上下文

循环回调签名均为 `(context, rafArgs)`：

```ts
type LoopContext = {
  renderer: WebGLRenderer
  scene: Scene
  camera: PerspectiveCamera
  controls?: OrbitControls
  clock: Clock
  delta: number
  elapsed: number
}
```

每帧顺序为：`controls.update()` → `onBeforeLoop` → `onLoop` → 内置 `renderer.render()` → `onAfterLoop`。

## 使用示例

### 基础用法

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

### 按需渲染

```ts
import { useThreeJs } from '@oiij/three-js'

const { invalidate, onClicked } = useThreeJs(canvasRef, { renderMode: 'demand' })

// 修改场景后主动标记下一帧渲染
function moveObject() {
  mesh.position.x += 1
  invalidate()
}
```

### 鼠标拾取

```ts
import { useThreeJs } from '@oiij/three-js'

const { onDoubleClicked, onIntersectObject } = useThreeJs(canvasRef)

onDoubleClicked((event) => {
  onIntersectObject(mesh, event, (objects) => {
    console.log('命中:', objects)
  })
})
```
