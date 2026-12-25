# GlassToast

## 功能描述

页面上的一条消息。页面先朝它要站的位置倾身过去，提示条从那块地方升起来，页面松开时荡出一圈涟漪；新的压在旧的上面。按一下那一摞就展开成一张列表，列表头上两个玻璃按钮：一个收起（折回一摞），一个全部清除。每条可以拖走、点角上的叉关掉，或者等它自己走。

玻璃与 Dialog 面板、Popup 表面、手风琴是同一套取值：60% 底色 + 10.25px 磨砂，没有自己的光——提示条是一块表面。

<demo vue="./glass-toast.vue" title="GlassToast" />

## 用法

```vue
<script setup lang="ts">
import { GlassToaster, toast } from '@oiij/liquid-glass'
</script>

<template>
  <GlassToaster />
  <button @click="toast('事件已创建')">创建</button>
</template>
```

`<GlassToaster />` 在应用根部放一次，之后任何地方都能 `toast()`。

```ts
toast('事件已创建')
toast.success('已保存', { description: '周五 10:00' })
toast('已归档', { action: { label: '撤销', onClick: restore } })
toast('发布中…', { duration: 0, action: { label: '发布', onClick: publish } }) // Promise 期间按钮 pending、提示条不超时
toast.promise(save(), { loading: '保存中…', success: '已保存', error: '保存失败' })
```

## GlassToaster Props

| 属性         | 类型                              | 默认值     | 说明                                                   |
| ------------ | --------------------------------- | ---------- | ------------------------------------------------------ |
| `toaster`    | `GlassToasterStore`               | `toastStore` | 用哪个队列，一般不用传                               |
| `side`       | `'top' \| 'bottom'`               | `'top'`    | 靠哪条边                                               |
| `align`      | `'start' \| 'center' \| 'end'`    | `'end'`    | 靠哪一头                                               |
| `offset`     | `number`                          | `16`       | 离屏幕边多远（px），已含安全区                         |
| `maxVisible` | `number`                          | `3`        | 一摞里同时摆几条；超出的最旧那条开始离开（走完离场动画才移除） |
| `expanded`   | `boolean`                         | `false`    | 一直保持展开成列表                                     |
| `title`      | `string`                          | -          | 展开后列表头左侧的名字                                 |
| `ariaLabel`  | `string`                          | -          | 这块区域给读屏的名字；不写就跟着 `title`，都没有时「通知」 |
| `labels`     | `{ less?: string, clear?: string }` | -        | 列表头两个按钮的字，默认「收起」「全部清除」           |
| `tint`       | `number`                          | `0.6`      | 提示条玻璃的底色覆盖程度（0–1）                        |
| `blur`       | `number`                          | `10.25`    | 提示条玻璃的磨砂程度（px）                             |
| `surface`    | `'frosted' \| 'hybrid' \| 'clear'` | -          | 提示条用哪套玻璃；不写就是本引擎的清透玻璃              |
| `optics`     | `GlassOptics`                     | -          | 微调提示条的玻璃                                       |
| `gather`     | `boolean`                         | `true`     | 到场时页面朝它倾身、松开时荡开一圈；`false` 时页面不动 |
| `shortcut`   | `string \| false`                 | `'F6'`     | 把焦点送进这一摞的键；`false` 关掉                    |
| `pendingAnnouncement` | `string`                 | -          | 动作的 Promise 在跑时读屏播的那一句；不传不播        |
| `container`  | `string \| HTMLElement`           | `'body'`   | 这一摞挂到哪儿（Teleport 目标）                      |

## GlassToast Props

| 属性     | 类型             | 默认值 | 说明                        |
| -------- | ---------------- | ------ | --------------------------- |
| `item`   | `GlassToastItem` | -      | 要显示的那条提示            |
| `index`  | `number`         | `0`    | 在队列里的序号，0 是最新的  |
| `shift`  | `number`         | `0`    | 往下挪多少 px               |
| `scale`  | `number`         | `1`    | 缩放                        |
| `behind` | `boolean`        | `false` | 一摞里被压住的那几条：高度锁成最新那条，只露一层边 |
| `front`  | `number`         | `0`    | 最新那条的高度（px），压住的几条都按这个高 |
| `wait`   | `number`         | `0`    | 等页面倾身的那段（ms）      |
| `tint`   | `number`         | `0.6`  | 玻璃底色覆盖程度            |
| `blur`   | `number`         | `10.25` | 玻璃磨砂程度（px）         |
| `surface` | `'frosted' \| 'hybrid' \| 'clear'` | - | 用哪套玻璃；不写就是清透玻璃 |
| `optics` | `GlassOptics`    | -      | 微调玻璃                    |

单独用 `GlassToast` 是给完全自定义的渲染留的口子；平时走 `GlassToaster` + `toast()`。

