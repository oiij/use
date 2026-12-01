# UseCannon

## 功能描述

**UseCannon** 基于 cannon-es 创建物理世界，提供统一的步进与清理方法，可配合渲染循环同步物理模拟。

## 安装

```bash
pnpm add @oiij/three-js cannon-es
```

## 依赖

- `vue`: ^3.5.0
- `three`: ^0.186.0
- `cannon-es`: ^0.20.0

## API

### `useCannon(options?)`

创建物理世界。

#### 参数

| 参数      | 类型            | 说明             |
| --------- | --------------- | ---------------- |
| `options` | `CannonOptions` | 物理世界配置选项 |

#### CannonOptions

| 选项        | 类型                       | 默认值          | 说明           |
| ----------- | -------------------------- | --------------- | -------------- |
| `gravity`   | `[number, number, number]` | `[0, -9.82, 0]` | 重力向量       |
| `fixedStep` | `number`                   | `1 / 60`        | 固定步长（秒） |
| 其余字段    | `WorldOptions`             | -               | 透传给 `World` |

#### 返回值

| 属性        | 类型                       | 说明            |
| ----------- | -------------------------- | --------------- |
| `world`     | `World`                    | Cannon 物理世界 |
| `step(dt?)` | `(delta?: number) => void` | 推进物理模拟    |
| `dispose()` | `() => void`               | 清空刚体与约束  |

## 使用示例

```vue
<script setup lang="ts">
import { useThreeJs } from '@oiij/three-js'
import { useCannon } from '@oiij/three-js/plugins'
import { Body, Box, Sphere, Vec3 } from 'cannon-es'
import { BoxGeometry, Mesh, MeshStandardMaterial, SphereGeometry } from 'three'
import { useTemplateRef } from 'vue'

const { scene, onLoop } = useThreeJs(useTemplateRef('canvas'))
const { world, step } = useCannon()

// 地面
const groundBody = new Body({ mass: 0, shape: new Box(new Vec3(5, 0.1, 5)) })
groundBody.position.set(0, -0.1, 0)
world.addBody(groundBody)

const ground = new Mesh(new BoxGeometry(10, 0.2, 10), new MeshStandardMaterial({ color: 0x808080 }))
scene.add(ground)

// 球体
const sphereBody = new Body({ mass: 1, shape: new Sphere(0.5) })
sphereBody.position.set(0, 5, 0)
world.addBody(sphereBody)

const sphere = new Mesh(new SphereGeometry(0.5), new MeshStandardMaterial({ color: 0xFF0000 }))
scene.add(sphere)

onLoop(({ delta }) => {
  step(delta)
  sphere.position.copy(sphereBody.position)
  sphere.quaternion.copy(sphereBody.quaternion)
})
</script>

<template>
  <div ref="canvas" style="width: 100%; height: 400px;" />
</template>
```
