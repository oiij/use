# GlassSelect

## 功能描述

下拉选择器：列表与触发器是同一块液态玻璃，列表从整个按钮里膨胀出来，中间拉出脖颈、变细、断开，选项一个接一个出现；关闭是同一段动画倒放。

<demo vue="./glass-select.vue" title="GlassSelect" />

## 基本使用

```vue
<script setup lang="ts">
import type { GlassSelectOption } from '@oiij/liquid-glass'
import { GlassSelect } from '@oiij/liquid-glass'
import { ref } from 'vue'

const options: GlassSelectOption[] = [
  { value: 'standard', label: '标准配送' },
  { value: 'express', label: '加急配送' },
  { value: 'pickup', label: '到店自取', disabled: true },
]

const value = ref<string | null>(null)
</script>

<template>
  <GlassSelect v-model:value="value" label="配送方式" placeholder="选择一种" :options="options" />
</template>
```

## Props

| 属性           | 类型                                     | 默认值     | 说明                     |
| -------------- | ---------------------------------------- | ---------- | ------------------------ |
| `value`        | `string \| null`                         | -          | `v-model:value` 绑定值   |
| `defaultValue` | `string \| null`                         | `null`     | 非受控时的初始值         |
| `options`      | `GlassSelectOption[]`                    | -          | 选项列表                 |
| `label`        | `string`                                 | -          | 字段标签                 |
| `placeholder`  | `string`                                 | `''`       | 未选中时显示的文字       |
| `disabled`     | `boolean`                                | `false`    | 禁用整个选择器           |
| `name`         | `string`                                 | -          | 选中值随表单提交的字段名 |
| `placement`    | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | 列表相对触发器的方位     |
| `sideOffset`   | `number`                                 | `12`       | 列表与触发器的间距（px） |
| `tempo`        | `'default' \| 'quick'`                   | -          | 局部快慢，不传时跟随页面 |
| `surface`      | `'hybrid' \| 'liquid' \| 'frosted'`      | `'hybrid'` | 触发器（控制柄）的玻璃面 |
| `contentClass` | `string`                                 | -          | 列表容器的附加类名       |
| `search`       | `string`                                 | -          | 传了就有搜索框，值即 placeholder 与无障碍名称 |
| `empty`        | `string`                                 | `'无匹配项'` | 搜索零命中时的文案     |

### GlassSelectOption

| 字段       | 类型      | 说明                      |
| ---------- | --------- | ------------------------- |
| `value`    | `string`  | 选中后写入 `v-model` 的值 |
| `label`    | `string`  | 显示的文字                |
| `disabled` | `boolean` | 禁用该项                  |

## Events

| 事件           | 参数             | 说明                              |
| -------------- | ---------------- | --------------------------------- |
| `update:value` | `string \| null` | 选中值变化后                      |
| `change`       | `string \| null` | 选中值变化后                      |
| `updateValue`  | `string \| null` | 选中值变化后（与 `v-model` 同步） |

## 键盘操作

| 按键                    | 行为                         |
| ----------------------- | ---------------------------- |
| `ArrowDown` / `ArrowUp` | 打开列表；展开后上下移动高亮 |
| `Home` / `End`          | 跳到第一项 / 最后一项        |
| `Enter` / `Space`       | 选中当前高亮项并关闭         |
| `Esc`                   | 关闭并把焦点还给触发器       |
| 字母键                  | 按文字前缀快速定位           |

## 行为说明

- 触发器是 `combobox`（由 GlassPopup 写入 `aria-haspopup="listbox"`、`aria-expanded`、`aria-controls`），列表是 `listbox`，选项是 `option` 并带 `aria-selected`。
- 列表与触发器等宽（`matchWidth`），出场时从按钮的宽度长出。
- 传入 `name` 时渲染一个隐藏 input，选中值随表单提交。
- 高亮只有一个来源：打开时停在当前值上，指针在列表里一移动，键盘那条就让位给 `:hover`；指针移出列表、或者用方向键 / Home / End / 打字，高亮又跟着键盘走。
- 没有 WebGL2 时退化为普通磨砂列表。