## 提示数据

| 字段          | 类型                  | 说明                                                     |
| ------------- | --------------------- | -------------------------------------------------------- |
| `id`          | `string`              | 唯一标识，同 id 再推是更新而不是叠一条                   |
| `type`        | `GlassToastType`      | `default` / `success` / `info` / `warning` / `error` / `loading` |
| `title`       | `string`              | 主文字                                                   |
| `description` | `string`              | 次文字                                                   |
| `action`      | `GlassToastActionData` | 动作按钮（`label`、`href`、`onClick` / `onAction`）     |
| `cancel`      | `GlassToastCancelData` | 文字形态的关闭按钮（`label`、`onClick` / `onCancel`）   |
| `duration`    | `number`              | 自动关闭的毫秒数，`0` 表示不自动关；默认 5000            |
| `data`        | `unknown`             | 自己的载荷：不参与默认渲染，只在自定义渲染里取用          |

`onClick` 返回 Promise 时按钮保持 pending（`aria-busy`、透明度 0.6），那段时间提示条也不超时；`cancel` 的那件事跑完才关。

## 组合式部件

默认那套内容是拼出来的，也可以自己摆：`#toast` 插槽拿到那一条，四个部件从 `<GlassToast>` 的上下文里自己取数据。

```vue
<GlassToaster :toaster="inbox" title="收件箱" aria-label="收件箱消息">
  <template #toast="{ item }">
    <span class="tag">{{ item.data.folder }}</span>
    <GlassToastTitle />
    <GlassToastDescription />
    <GlassToastAction />
    <GlassToastClose />
  </template>
</GlassToaster>
```

| 部件                     | 说明                                                         |
| ------------------------ | ------------------------------------------------------------ |
| `GlassToastTitle`        | 标题；不给插槽就写 `item.title`                              |
| `GlassToastDescription`  | 描述；不给插槽就写 `item.description`，都没有时整行不画      |
| `GlassToastAction`       | 动作按钮；给 `href` 就是链接，处理函数返回 Promise 就 pending |
| `GlassToastClose`        | 文字形态的关闭钮；先跑 `cancel` 再关                          |

四个部件只能放在 `<GlassToast>` 里（`<GlassToast>` 默认插槽里也一样），单独用会抛错。

## 队列 API

| 方法 / 属性           | 说明                                                    |
| --------------------- | ------------------------------------------------------- |
| `toast(title, opts?)` | 推一条，返回它的 id                                     |
| `toast.success/info/warning/error/loading(title, opts?)` | 带类型的快捷入口            |
| `toast.dismiss(id?)`  | 请走一条（传 id）或全部（不传）                         |
| `toast.update(id, patch)` | 就地改内容与类型，并重新起表                       |
| `toast.promise(work, words)` | 加载中 → 成功 / 失败，三种文案都可给函数      |
| `createToaster({ duration, max })` | 建第二个互不干扰的队列                      |

## 行为说明

- 新的那条永远贴着屏幕边：`side="top"` 时在最上面、`side="bottom"` 时在最下面，旧的往屏幕内侧退，每层让出 10px、缩 5%。
- 展开时头部永远在最内侧（也就是列表顶端），无论贴的是哪条边；第一条与头部之间只隔 10px，所以头部那层磨砂朝列表一侧只探 16px。
- 悬停或键盘焦点落在一条上面时，它的计时停下；离开后重新给一整段。指针停在头部（或焦点在头部的按钮上）时，整摞一起停表。
- 头部两个按钮平时是「收起」这个词和一支叉；指针或焦点够到叉上时，叉展开成「全部清除」，收起折回箭头——够到之前它一直是词。
- 掉到只剩一条时，头部不硬切：先淡出并往上收 8px，320ms 后才从 DOM 里退场，这段时间里它既不可点也不进焦点。
- 到时间的那条会先糊掉、略微长大再淡出，而不是直接消失；一摞里被压住的那几条看不到内容，展开时才连内容一起淡入。
- 超出 `maxVisible` 的最旧那条走的是离场动画，动画播完才被移除。
- 拖走出三分之一宽才算走，否则弹回来；竖直方向的手势留给页面自己滚动。
- 每来一条，读屏会播报它（`aria-live="polite"`，同一句不重复）；动作的 Promise 在跑时，如果配了 `pendingAnnouncement` 就再播那一句。`Esc` 请走最新那条，`F6`（或 `shortcut` 指定的键）把焦点送到头部按钮或最新那条角上的叉。
- 页面上同时只有一个位置有消息：别处的位置来了一条新提示，这里的会被请走。要两处同时有，各自建一个队列（`createToaster()`）。
- `prefers-reduced-motion: reduce` 时只剩下淡入淡出，位置变化与拖尾都不动。
- 没有 WebGL2 时就是一块磨砂板，页面也不倾身。
