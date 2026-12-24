# GlassDialog

## 功能描述

模态对话框。遮罩是一层压暗并磨砂的页面，面板是同一套玻璃引擎画出的 38px 圆角液面：整层淡入，面板按一条带回弹的缩放曲线进场，关闭时更快更短。打开期间页面不可滚动、背景内容被设为 `inert`，焦点锁在面板内，关闭后还给触发它的元素。

<demo vue="./glass-dialog.vue" title="GlassDialog" />

## 基本使用

```vue
<script setup lang="ts">
import { GlassButton, GlassDialog, GlassDialogClose, GlassDialogFooter } from '@oiij/liquid-glass'
import { ref } from 'vue'

const open = ref(false)
</script>

<template>
  <GlassDialog
    v-model:open="open"
    title="邀请协作者"
    description="对方会收到一封邮件，点开后即可编辑这个工作区。"
  >
    <template #trigger="{ attrs }">
      <GlassButton v-bind="attrs">
        邀请协作者
      </GlassButton>
    </template>

    <template #footer>
      <GlassDialogFooter>
        <GlassDialogClose>取消</GlassDialogClose>
        <GlassDialogClose variant="solid">
          发送邀请
        </GlassDialogClose>
      </GlassDialogFooter>
    </template>
  </GlassDialog>
</template>
```

不传 `#trigger` 时用 `v-model:open` 自己控制；传了 `#trigger` 就把 `attrs` 铺到触发元素上（里面已经带好 `aria-haspopup`、`aria-expanded` 与点击展开）。

`size="alert"` 是更窄的短提示（20rem），按 alert 对话框的规矩来：`role="alertdialog"`、不响应点遮罩、打开时焦点落在操作区的第一个按钮（最不具破坏性的那个答案）。

## 操作区

`GlassDialogFooter` 是操作按钮的容器：两枚按钮等宽并排，超过两枚（或放不下）时反向堆叠，主操作在最上面；`stack` 可以手动指定。`GlassDialogClose` 是会自动关闭对话框的按钮，`variant` 决定样子，`value` 会随 `close` 事件带出。

| 属性       | 类型                                  | 默认值   | 说明                                        |
| ---------- | ------------------------------------- | -------- | ------------------------------------------- |
| `variant`  | `'quiet' \| 'solid' \| 'destructive'` | `quiet`  | 浅底 / 蓝底 / 红字                          |
| `value`    | `string`                              | -        | 关闭时随 `close` 事件带出的结果值           |
| `action`   | `(event: MouseEvent) => unknown`      | -        | 关闭前执行；返回 Promise 时等它结束再关     |
| `type`     | `'button' \| 'submit'`                | `button` | 配合 `<form method="dialog">` 时用 `submit` |
| `disabled` | `boolean`                             | `false`  | 禁用                                        |

`action` 返回 Promise 期间按钮带 `data-pending` 与 `aria-busy`，重复点击被挡住；Promise 失败则停在原地、不关闭。`GlassDialogClose` 需要在 `GlassDialog` 的插槽里才会关闭面板，单独摆出来只是一个按钮。

| `GlassDialogFooter` 属性 | 类型      | 默认值 | 说明                                 |
| ------------------------ | --------- | ------ | ------------------------------------ |
| `stack`                  | `boolean` | -      | 竖排堆叠；不传时子元素超过两个才堆叠 |

## 抽屉

`variant="sheet"` 换成贴底抽屉：面板通栏贴底、顶部 28px 圆角、最大 85dvh，带一条拖拽把手，向下拉过面板高度的 30%（或快速下滑）即关闭，`close` 原因记为 `drag`。不想要手势就传 `:drag-to-close="false"`。

```vue
<GlassDialog v-model:open="open" variant="sheet" title="分享这个工作区">
  <template #trigger="{ attrs }">
    <GlassButton v-bind="attrs">
      打开
    </GlassButton>
  </template>
  <p>这里放分享目标或小表单。</p>
</GlassDialog>
```

