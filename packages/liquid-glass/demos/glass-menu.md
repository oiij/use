# GlassMenu

## 功能描述

菜单：触发器的玻璃直接长成菜单（`opening: 'grow'`）。按下时按钮的轮廓朝菜单所在的方向倾泻，标签淡出，菜单项随玻璃展开出现在下面；关闭沿原路收回，收了一半再打开会从当前位置继续。支持分组、勾选、单选、快捷键与子菜单。

<demo vue="./glass-menu.vue" title="GlassMenu" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassMenu, GlassMenuItem, GlassMenuSeparator } from '@oiij/liquid-glass'
import { ref } from 'vue'

const message = ref('')
</script>

<template>
  <GlassMenu>
    <template #trigger="{ attrs }">
      <button v-bind="attrs" type="button" class="lg-popup__trigger">
        ⋯ 视图
      </button>
    </template>

    <template #default>
      <GlassMenuItem :index="0" shortcut="⌘R" @click="message = '已刷新'">
        刷新
      </GlassMenuItem>
      <GlassMenuSeparator :index="1" />
      <GlassMenuItem :index="2" destructive @click="message = '已删除'">
        删除
      </GlassMenuItem>
    </template>
  </GlassMenu>
</template>
```

## Props

| 属性           | 类型                                     | 默认值     | 说明                     |
| -------------- | ---------------------------------------- | ---------- | ------------------------ |
| `open`         | `boolean`                                | -          | `v-model:open` 绑定值    |
| `defaultOpen`  | `boolean`                                | `false`    | 非受控时的初始展开状态   |
| `placement`    | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | 菜单相对触发器的方位     |
| `align`        | `'start' \| 'center' \| 'end'`           | `'start'`  | 沿方位轴的对齐方式       |
| `sideOffset`   | `number`                                 | `8`        | 与触发器的间距（px）     |
| `tempo`        | `'default' \| 'quick'`                   | -          | 局部快慢，不传时跟随页面 |
| `surface`      | `'hybrid' \| 'liquid' \| 'frosted'`      | `'hybrid'` | 触发器（控制柄）的玻璃面 |
| `disabled`     | `boolean`                                | `false`    | 禁用触发器               |
| `contentClass` | `string`                                 | -          | 内容容器的附加类名       |

## Slots

| 插槽      | 参数              | 说明                                      |
| --------- | ----------------- | ----------------------------------------- |
| `trigger` | `{ attrs, open }` | 触发按钮；把 `attrs` 铺到自己的元素上即可 |
| `default` | `{ close, open }` | 菜单内容；`close()` 关闭并归还焦点        |

## 子组件

| 组件                    | 说明                                                                    |
| ----------------------- | ----------------------------------------------------------------------- |
| `GlassMenuItem`         | 动作行，支持 `index`、`destructive`、`disabled`、`shortcut`、`keepOpen` |
| `GlassMenuCheckboxItem` | 开关行，`v-model` 绑定勾选状态，`keepOpen` 默认 `true`                  |
| `GlassMenuRadioGroup`   | 单选组，`v-model` 绑定选中值                                            |
| `GlassMenuRadioItem`    | 单选组里的一项，`value` 为该组内的值                                    |
| `GlassMenuGroup`        | 把若干条目归为一组                                                      |
| `GlassMenuLabel`        | 组的标题                                                                |
| `GlassMenuShortcut`     | 行尾的快捷键文字（也可以用 `GlassMenuItem` 的 `shortcut`）              |
| `GlassMenuSeparator`    | 分隔线                                                                  |
| `GlassMenuSub`          | 子菜单，包含触发器与内容                                                |
| `GlassMenuSubTrigger`   | 打开子菜单的行（悬停或点击）                                            |
| `GlassMenuSubContent`   | 子菜单卡片，与菜单表面同材质，出现在行的右侧                            |

所有条目组件都接受 `index`（出场队列里的位置，从 0 开始）。

## 键盘操作

| 按键                    | 行为                     |
| ----------------------- | ------------------------ |
| `ArrowDown` / `ArrowUp` | 打开菜单；展开后移动焦点 |
| `Home` / `End`          | 跳到第一项 / 最后一项    |
| `Enter` / `Space`       | 触发当前条目             |
| `Esc`                   | 关闭并把焦点还给触发器   |
| `ArrowLeft`             | 在子菜单里退回上一级     |
| 字母键                  | 按文字前缀快速定位       |

## 行为说明

- 菜单是 `role="menu"`，动作行是 `role="menuitem"`，勾选与单选行是 `role="menuitemcheckbox"` / `role="menuitemradio"`。
- 勾选行默认保持菜单展开；动作行与单选行点击后关闭菜单。
- 子菜单卡片使用 `SURFACE_CARD` 的玻璃参数，与菜单表面一致；指针从行移进卡片有 160ms 的缓冲。
- 没有 WebGL2 时退化为普通磨砂列表。
