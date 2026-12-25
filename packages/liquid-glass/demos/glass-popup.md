# GlassPopup

## 功能描述

整条浮层家族（Popover、Select、DropdownMenu、Menu）的地基：一块从触发器长出来的玻璃表面。

表面与打开它的控件是同一块液态玻璃——整块表面从触发器里膨胀出来，中间拉出一条脖颈，脖颈变细、断开，两端各挨一记回弹，列表项再一个接一个出现。关闭是同一段动画倒放。三种出场方式：

- `stretch`：表面整块从触发器长出，靠脖颈相连后断开（默认）。
- `morph`：触发器自己变成表面，表面再压在触发器上；触发器的文字化开消失，关闭后逐字回来。
- `grow`：触发器的玻璃直接长成表面，无论表面在上下左右哪一侧，关闭沿原路收回。

<demo vue="./glass-popup.vue" title="GlassPopup" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassPopup } from '@oiij/liquid-glass'
import { ref } from 'vue'

const open = ref(false)
</script>

<template>
  <GlassPopup v-model:open="open" :side-offset="12">
    <template #trigger="{ attrs }">
      <button v-bind="attrs" class="lg-popup__trigger">
        选项
      </button>
    </template>

    <template #content="{ close }">
      <div data-glass-list class="lg-popup__list">
        <button role="menuitem" class="lg-popup__item" :style="{ '--glass-i': 0 }" @click="close">
          重命名
        </button>
        <button role="menuitem" class="lg-popup__item" :style="{ '--glass-i': 1 }" @click="close">
          删除
        </button>
      </div>
    </template>
  </GlassPopup>
