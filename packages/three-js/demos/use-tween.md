# UseTween

## 功能描述

**UseTween** 基于 Tween.js 提供补间动画管理，支持自定义属性动画、相机位移与看向物体动画。

## 安装

```bash
pnpm add @oiij/three-js @tweenjs/tween.js
```

## 依赖

- `vue`: ^3.5.0
- `three`: ^0.186.0
- `@tweenjs/tween.js`: ^25.0.0

## 基本使用

<demo vue="./use-tween.vue" title="UseTween" />

## API

### `useTween()`

返回 `{ tweenGroup, update, createTween, cameraTween, lookAtObject, dispose }`。

| 属性                                                | 类型       | 说明         |
| --------------------------------------------------- | ---------- | ------------ |
| `tweenGroup`                                        | `Group`    | 补间动画组   |
| `update(time?)`                                     | `Function` | 推进动画     |
| `createTween(from)`                                 | `Function` | 创建补间动画 |
| `cameraTween(camera, controls, target, options?)`   | `Function` | 相机位移动画 |
| `lookAtObject(camera, controls, object, distance?)` | `Function` | 相机看向物体 |
| `dispose()`                                         | `Function` | 清空动画     |

### `cameraTween(camera, controls, target, options?)`

`target` 需包含 `x`、`y`、`z`、`targetX`、`targetY`、`targetZ`。

#### CameraTweenOptions

| 选项       | 类型             | 默认值                   | 说明             |
| ---------- | ---------------- | ------------------------ | ---------------- |
| `duration` | `number`         | `1000`                   | 持续时间（毫秒） |
| `easing`   | `EasingFunction` | `Easing.Quadratic.InOut` | 缓动函数         |

### `lookAtObject(camera, controls, object, distance?)`

保持当前观察角度，将相机移动到距物体 `distance` 的位置，默认 `5`。

## 使用示例

```vue
<script setup lang="ts">
import { useThreeJs } from '@oiij/three-js'
import { useTween } from '@oiij/three-js/plugins'
import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three'
import { useTemplateRef } from 'vue'

const { scene, camera, controls, onLoop, onDoubleClicked, onIntersectObject } = useThreeJs(useTemplateRef('canvas'))
const { lookAtObject, update } = useTween()

const cube = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: 0x00FF00 }))
scene.add(cube)

onLoop(() => update())

onDoubleClicked((event) => {
  onIntersectObject([cube], event, (objects) => {
    const target = objects[0]
    if (target && controls.value)
      lookAtObject(camera, controls.value, target, 3)
  })
})
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```

### 自定义属性动画

```ts
import { useTween } from '@oiij/three-js/plugins'
import { Easing } from '@tweenjs/tween.js'

const { createTween, update } = useTween()
onLoop(() => update())

createTween({ x: 0 })
  .to({ x: 2 }, 1000)
  .easing(Easing.Bounce.Out)
  .repeat(Infinity)
  .yoyo(true)
  .onUpdate(({ x }) => {
    mesh.position.x = x
  })
  .start()
```
