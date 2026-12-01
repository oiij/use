# UsePostprocessing

## 功能描述

**UsePostprocessing** 基于 postprocessing 库提供渲染通道管理，内置 SMAA 抗锯齿、轮廓、选择性发光以及调试复制通道。

## 安装

```bash
pnpm add @oiij/three-js postprocessing
```

## 依赖

- `vue`: ^3.5.0
- `three`: ^0.186.0
- `postprocessing`: ^6.39.0

## 基本使用

<demo vue="./use-postprocessing.vue" title="UsePostprocessing" />

## API

### `usePostprocessing(renderer, scene, camera, options?)`

| 参数       | 类型                    | 说明           |
| ---------- | ----------------------- | -------------- |
| `renderer` | `WebGLRenderer`         | WebGL 渲染器   |
| `scene`    | `Scene`                 | Three.js 场景  |
| `camera`   | `Camera`                | Three.js 相机  |
| `options`  | `EffectComposerOptions` | 后处理配置选项 |

返回 `{ composer, renderPass, resize(size), dispose }`。

#### EffectComposerOptions

| 选项               | 类型                                              | 默认值          | 说明       |
| ------------------ | ------------------------------------------------- | --------------- | ---------- |
| `depthBuffer`      | `boolean`                                         | `true`          | 深度缓冲区 |
| `stencilBuffer`    | `boolean`                                         | `false`         | 模板缓冲区 |
| `multisampling`    | `number`                                          | `0`             | 多重采样   |
| `frameBufferType`  | `TextureDataType`                                 | `HalfFloatType` | 帧缓冲类型 |
| `passes`           | `(Pass \| ((renderer, scene, camera) => Pass))[]` | -               | 渲染通道   |
| `overrideMaterial` | `Material`                                        | -               | 覆盖材质   |

### `useSmaaEffectPass(camera, options?)`

返回 `{ smaaEffect, edgesTextureEffect, weightsTextureEffect, smaaEffectPass, dispose }`。

### `useOutlinePass(scene, camera, options?)`

返回 `{ outlineEffect, outlinePass, selection, dispose }`。

### `useSelectiveBloomPass(scene, camera, options?)`

返回 `{ selectiveBloomEffect, selection, selectiveBloomEffectPass, dispose }`。

### `useCopyPass()`

返回 `{ copyPass, dispose }`。

## 使用示例

### 基础用法

```vue
<script setup lang="ts">
import { useThreeJs } from '@oiij/three-js'
import { RendererOptions, usePostprocessing, useSmaaEffectPass } from '@oiij/three-js/plugins'
import { useTemplateRef } from 'vue'

const { renderer, scene, camera, onLoop, onResized } = useThreeJs(useTemplateRef('canvas'), {
  rendererOptions: { ...RendererOptions },
  disableRender: true,
})

const { smaaEffectPass } = useSmaaEffectPass(camera)
const { composer, resize } = usePostprocessing(renderer.value!, scene, camera, {
  passes: [smaaEffectPass],
})

onLoop(() => composer.render())
onResized(({ width, height }) => resize({ width, height }))
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

### 轮廓与发光

```ts
import { useOutlinePass, useSelectiveBloomPass } from '@oiij/three-js/plugins'

const { outlinePass, selection } = useOutlinePass(scene, camera)
const { selectiveBloomEffectPass, selection: bloomSelection } = useSelectiveBloomPass(scene, camera)

selection.set([cube])
bloomSelection.set([ball])
```