在抽屉上 `size` 不生效；Esc、点遮罩与滚动锁的行为和居中形态一致。

## 命令式确认

不想写模板时用 `confirmGlassDialog()`：打开一个 `alert` 尺寸的对话框，确认后 resolve `true`，取消、Esc、点遮罩都 resolve `false`，离场结束后自动卸载。按 alert 语义，打开时焦点落在「取消」上。

```ts
import { confirmGlassDialog } from '@oiij/liquid-glass'

const ok = await confirmGlassDialog({
  title: '删除这条记录？',
  description: '删除后无法恢复，相关附件也会一并移除。',
  confirmLabel: '删除',
  tone: 'danger',
})
if (ok)
  await remove()
```

| 选项           | 类型                   | 默认值  | 说明         |
| -------------- | ---------------------- | ------- | ------------ |
| `title`        | `string`               | -       | 标题         |
| `description`  | `string`               | -       | 说明文字     |
| `icon`         | `VNodeChild`           | -       | 标题上方图标 |
| `confirmLabel` | `string`               | `确定`  | 确认按钮文案 |
| `cancelLabel`  | `string`               | `取消`  | 取消按钮文案 |
| `tone`         | `'solid' \| 'danger'`  | `solid` | 确认按钮样式 |
| `size`         | `'default' \| 'alert'` | `alert` | 宽度         |

## Props

| 属性                  | 类型                                    | 默认值    | 说明                                                                  |
| --------------------- | --------------------------------------- | --------- | --------------------------------------------------------------------- |
| `open`                | `boolean`                               | -         | 展开状态（`v-model:open`）                                            |
| `defaultOpen`         | `boolean`                               | `false`   | 非受控时的初始状态                                                    |
| `size`                | `'default' \| 'alert'`                  | `default` | 宽度，`alert` 更窄且默认不响应点遮罩                                  |
| `variant`             | `'dialog' \| 'sheet'`                   | `dialog`  | 形态，`sheet` 为贴底抽屉                                              |
| `dragToClose`         | `boolean`                               | `true`    | 抽屉下拉关闭；仅 `variant="sheet"` 生效                               |
| `material`            | `'clear' \| 'tinted'`                   | `clear`   | 玻璃外观                                                              |
| `tint`                | `number`                                | `0.6`     | 玻璃底色的覆盖程度（0–1）                                             |
| `dim`                 | `number`                                | `0.3`     | 遮罩的不透明度（0–1）                                                 |
| `blur`                | `number`                                | `10.25`   | 遮罩的模糊量，单位 px                                                 |
| `optics`              | `GlassOptics`                           | -         | 微调玻璃：底色、描边、磨砂、弯曲与光                                  |
| `title`               | `string`                                | -         | 标题，同时作为 `aria-labelledby`                                      |
| `description`         | `string`                                | -         | 说明文字，同时作为 `aria-describedby`                                 |
| `icon`                | `VNodeChild`                            | -         | 标题上方的圆形图标                                                    |
| `closeOnEscape`       | `boolean`                               | `true`    | 按 Esc 关闭                                                           |
| `closeOnOutsidePress` | `boolean`                               | `true`    | 点遮罩关闭；`alert` 尺寸下始终不关                                    |
| `preventScroll`       | `boolean`                               | `true`    | 打开期间锁住页面滚动                                                  |
| `initialFocus`        | `string \| (() => HTMLElement \| null)` | -         | 初始焦点；不传时取 `[data-autofocus]`、首个可聚焦元素，最后是面板本身 |
| `restoreFocus`        | `boolean`                               | `true`    | 关闭后把焦点还给打开前的元素                                          |
| `surface` | `'frosted' \| 'hybrid' \| 'clear'` | - | 用哪套玻璃；不写是本引擎的清透玻璃（`liquid`） |

## Events

