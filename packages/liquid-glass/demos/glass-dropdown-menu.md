# GlassDropdownMenu

## 功能描述

下拉菜单：菜单与打开它的控件是同一块液态玻璃——列表从控件里膨胀出来，靠脖颈相连后断开，动作一个接一个出现；关闭是同一段动画倒放。传 `over` 则改为触发器自己变成菜单（`morph`）。

<demo vue="./glass-dropdown-menu.vue" title="GlassDropdownMenu" />

## 基本使用

```vue
<script setup lang="ts">
import {
  GlassDropdownMenu,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
} from '@oiij/liquid-glass'
</script>

<template>
  <GlassDropdownMenu>
    <template #trigger="{ attrs }">
      <button v-bind="attrs" type="button" class="lg-popup__trigger">
        操作
      </button>
    </template>

    <template #default>
      <GlassDropdownMenuItem :index="0">
        重命名
      </GlassDropdownMenuItem>
      <GlassDropdownMenuItem :index="1">
        创建副本
      </GlassDropdownMenuItem>
      <GlassDropdownMenuSeparator :index="2" />
      <GlassDropdownMenuItem :index="3" destructive>
        删除
      </GlassDropdownMenuItem>
    </template>
  </GlassDropdownMenu>
</template>
```

## Props

| 属性           | 类型                                     | 默认值     | 说明                                       |
| -------------- | ---------------------------------------- | ---------- | ------------------------------------------ |
| `open`         | `boolean`                                | -          | `v-model:open` 绑定值                      |
| `defaultOpen`  | `boolean`                                | `false`    | 非受控时的初始展开状态                     |
| `over`         | `'center' \| 'edge'`                     | -          | 触发器自己变成菜单；不传则从触发器整块长出 |
| `from`         | `'top' \| 'bottom'`                      | `'top'`    | `morph` 时表面的入场方向                   |
| `placement`    | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | 菜单相对触发器的方位                       |
| `align`        | `'start' \| 'center' \| 'end'`           | `'center'` | 沿方位轴的对齐方式                         |
| `sideOffset`   | `number`                                 | `12` / `0` | 与触发器的间距；`morph` 时默认 0           |
| `tempo`        | `'default' \| 'quick'`                   | -          | 局部快慢，不传时跟随页面                   |
| `surface`      | `'hybrid' \| 'liquid' \| 'frosted'`      | `'hybrid'` | 触发器（控制柄）的玻璃面                   |
| `disabled`     | `boolean`                                | `false`    | 禁用触发器                                 |
| `contentClass` | `string`                                 | -          | 内容容器的附加类名                         |

## Slots

| 插槽      | 参数              | 说明                                      |
| --------- | ----------------- | ----------------------------------------- |
| `trigger` | `{ attrs, open }` | 触发按钮；把 `attrs` 铺到自己的元素上即可 |
| `default` | `{ close, open }` | 菜单条目；`close()` 关闭并归还焦点        |

## 子组件

### GlassDropdownMenuItem

| 属性          | 类型      | 默认值  | 说明                        |
| ------------- | --------- | ------- | --------------------------- |
| `index`       | `number`  | -       | 出场队列里的位置，从 0 开始 |
| `destructive` | `boolean` | `false` | 危险操作，用红色显示        |
| `disabled`    | `boolean` | `false` | 禁用该项                    |
| `keepOpen`    | `boolean` | `false` | 点击后保持菜单展开          |

点击条目会自动收起菜单（`keepOpen` 时除外），并把焦点还给触发器；`@click` 与内部收起同时生效。

### GlassDropdownMenuSeparator

| 属性    | 类型     | 默认值 | 说明                        |
| ------- | -------- | ------ | --------------------------- |
| `index` | `number` | -      | 出场队列里的位置，从 0 开始 |

## 键盘操作

| 按键                    | 行为                     |
| ----------------------- | ------------------------ |
| `ArrowDown` / `ArrowUp` | 打开菜单；展开后移动焦点 |
| `Home` / `End`          | 跳到第一项 / 最后一项    |
| `Enter` / `Space`       | 触发当前条目             |
| `Esc`                   | 关闭并把焦点还给触发器   |
| 字母键                  | 按文字前缀快速定位       |

## 行为说明

- 列表是 `role="menu"`，条目是 `role="menuitem"`，分隔线是 `role="separator"` 并带 `data-glass-item`，随列表一起排队出现。
- 条目复用浮层的 `.lg-popup__item` 外观，`--glass-i` 决定它在出场队列里的位置。
- 没有 WebGL2 时退化为普通磨砂列表。
