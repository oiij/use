# UseContextMenu

## 功能描述

**UseContextMenu** 是一个用于创建自定义右键菜单的 Vue 组合式函数，它可以监听元素的右键点击事件，阻止默认右键菜单，并显示自定义的右键菜单，同时提供了菜单的显示/隐藏控制和点击位置坐标。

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

<demo vue="./use-context-menu.vue" title="UseContextMenu" />

## API

### `useContextMenu(templateRef?, options?)`

创建右键菜单。右键监听、外部点击关闭、`Esc` 关闭都通过 VueUse 的 `useEventListener` / `onClickOutside` / `onKeyStroke` 注册，随组件作用域自动解绑。

#### 参数

| 参数          | 类型                              | 说明                                                   |
| ------------- | --------------------------------- | ------------------------------------------------------ |
| `templateRef` | `MaybeComputedElementRef<HTMLElement>` | 触发右键菜单的元素引用，支持 ref / computed / getter / 组件实例 |
| `options`     | `UseContextMenuOptions`           | 配置选项                                               |

#### UseContextMenuOptions

| 选项                 | 类型                              | 默认值           | 说明                                                                 |
| -------------------- | --------------------------------- | ---------------- | -------------------------------------------------------------------- |
| `closeOnClickOutside` | `boolean`                        | `true`           | 是否在点击外部时关闭                                                  |
| `closeOnEscape`       | `boolean`                        | `true`           | 是否在按 `Esc` 时关闭                                                 |
| `offset`              | `{ x: number, y: number }`       | `{ x: 0, y: 0 }` | 菜单位置偏移量                                                        |
| `menuRef`             | `MaybeComputedElementRef<HTMLElement>` | -           | 菜单元素引用。传入后改用 `onClickOutside` 判定，点在菜单内部不会关闭；省略时退化为全局 click 监听 |

#### 返回值

| 属性                      | 类型            | 说明                     |
| ------------------------- | --------------- | ------------------------ |
| `show`                    | `Ref<boolean>`  | 菜单是否显示             |
| `x`                       | `Ref<number>`   | 菜单 X 坐标              |
| `y`                       | `Ref<number>`   | 菜单 Y 坐标              |
| `hide()`                  | `Function`      | 隐藏菜单                 |
| `contextMenuEvent(event)` | `Function`      | 在鼠标位置显示菜单       |

## 类型定义

```ts
export type UseContextMenuReturns = {
  /**
   * 菜单 X 坐标
   */
  x: Ref<number>
  /**
   * 菜单 Y 坐标
   */
  y: Ref<number>
  /**
   * 菜单是否显示
   */
  show: Ref<boolean>
  /**
   * 隐藏菜单
   */
  hide: () => void
  /**
   * 在鼠标位置显示菜单
   */
  contextMenuEvent: (event: MouseEvent) => void
}

export type UseContextMenuOptions = {
  /** 是否在点击外部时关闭上下文菜单，默认为 true */
  closeOnClickOutside?: boolean
  /** 是否在按 ESC 键时关闭上下文菜单，默认为 true */
  closeOnEscape?: boolean
  /** 上下文菜单的偏移量，默认为 { x: 0, y: 0 } */
  offset?: {
    x: number
    y: number
  }
  /** 菜单元素引用，传入后点在菜单内部不会关闭菜单 */
  menuRef?: MaybeComputedElementRef<HTMLElement>
}

export declare function useContextMenu(
  templateRef?: MaybeComputedElementRef<HTMLElement>,
  options?: UseContextMenuOptions,
): UseContextMenuReturns
```

## 使用示例

### 基础用法

```vue
<script setup>
import { useContextMenu } from '@oiij/use'
import { ref } from 'vue'

const containerRef = ref()
const { show, x, y, hide } = useContextMenu(containerRef)
</script>

<template>
  <div ref="containerRef">
    右键点击此处
  </div>
  <div v-if="show" class="context-menu" :style="{ left: `${x}px`, top: `${y}px` }">
    <div @click="hide">
      选项1
    </div>
    <div @click="hide">
      选项2
    </div>
  </div>
</template>

<style>
.context-menu {
  position: fixed;
  background: white;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}
</style>
```

### 手动控制

```vue
<script setup>
import { useContextMenu } from '@oiij/use'

const { show, x, y, contextMenuEvent, hide } = useContextMenu()

function handleRightClick(event) {
  contextMenuEvent(event)
}
</script>

<template>
  <div @contextmenu="handleRightClick">
    右键点击
  </div>
  <div v-if="show" class="menu">
    <button @click="hide">
      关闭
    </button>
  </div>
</template>
```