| 事件         | 参数                                               | 说明                                             |
| ------------ | -------------------------------------------------- | ------------------------------------------------ |
| `openChange` | `(open: boolean)`                                  | 展开状态变化                                     |
| `close`      | `(reason: GlassDialogCloseReason, value?: string)` | 即将关闭，带原因与 `GlassDialogClose` 的 `value` |
| `afterEnter` | -                                                  | 入场动画结束                                     |
| `afterLeave` | -                                                  | 离场动画结束                                     |

## Slots

| 插槽      | 参数              | 说明                                       |
| --------- | ----------------- | ------------------------------------------ |
| `trigger` | `{ attrs, open }` | 触发元素；把 `attrs` 铺到自己的元素上      |
| `default` | `{ close }`       | 正文，内容区独立滚动                       |
| `footer`  | `{ close }`       | 底部操作区，通常放一个 `GlassDialogFooter` |

## Expose

| 方法             | 说明                   |
| ---------------- | ---------------------- |
| `open()`         | 打开                   |
| `close(reason?)` | 关闭，默认原因 `close` |

## 类型定义

```ts
type GlassDialogSize = 'default' | 'alert'
type GlassDialogVariant = 'dialog' | 'sheet'
type GlassDialogCloseReason = 'close' | 'escape' | 'outside' | 'drag'
```

## 行为与无障碍

- `role="dialog"` + `aria-modal="true"`，标题与说明自动绑定 `aria-labelledby` / `aria-describedby`；
- Tab 在面板内首尾循环，焦点跑到面板外会被拉回；
- `body` 的直接子元素（除 Teleport 层外）在打开期间设为 `inert` 并带 `aria-hidden`，滚动锁同时补偿滚动条宽度，页面不会横跳；
- Esc、点遮罩、`close()` 都经过 `close` 事件，可按原因区分处理；`alert` 尺寸忽略点遮罩；
- `alert` 尺寸是 alert 对话框：`role="alertdialog"`，打开时焦点先落在操作区第一个按钮（最不具破坏性的答案），Tab 环绕与焦点归还照旧；
- 抽屉的拖拽把手只做增强：`touch-action: none` 跟手位移，松手时按 30% 高度或 220ms 内的快速下滑判定，未达阈值回弹归位；
- 遮罩自己带底色与模糊（`rgba(0, 0, 0 / dim)` + `backdrop-filter: blur(blur)`），淡入淡出也落在遮罩上，模糊采样的是页面本身，不会因为祖先的 `opacity` 被隔离；
- 开启减弱动效时只保留淡入淡出，面板不缩放；
- 没有 WebGL2 时退回一块磨砂面板：半透明白底（暗色为深底）+ `blur(16px)` 背景模糊 + 1px 发丝边，玻璃画出来后由 `[data-glass-ready]` 自动让位；
- 可以嵌套：后打开的层压在栈顶，只有最上层响应 Esc，下层在打开期间整体被设为 `inert`，逐层关闭时焦点按栈回退。

## 与上游的差异

上游 `GlassDialog` 依赖 `@ui-sdk/react/dialog`，拆成 `Trigger / Backdrop / Content / Title / Description / Footer / Close` 七个部件，并额外提供 `createDialogController` 与 `createConfirm`。这里没有引入该依赖：存在性、焦点陷阱、滚动锁与 `inert` 由组件自己用 Teleport + `Transition` 实现，对外收敛成一个组件 + 三个插槽 + 两个操作部件（`GlassDialogFooter` / `GlassDialogClose`）；关闭原因、`value`、`afterEnter` / `afterLeave` 是本包新增的。

还没对齐的：没有 `createDialogController` 那套控制器，命令式确认以 `confirmGlassDialog()` 提供；没有 `inline`（在定位容器内弹层）与 `modal={false}` 的非模态形态，永远是 Teleport 到 `body` 的固定层；没有把 `⌘ + .` 转成 Esc。抽屉形态合并进 `variant="sheet"`，由组件自己处理下拉手势。
