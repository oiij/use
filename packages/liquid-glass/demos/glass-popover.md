# GlassPopover

## 功能描述

气泡卡片：触发器自己变成表面（`opening: 'morph'`），表面压在触发器上展开，触发器上的文字化开消失，关闭后逐字回来。内容是任意节点。

<demo vue="./glass-popover.vue" title="GlassPopover" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassPopover, GlassPopupText } from '@oiij/liquid-glass'
import { ref } from 'vue'

const label = ref('提醒我')
</script>

<template>
  <GlassPopover title="提醒我" description="只会提醒一次。">
    <template #trigger="{ attrs }">
      <button v-bind="attrs" type="button" class="lg-popup__trigger">
        <GlassPopupText :text="label" />
      </button>
    </template>

    <template #default="{ close }">
      <button type="button" data-glass-pick class="lg-popover__action" @click="label = '一小时后'; close()">
        一小时后
      </button>
    </template>
  </GlassPopover>
</template>
```

`GlassPopover` 是 [GlassPopup](./glass-popup.md) 的 `morph` 预设：换掉出场方式、默认压在触发器上，并补上标题、说明与动作按钮的排版。

## Props

| 属性                  | 类型                                     | 默认值     | 说明                             |
| --------------------- | ---------------------------------------- | ---------- | -------------------------------- |
| `open`                | `boolean`                                | -          | `v-model:open` 绑定值            |
| `defaultOpen`         | `boolean`                                | `false`    | 非受控时的初始展开状态           |
| `title`               | `string`                                 | -          | 标题                             |
| `description`         | `string`                                 | -          | 说明文字                         |
| `from`                | `'top' \| 'bottom'`                      | `'bottom'` | 表面的入场方向                   |
| `over`                | `'center' \| 'edge'`                     | `'center'` | 表面压在触发器上的方式           |
| `placement`           | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | `over="edge"` 时表面从哪一侧长出 |
| `align`               | `'start' \| 'center' \| 'end'`           | `'center'` | 沿方位轴的对齐方式               |
| `sideOffset`          | `number`                                 | `0`        | 表面与触发器的间距（px）         |
| `tempo`               | `'default' \| 'quick'`                   | -          | 局部快慢，不传时跟随页面         |
| `surface`             | `'hybrid' \| 'liquid' \| 'frosted'`      | `'hybrid'` | 触发器（控制柄）的玻璃面         |
| `disabled`            | `boolean`                                | `false`    | 禁用触发器                       |
| `closeOnOutsidePress` | `boolean`                                | `true`     | 点击浮层外部关闭                 |
| `closeOnEscape`       | `boolean`                                | `true`     | 按 Esc 关闭                      |
| `contentClass`        | `string`                                 | -          | 内容容器的附加类名               |

## Slots

| 插槽      | 参数              | 说明                                       |
| --------- | ----------------- | ------------------------------------------ |
| `trigger` | `{ attrs, open }` | 触发按钮；把 `attrs` 铺到自己的元素上即可  |
| `default` | `{ close, open }` | 浮层内容；`close()` 关闭并把焦点还给触发器 |

## 样式类

| 类名                        | 说明                                       |
| --------------------------- | ------------------------------------------ |
| `lg-popup__trigger`         | 默认触发按钮外观，玻璃画出后自动褪去       |
| `lg-popover__action`        | 浮层里的动作按钮（随内容明暗自动适配底色） |
| `lg-popover__action--solid` | 主操作按钮，深色底                         |

## 行为说明

- 内容根节点由 GlassPopup 提供，自动带上 `data-open`、`data-ending-style` 与定位样式。
- 动作按钮加 `data-glass-pick`，按下时表面在落点亮起，与菜单选项一致。
- 关闭动画结束后才卸载内容，玻璃完全收回触发器；键盘打开时跳过形变、直接到位。
- 没有 WebGL2 时退化为普通磨砂面板。