</template>
```

浮层内容通过 `Teleport` 挂到 `body`，用 `position: fixed` 贴着触发器定位，因此不会被父级的 `overflow: hidden` 裁掉。

## 出场方式

| 方式      | 说明                                                  | 适用               |
| --------- | ----------------------------------------------------- | ------------------ |
| `stretch` | 表面从触发器整块膨胀，脖颈相连后断开（默认）          | 下拉菜单、选择器   |
| `morph`   | 触发器自己变成表面，表面压在触发器上，需要配合 `over` | 气泡卡片、快捷操作 |
| `grow`    | 触发器玻璃直接长成表面，表面可以在任意一侧            | 菜单、行动列表     |

`morph` 时用 `over="center"` 让表面居中盖住触发器，`over="edge"` 则贴着触发器内侧边缘向外长；`from` 决定触发器被抛出的方向。

## Props

| 属性                  | 类型                                        | 默认值      | 说明                                 |
| --------------------- | ------------------------------------------- | ----------- | ------------------------------------ |
| `open`                | `boolean`                                   | -           | `v-model:open` 绑定值                |
| `defaultOpen`         | `boolean`                                   | `false`     | 非受控时的初始展开状态               |
| `placement`           | `'top' \| 'bottom' \| 'left' \| 'right'`    | `'bottom'`  | 相对触发器的方位，空间不够时自动翻转 |
| `align`               | `'start' \| 'center' \| 'end'`              | `'start'`   | 沿方位轴的对齐方式                   |
| `sideOffset`          | `number`                                    | `8`         | 与触发器的间距（px）                 |
| `opening`             | `'stretch' \| 'morph' \| 'grow'`            | `'stretch'` | 出场方式                             |
| `from`                | `'top' \| 'bottom'`                         | `'top'`     | `morph` 时触发器被抛出的方向         |
| `over`                | `'center' \| 'edge'`                        | -           | `morph` 时表面压在触发器上的方式     |
| `matchWidth`          | `boolean`                                   | `false`     | 表面与触发器等宽                     |
| `tempo`               | `'default' \| 'quick'`                      | -           | 局部快慢，不传时跟随页面             |
| `surface`             | `'hybrid' \| 'liquid' \| 'frosted'`         | `'hybrid'`  | 触发器（控制柄）的玻璃面             |
| `disabled`            | `boolean`                                   | `false`     | 禁用触发器                           |
| `haspopup`            | `'menu' \| 'listbox' \| 'dialog' \| 'true'` | `'dialog'`  | 触发器上的 `aria-haspopup`           |
| `autofocus`           | `boolean`                                   | `true`      | 键盘打开时把焦点移入浮层             |
| `closeOnOutsidePress` | `boolean`                                   | `true`      | 点击外部关闭                         |
| `closeOnEscape`       | `boolean`                                   | `true`      | 按 Esc 关闭                          |
| `contentClass`        | `string`                                    | -           | 内容容器的附加类名                   |

## Slots

| 插槽      | 参数              | 说明                                       |
| --------- | ----------------- | ------------------------------------------ |
| `trigger` | `{ attrs, open }` | 触发按钮；把 `attrs` 铺到自己的元素上即可  |
| `content` | `{ close, open }` | 浮层内容；`close()` 关闭并把焦点还给触发器 |

`attrs` 里包含 `aria-haspopup`、`aria-expanded`、`aria-controls`、`onClick` 与 `onKeydown`（上下方向键打开）。

## 结构约定

- 内容根节点自动带上 `data-glass-popup`、`data-glass-skip`、`data-open`、`data-ending-style` 与 `data-side`，玻璃引擎据此判断开合与朝向。
- 列表容器加 `data-glass-list`（或 `role="listbox"` / `role="menu"`），每一项加 `role="option"` / `role="menuitem"` / `data-glass-item`，并用 `:style="{ '--glass-i': index }"` 标明它在出场队列里的位置。
- 任何需要“按下时点亮表面”的控件（比如浮层里的关闭按钮）加 `data-glass-pick`。
- 想要首尾相接、以字母为单位回来的标签，用 `GlassPopupText`。

## Events

| 事件          | 参数      | 说明                                     |
| ------------- | --------- | ---------------------------------------- |
| `update:open` | `boolean` | 展开状态变化后                           |
| `updateValue` | `boolean` | 展开状态变化后（与 `v-model:open` 同步） |

## 底层原语

需要自己拼结构（或实现 Select 这类复合组件）时，可以直接使用这些原语：

| 导出                       | 说明                                                                                |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `createGlassPopupMorph()`  | 创建形变控制器：`setTrigger(canvas)` / `setPanel(canvas, hold)` / `setTempo(tempo)` |
| `GlassPopupAnchor`         | 触发器的 canvas，必须是宿主元素的第一个子元素                                       |
| `GlassPopupList`           | 菜单 / 列表容器：写入 `role` 与 `data-glass-list`，负责方向键导航与条目收起         |
| `GlassPopupSurface`        | 表面的 canvas、hold 元素与投影元素，必须是内容根节点的第一批子元素                  |
| `GlassPopupText`           | 逐字回来的标签                                                                      |
| `usePopupPosition()`       | 计算浮层位置：翻转、对齐、视口内收边                                                |
| `SURFACE_CARD`             | 表面的玻璃参数，传给 `GlassCard` 可让子菜单与表面同材质                             |
| `ensureGlassPopupStyles()` | 注入浮层所需的样式表（每个页面一次）                                                |

## 行为说明

- 鼠标按下不会立刻打开：按住时触发器被指针拖动、膨胀，松手才打开，与上游一致。
- 键盘（Enter / Space / 上下方向键）打开时不做形变动画，直接到位；关闭时把焦点还给触发器。
- 焦点是在表面真的站住之后才交下去的：入场期间元素虽然已在 DOM 里，`focus()` 会落空，所以逐帧重试到元素接住焦点为止（最多 40 帧）；期间你自己把焦点挪到别处，它就不再抢。
- 点击外部或按 Esc 关闭；关闭动画结束后才卸载内容，玻璃完全收回触发器。
- 没有 WebGL2 时内容退化为普通磨砂面板，触发器保留 CSS 外观。
- `prefers-reduced-motion: reduce` 下弹簧动画停止，标签逐字动画降级为淡入。
- 表面自带投影与边线：投影是 CSS 的（`[data-glass-card-shadow]`，浅色 `0 20px 48px rgb(0 0 0 / .105)` + `0 3px 10px rgb(0 0 0 / .045)`，暗色换成一层 `0 22px 55px rgb(0 0 0 / .34)`），随玻璃膨胀同步撑开；边线画在玻璃上（1px，浅色黑 10%、暗色白 16%），所以生长中的 blob 也带边，不会露出矩形的方角。玻璃没起来时这两样由 `[data-glass-off]` 的兜底边框与投影接管。
