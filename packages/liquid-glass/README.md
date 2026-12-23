# @oiij/liquid-glass

[![NPM version](https://img.shields.io/npm/v/@oiij/liquid-glass)](https://www.npmjs.com/package/@oiij/liquid-glass)
[![MIT-license](https://img.shields.io/npm/l/@oiij/liquid-glass)](https://github.com/oiij/use/blob/main/packages/liquid-glass/LICENSE)

## 简介

基于单个 WebGL2 引擎绘制的 Vue 3 液态玻璃组件。玻璃会折射、弯曲并放大背后的页面内容，跟随指针膨胀，按住拖动时像凝胶一样拉伸。

样式由 `@oiij/css-render` 随包注入，使用方无需安装 UnoCSS 或 Tailwind。

## 特点

- **真实折射**：玻璃边缘弯曲背后的页面，而不是叠加半透明背景
- **两种外观**：`clear` 清透玻璃自动适配明暗；`tinted` 取宿主自身的 CSS 背景色
- **交互反馈**：悬停膨胀、按下放大、按住拖动跟随并回弹
- **文字切换**：标签变化时逐字从模糊中浮出，图标整体升起
- **优雅降级**：不支持 WebGL2 时保留宿主 CSS 外观；尊重 `prefers-reduced-motion`
- **样式自包含**：组件样式通过 `useStyle` 注入，`class` / `style` 仍可自由透传
- **整页转场**：`sweepPage` 在关键跳转时用一道波浪把旧页面推走，可挂在按钮或滑杆上
- **统一受控 API**：双向绑定统一用 `v-model:value`（浮层用 `v-model:open`），变更时同时触发 `update:value` 与 `updateValue`

## 安装

```bash
pnpm add @oiij/liquid-glass @oiij/css-render
```

## 依赖

- `vue`: ^3.5.0
- `@oiij/css-render`: workspace:^

## 快速开始

```vue
<script setup lang="ts">
import { GlassButton, GlassCard } from '@oiij/liquid-glass'
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <GlassButton>保存</GlassButton>
    <GlassButton material="tinted" class="bg-sky-500/60 text-white">
      着色玻璃
    </GlassButton>
  </div>

  <GlassCard>
    <h3>磨砂玻璃卡片</h3>
    <p>卡片背后的内容会被边缘弯曲，文字保持清晰。</p>
  </GlassCard>
</template>
```

## 受控用法

所有双向绑定组件统一使用 `v-model:value`（浮层类使用 `v-model:open`），值变化时同时触发 `update:value` 与 `updateValue`，两者参数一致，可任选其一监听：

```vue
<script setup lang="ts">
import { GlassInput, GlassSwitch } from '@oiij/liquid-glass'
import { ref } from 'vue'

const email = ref('')
const notify = ref(true)
</script>

<template>
  <GlassInput v-model:value="email" placeholder="Email" />
  <GlassSwitch v-model:value="notify" label="通知" @update:value="save" />

  <!-- 与 v-model:value 等价的展开写法 -->
  <GlassInput :value="email" @update:value="email = $event" />
</template>
```

非受控时用 `defaultValue` / `defaultChecked` / `defaultOpen` 提供初始值。

## 组件

### GlassButton

会随指针膨胀的玻璃按钮，支持图标插槽与标签切换动画。

| 属性           | 类型                              | 默认值   | 说明                                   |
| -------------- | --------------------------------- | -------- | -------------------------------------- |
| `material`     | `'clear' \| 'tinted'`             | `clear`  | 玻璃外观。`tinted` 从宿主 CSS 背景取色 |
| `size`         | `'sm' \| 'md' \| 'lg' \| 'xl'`    | `md`     | 高度 32 / 40 / 48 / 64 px              |
| `iconPosition` | `'start' \| 'end'`                | `end`    | 图标插槽的位置                         |
| `tint`         | `number`                          | `0.6`    | 清透玻璃的底色覆盖程度（0–1）          |
| `pull`         | `boolean`                         | `true`   | 按住拖动时是否跟随指针并拉伸           |
| `tag`          | `string`                          | `button` | 渲染的标签名，可传 `a` 等              |
| `type`         | `'button' \| 'submit' \| 'reset'` | `button` | 仅 `tag="button"` 时生效               |
| `tempo`        | `'default' \| 'quick'`            | -        | `quick` 时标签/图标切换使用更快的时长  |

| 插槽      | 说明                                 |
| --------- | ------------------------------------ |
| `default` | 按钮文字或内容                       |
| `icon`    | 图标内容，位置由 `iconPosition` 决定 |

```vue
<GlassButton size="lg" @click="save">
  保存
</GlassButton>

<GlassButton material="tinted" class="bg-emerald-600 text-white" @click="publish">
  <template #icon>
    <span aria-hidden="true">★</span>
  </template>
  发布
</GlassButton>
```

着色玻璃的通透程度由背景色自身的透明度决定，例如 `bg-sky-500/60`。

### GlassActionButton

把一次异步动作交给液滴：点击后按钮末端分离出一颗液滴，进行中它转动，成功时化开成勾。

| 属性           | 类型                          | 默认值  | 说明                                        |
| -------------- | ----------------------------- | ------- | ------------------------------------------- |
| `action`       | `() => unknown`               | -       | 必填；返回 Promise 时保持 pending 到 settle |
| `material`     | `'clear' \| 'tinted'`         | `clear` | 玻璃外观                                    |
| `size`         | `'sm' \| 'md' \| 'lg'`        | `md`    | 高度 32 / 40 / 48 px                        |
| `tint`         | `number`                      | -       | 底色覆盖程度（0–1）                         |
| `pendingLabel` | `VNodeChild`                  | -       | 进行中的标签，缺省沿用空闲标签              |
| `successLabel` | `VNodeChild`                  | -       | 成功后的标签                                |
| `errorLabel`   | `VNodeChild`                  | -       | 失败后、下次点击前的标签                    |
| `resetAfter`   | `number`                      | `0`     | 成功后多少毫秒回到空闲，`0` 表示一直保持    |
| `resetKey`     | `unknown`                     | -       | 传入新值立即回到空闲，并丢弃进行中的结果    |
| `sweep`        | `boolean \| GlassActionSweep` | `false` | 成功时接一段整页转场                        |
| `disabled`     | `boolean`                     | `false` | 禁用                                        |

| 事件    | 参数               | 说明                     |
| ------- | ------------------ | ------------------------ |
| `error` | `(error: unknown)` | 动作抛错或 reject 时触发 |

```vue
<GlassActionButton
  :action="save"
  pending-label="保存中"
  success-label="已保存"
  :reset-after="2000"
>
  保存
</GlassActionButton>
```

### GlassCard

背景内容被边缘弯曲的磨砂卡片。

| 属性       | 类型                  | 默认值  | 说明                           |
| ---------- | --------------------- | ------- | ------------------------------ |
| `material` | `'clear' \| 'tinted'` | `clear` | 玻璃外观                       |
| `tint`     | `number`              | `0.85`  | 底色覆盖程度（0–1）            |
| `blur`     | `number`              | `3`     | 背景磨砂程度，单位 px          |
| `live`     | `boolean`             | `false` | 卡片后有内容移动时逐帧重绘背景 |
| `optics`   | `GlassOptics`         | -       | 微调底色、描边、弯曲、光与阴影 |

```vue
<GlassCard class="w-80 p-6">
  卡片内容
</GlassCard>
```

### GlassBadge

玻璃徽标，静止时文字在玻璃里循环滚动，悬停加速。

| 属性       | 类型     | 默认值   | 说明                 |
| ---------- | -------- | -------- | -------------------- |
| `dotColor` | `string` | 文字颜色 | 文字之间分隔点的颜色 |
| `speed`    | `number` | `0.4`    | 静止时文字滚动速度   |
| `tint`     | `number` | `0.82`   | 底色覆盖程度（0–1）  |

```vue
<GlassBadge>
New
</GlassBadge>

<GlassBadge dot-color="#f43f5e">
12 条新消息
</GlassBadge>
```

### GlassButtonGroup

把几个动作放进同一块玻璃；整个组只占一个 Tab 停靠点，方向键在元素间移动。

| 属性          | 类型                         | 默认值       | 说明                     |
| ------------- | ---------------------------- | ------------ | ------------------------ |
| `orientation` | `'horizontal' \| 'vertical'` | `horizontal` | 排列方向                 |
| `size`        | `'sm' \| 'md' \| 'lg'`       | `md`         | 组内元素高度             |
| `material`    | `'clear' \| 'tinted'`        | `tinted`     | 玻璃外观                 |
| `tint`        | `number`                     | -            | 着色玻璃的底色覆盖程度   |
| `disabled`    | `boolean`                    | `false`      | 禁用组内全部元素         |
| `loop`        | `boolean`                    | `true`       | 方向键到头是否循环       |
| `tempo`       | `'default' \| 'quick'`       | -            | 切换动画时长             |
| `bare`        | `boolean`                    | `false`      | 不绘制玻璃，仅作外层容器 |

```vue
<GlassButtonGroup>
  <GlassButtonGroupItem reveal="归档">📦</GlassButtonGroupItem>
  <GlassButtonGroupSeparator />
  <GlassButtonGroupItem reveal="报告">📊</GlassButtonGroupItem>
</GlassButtonGroup>
```

配合 `GlassButtonGroupItem`、`GlassButtonGroupSeparator`、`GlassButtonGroupText` 使用；组中组时给外层加 `bare`。

### GlassLayer

框架无关的玻璃层，放在任意宿主元素中即可获得玻璃效果。

| 属性        | 类型                  | 默认值  | 说明                                 |
| ----------- | --------------------- | ------- | ------------------------------------ |
| `material`  | `'clear' \| 'tinted'` | `clear` | 玻璃外观                             |
| `tint`      | `number`              | `0.6`   | 清透玻璃的底色覆盖程度（0–1）        |
| `blur`      | `number`              | `0`     | 清透玻璃的背景磨砂，单位 px          |
| `live`      | `boolean`             | `false` | 逐帧重绘背景，用于有动画的背景       |
| `disabled`  | `boolean`             | `false` | 关闭玻璃，保留宿主原本的 CSS 外观    |
| `swell`     | `boolean`             | `true`  | 悬停膨胀、按下放大                   |
| `pull`      | `boolean`             | `true`  | 按住拖动跟随；`swell=false` 时不生效 |
| `pulse`     | `unknown`             | -       | 传入变化的计数器，玻璃应答一次“轻点” |
| `pulseHold` | `number`              | `0.16`  | 轻点停留时长，单位秒                 |
| `optics`    | `GlassOptics`         | -       | 光学微调                             |

```vue
<template>
  <div data-glass-host class="relative rounded-2xl p-6">
    <GlassLayer :tint="0.4" :blur="4" />
    <p>任意宿主内容</p>
  </div>
</template>
```

使用约定：

- `GlassLayer` 必须是宿主的**第一个子节点**
- 宿主需要 `data-glass-host`，并自行提供定位上下文
- 玻璃绘制完成后宿主会带上 `data-glass-ready`，并自动设置 `data-glass-tone="light|dark"`

### GlassSwap

标签或内容变化时的入场动画：纯文本逐字从模糊中浮出，其它内容整体升起。

```vue
<GlassSwap>
  {{ saved ? '已保存' : '保存' }}
</GlassSwap>
```

### GlassInput

玻璃输入框，带清透边框与清除液滴，校验失败时可横向抖动。

| 属性        | 类型                   | 默认值 | 说明                   |
| ----------- | ---------------------- | ------ | ---------------------- |
| `value`     | `string`               | -      | `v-model:value` 绑定值 |
| `size`      | `'sm' \| 'md' \| 'lg'` | `md`   | 高度 32 / 40 / 48 px   |
| `clearable` | `boolean`              | `true` | 有内容时显示清除按钮   |
| `shake`     | `boolean`              | `true` | 校验失败时横向抖动     |

值变化时触发 `update:value` 与 `updateValue`，点击清除额外触发 `clear`。

```vue
<GlassInput v-model:value="email" type="email" placeholder="Email" />
```

### GlassSearch

多层搜索字段：查询会同时打分并合并各层的结果，空字段停留片刻后，其余层会变成液滴从末端冒出来。

| 属性           | 类型                       | 默认值     | 说明                                                   |
| -------------- | -------------------------- | ---------- | ------------------------------------------------------ |
| `layers`       | `GlassSearchLayer[]`       | -          | 必填；层内的 `items` 会排序，`search` 的结果到达后并入 |
| `label`        | `string`                   | -          | 必填；字段的无障碍名称                                 |
| `placeholder`  | `string`                   | -          | 占位文案，放不下时循环流动                             |
| `action`       | `(item, layer) => unknown` | -          | 选中结果；返回 Promise 时等它结束再清空                |
| `defaultQuery` | `string`                   | `''`       | 非受控初始查询                                         |
| `defaultLayer` | `string \| null`           | `null`     | 初始只看这一层                                         |
| `layersAfter`  | `number`                   | `2000`     | 空字段聚焦/悬停多久后冒出液滴（ms）                    |
| `arrive`       | `boolean`                  | `false`    | 挂载时播放入场动画（略大、带模糊）                     |
| `empty`        | `string`                   | `没有结果` | 没有匹配时的提示                                       |
| `limit`        | `number`                   | `50`       | 最多同时列出的结果数                                   |
| `tempo`        | `'default' \| 'quick'`     | -          | `quick` 时展开/收起更快                                |

| 事件          | 参数                      | 说明                            |
| ------------- | ------------------------- | ------------------------------- |
| `queryChange` | `(query: string)`         | 查询变化（`v-model:query`）     |
| `layerChange` | `(layer: string \| null)` | 收窄到某一层（`v-model:layer`） |
| `action`      | `(item, layer)`           | 选中一条结果                    |

```vue
<script setup lang="ts">
import type { GlassSearchLayer } from '@oiij/liquid-glass'
import { GlassSearch } from '@oiij/liquid-glass'

const layers: GlassSearchLayer[] = [
  {
    value: 'pages',
    label: '页面',
    items: [{ value: 'start', label: '快速开始', description: '5 分钟' }],
  },
  {
    value: 'people',
    label: '成员',
    search: (query, signal) => fetch(`/api/people?q=${query}`, { signal }).then(r => r.json()),
  },
]
</script>

<template>
  <GlassSearch :layers="layers" label="搜索" placeholder="搜索页面、成员或命令" @action="go" />
</template>
```

`GlassSearchItem` 为 `{ value, label, description?, icon?, keywords?, disabled? }`，`GlassSearchLayer` 为 `{ value, label, icon, items?, search? }`；`search(query, signal)` 收到中止信号，改输入或换层会取消上一次请求。

### GlassSelect

下拉选择器，选项在玻璃表面中展开，支持键盘导航与首字母跳转。

```vue
<GlassSelect v-model:value="value" label="配送方式" placeholder="选择一种" :options="options" />
```

`options` 为 `{ value, label }[]`；`value` 为 `string | null`。

### GlassSlider

可以用指针拖动、也可以点击轨道跳转的玻璃滑块。

```vue
<GlassSlider v-model:value="volume" label="音量" :min="0" :max="100" :step="1" />
```

值变化时触发 `update:value` / `updateValue` 与 `change`。

### GlassSlideToConfirm

把危险的确认变成一次滑动：拇指走到末端才确认，中途松手会弹回原点。

| 属性            | 类型                         | 默认值  | 说明                                           |
| --------------- | ---------------------------- | ------- | ---------------------------------------------- |
| `label`         | `string`                     | -       | 必填；轨道里的指令，同时作为可访问名称         |
| `action`        | `() => unknown`              | -       | 必填；返回 Promise 时保持 pending 到 settle    |
| `pendingLabel`  | `string`                     | -       | 进行中写在旋转图标旁的文字                     |
| `successLabel`  | `string`                     | -       | 成功后写在旋转图标位置的文字                   |
| `errorLabel`    | `string`                     | -       | 失败后替换指令，直到下次滑动                   |
| `threshold`     | `number`                     | `0.9`   | 松手时拇指须走过的比例                         |
| `resetAfter`    | `number`                     | `0`     | 成功后多少毫秒轨道重新打开，`0` 一直保持       |
| `hint`          | `boolean`                    | `true`  | 被触碰前每隔几秒轻推一下拇指                   |
| `shimmer`       | `boolean`                    | `true`  | 标签变暗并反复掠过一道光带                     |
| `size`          | `'sm' \| 'md' \| 'lg'`       | `md`    | 尺寸                                           |
| `fillClassName` | `string`                     | -       | 覆盖填充色的类，如 `bg-emerald-500 text-white` |
| `fill`          | `boolean`                    | `true`  | 轨道上是否留填充色                             |
| `mirror`        | `boolean`                    | `false` | 按住时拇指边缘映出周围的页面                   |
| `sweep`         | `boolean \| GlassSlideSweep` | `false` | 确认时接一段整页转场                           |

| 事件    | 参数               | 说明                        |
| ------- | ------------------ | --------------------------- |
| `error` | `(error: unknown)` | 动作抛错或 reject，拇指弹回 |

```vue
<GlassSlideToConfirm
  label="滑动以发送 £240"
  :action="transfer"
  success-label="已发送"
  fill-class-name="bg-emerald-500 text-white"
/>
```

### GlassSwitch

带标签与说明的玻璃开关。

```vue
<GlassSwitch v-model:value="wifi" label="Wi-Fi" description="连接可用网络" />
```

`value` 为 `boolean`，非受控时用 `default-checked` 设置初始状态。

### GlassCheckbox

玻璃复选框，选中时对勾沿填充进度描绘。

```vue
<GlassCheckbox v-model:value="remember" label="记住我" />
```

### GlassTabs

带滑动玻璃镜片的标签栏，支持横向 / 纵向排列与三种尺寸。

```vue
<GlassTabs v-model:value="view" :options="views" />
```

`options` 为 `{ value, label, icon? }[]`，`T` 从 `value` 自动推断；切换时触发 `update:value` / `updateValue` 与 `change`。

### GlassPopup

浮层底座：内容 `Teleport` 到 `body`，用 `position: fixed` 贴着触发器，不会被父级 `overflow: hidden` 裁掉。出场方式有 `stretch`（默认）、`morph`（触发器自己变成表面，配合 `over`）与 `grow`。

```vue
<GlassPopup v-model:open="open" opening="morph" over="center">
  <template #trigger="{ attrs }">
    <button v-bind="attrs">提醒我</button>
  </template>

  <template #content="{ close }">
    <div data-glass-list class="lg-popup__list">
      <button role="menuitem" :style="{ '--glass-i': 0 }" @click="close">
        一小时后
      </button>
    </div>
  </template>
</GlassPopup>
```

内容容器加 `data-glass-list`（或 `role="listbox"` / `role="menu"`），每一项加 `role="menuitem"` / `role="option"` 并用 `--glass-i` 标明出场顺序，内容才会跟着玻璃一起入场。

### GlassPopover

气泡卡片，结构与 `GlassPopup` 一致，内容整体跟随玻璃淡入并缩放。

```vue
<GlassPopover v-model:open="open">
  <template #trigger="{ attrs }">
    <button v-bind="attrs">详情</button>
  </template>

  气泡内容
</GlassPopover>
```

### GlassMenu / GlassDropdownMenu

带玻璃菜单表面的菜单与下拉菜单，`v-model:open` 控制展开。配合 `GlassMenuItem`、`GlassMenuCheckboxItem`、`GlassMenuRadioGroup` + `GlassMenuRadioItem`、`GlassMenuLabel`、`GlassMenuGroup`、`GlassMenuSeparator`、`GlassMenuShortcut`、`GlassMenuSub` 使用。

```vue
<GlassMenu v-model:open="open">
  <template #trigger="{ attrs }">
    <button v-bind="attrs">视图</button>
  </template>

  <GlassMenuGroup>
    <GlassMenuLabel>显示</GlassMenuLabel>
    <GlassMenuCheckboxItem v-model:value="sidebar" :index="0">
      侧边栏
    </GlassMenuCheckboxItem>
  </GlassMenuGroup>

  <GlassMenuSeparator :index="1" />

  <GlassMenuRadioGroup v-model:value="sort">
    <GlassMenuRadioItem value="name" :index="2">
      名称
    </GlassMenuRadioItem>
  </GlassMenuRadioGroup>
</GlassMenu>
```

### GlassDialog

居中浮层或贴底抽屉：面板本身是玻璃，背后的页面被压暗并磨砂，打开期间焦点陷阱、滚动锁与 `inert` 都在组件内处理。

| 属性                    | 类型                                    | 默认值          | 说明                                                                    |
| ----------------------- | --------------------------------------- | --------------- | ----------------------------------------------------------------------- |
| `size`                  | `'default' \| 'alert'`                  | `default`       | `alert` 更窄，并按 alert 对话框语义（`role="alertdialog"`、点遮罩不关） |
| `variant`               | `'dialog' \| 'sheet'`                   | `dialog`        | 居中浮层或贴底抽屉                                                      |
| `dragToClose`           | `boolean`                               | `true`          | 抽屉向下拖动关闭，仅 `sheet` 生效                                       |
| `material` / `tint`     | `'clear' \| 'tinted'` / `number`        | `clear` / `0.6` | 玻璃外观与底色覆盖程度                                                  |
| `dim` / `blur`          | `number`                                | `0.3` / `10.25` | 遮罩的不透明度与模糊量（px）                                            |
| `optics`                | `GlassOptics`                           | -               | 光学微调                                                                |
| `title` / `description` | `string`                                | -               | 标题与说明，同时绑定 `aria-labelledby` / `aria-describedby`             |
| `icon`                  | `VNodeChild`                            | -               | 标题上方的圆形图标                                                      |
| `closeOnEscape`         | `boolean`                               | `true`          | 按 Esc 关闭                                                             |
| `closeOnOutsidePress`   | `boolean`                               | `true`          | 点遮罩关闭；`alert` 下默认关闭                                          |
| `preventScroll`         | `boolean`                               | `true`          | 打开期间锁住页面滚动                                                    |
| `initialFocus`          | `string \| (() => HTMLElement \| null)` | -               | 初始焦点；缺省取 `[data-autofocus]`，`alert` 下取操作区第一个按钮       |
| `restoreFocus`          | `boolean`                               | `true`          | 关闭后把焦点还给打开前的元素                                            |

| 事件                        | 参数               | 说明                                          |
| --------------------------- | ------------------ | --------------------------------------------- |
| `openChange`                | `(open: boolean)`  | 展开状态变化（`v-model:open`）                |
| `close`                     | `(reason, value?)` | 原因：`close` / `escape` / `outside` / `drag` |
| `afterEnter` / `afterLeave` | -                  | 入场 / 离场动画结束                           |

| 插槽      | 参数              | 说明                                       |
| --------- | ----------------- | ------------------------------------------ |
| `trigger` | `{ attrs, open }` | 触发元素；把 `attrs` 铺到自己的元素上      |
| `default` | `{ close }`       | 正文，内容区独立滚动                       |
| `footer`  | `{ close }`       | 底部操作区，通常放一个 `GlassDialogFooter` |

操作区由两个部件组成：`GlassDialogFooter` 让按钮等宽并排、超过两个时反向堆叠（`stack` 可强制）；`GlassDialogClose` 是会自动关闭的按钮，`variant` 为 `quiet` / `solid` / `destructive`，`value` 随 `close` 事件带出，`action` 返回 Promise 时按钮进入 pending、失败则不关。

```vue
<template>
  <GlassDialog v-model:open="open" title="邀请协作者" description="对方会收到一封邮件。">
    <template #trigger="{ attrs }">
      <GlassButton v-bind="attrs">
        邀请协作者
      </GlassButton>
    </template>

    <template #footer>
      <GlassDialogFooter>
        <GlassDialogClose>取消</GlassDialogClose>
        <GlassDialogClose variant="solid" :action="send" value="sent">
          发送邀请
        </GlassDialogClose>
      </GlassDialogFooter>
    </template>
  </GlassDialog>
</template>
```

不想写模板时用 `confirmGlassDialog()`：打开一个 `alert` 尺寸的对话框，确认 resolve `true`，取消 / Esc / 点遮罩 resolve `false`，离场结束后自动卸载。没有 WebGL2 时面板退回一块磨砂底（半透明白底 + 背景模糊 + 1px 发丝边），玻璃画出后自动让位。

### GlassLens

把标签栏的选中高亮变成一块会移动、膨胀、折射的玻璃镜片。镜片必须作为容器的**第一个子元素**，容器处在定位上下文中：

```vue
<div role="radiogroup" data-glass-host class="bar">
  <GlassLens :value="value" />
  <button v-for="option in options" :key="option.value" role="radio" :aria-checked="value === option.value" @click="value = option.value">
    <span v-if="value === option.value" data-glass-highlight class="highlight" />
    <span class="label">{{ option.label }}</span>
  </button>
</div>
```

### GlassReveal

图标与词之间的展开/叠化切换，按钮按内容生长，边缘裁切词。

```vue
<GlassReveal :shown="open" keep>
  <GlassIcon name="bell" :size="18" />
  <template #word>
    通知
  </template>
</GlassReveal>
```

`GlassButtonGroupItem` 的 `reveal` 内部已经使用 `keep` 模式，通常无需手动组合。

### GlassIcon

随玻璃色调自动配色的图标。

```vue
<GlassIcon name="bell" :size="18" />
```

## 页面转场

`sweepPage` 是「页面被要求做某件事、随后变成另一页」的那一个瞬间：页面向波浪来的方向倾身，动作结束时被再推入一次，一道彩色波浪横过屏幕、沿途弯曲并模糊旧页面，新页面在它背后出现。一处关键跳转用一次，而不是每个链接都播。

```ts
import { sweepFrom, sweepPage } from '@oiij/liquid-glass'

const played = sweepPage({
  ...sweepFrom(button),
  work: save(), // 页面等待的事，等待期间持续倾身
  change: () => router.push('/home'), // 真正的翻页，在 View Transitions 回调里执行
})

// 条件不满足（减弱动效、页面隐藏、没有 View Transitions / WebGL2、已有一次在播）时返回 false
// 且不会调用 change，按原来的方式翻页即可
if (!played)
  router.push('/home')
```

| 导出                   | 说明                                                                 |
| ---------------------- | -------------------------------------------------------------------- |
| `sweepPage(options)`   | 播放一次转场；返回是否播放，`false` 时 `change` 未被调用             |
| `sweepFrom(el, from?)` | 以控件为基准算出 `at` / `keep` / `under` / `span` / `above` / `from` |
| `warmSweep(el?)`       | 空闲时预热倾身上下文、着色器与首帧快照；返回停止函数                 |
| `pullPage(el)`         | 让页面随滑杆被拉动而倾身；返回停止函数                               |
| `SWEEP` / `SWEEP_CSS`  | 默认时长与颜色、转场样式（样式一般不用手动插入）                     |

`GlassActionButton` 与 `GlassSlideToConfirm` 的 `sweep` 属性已经把这一套接好，确认成功即翻页。

## 明暗与色调

玻璃绘制完成后，宿主会自动获得：

- `data-glass-ready`：玻璃已接管外观
- 清透玻璃还会获得 `data-glass-tone="light"` / `"dark"`：玻璃自身色调，可用于选择可读的文字颜色

```css
[data-glass-host][data-glass-tone='dark'] {
  color: #fff;
}
```

暗色页面无需额外配置，引擎会按背景亮度自动判断；`GlassCard` 在暗色背景下的明暗切换需要重新挂载以重新取样。

组件自身的配色（文字、轨道、浮层兜底底色等）按下面的顺序取明暗：

1. 最近的 `data-theme="light"` / `data-theme="dark"`（局部覆盖）
2. 页面上的 `.dark` / `.light` 类（Tailwind、shadcn、VitePress 等约定）
3. 页面声明的 `color-scheme`：`dark` 用暗色，`light dark` 跟随系统偏好，未声明时用亮色

```vue
<!-- 跟随页面或系统 -->
<GlassTabs :options="options" />

<!-- 局部强制深色，页面其余部分不受影响 -->
<div data-theme="dark">
  <GlassTabs :options="options" />
</div>
```

不做任何配置时，`.dark` 类的切换（文档站明暗开关）会立即生效；希望跟随系统偏好，在根节点声明一次 `color-scheme: light dark` 即可。需要局部固定时用 `.light` / `.dark` 或 `data-theme` 包一层。

## 样式覆盖

组件基础样式由 `@oiij/css-render` 注入，并尽量降低了优先级，因此仍可直接用工具类覆盖：

```vue
<GlassButton class="rounded-xl bg-white/30 text-neutral-900">
  自定义
</GlassButton>

<GlassCard class="rounded-3xl">
  自定义圆角
</GlassCard>
```

## 浏览器支持

- 需要 WebGL2；不可用时自动回退到宿主自身的 CSS 外观
- `sweepPage` 需要 View Transitions 与 WebGL2，缺一即返回 `false`、不调用 `change`
- 尊重 `prefers-reduced-motion`
- 同一页面上的玻璃共享一个 WebGL2 引擎

## 文档

- [概览](https://oiij-use.vercel.app/liquid-glass/liquid-glass)
- [GlassButton](https://oiij-use.vercel.app/liquid-glass/glass-button)
- [GlassActionButton](https://oiij-use.vercel.app/liquid-glass/glass-action-button)
- [GlassCard](https://oiij-use.vercel.app/liquid-glass/glass-card)
- [GlassBadge](https://oiij-use.vercel.app/liquid-glass/glass-badge)
- [GlassButtonGroup](https://oiij-use.vercel.app/liquid-glass/glass-button-group)
- [GlassLayer](https://oiij-use.vercel.app/liquid-glass/glass-layer)
- [GlassSwap](https://oiij-use.vercel.app/liquid-glass/glass-swap)
- [GlassInput](https://oiij-use.vercel.app/liquid-glass/glass-input)
- [GlassSearch](https://oiij-use.vercel.app/liquid-glass/glass-search)
- [GlassSelect](https://oiij-use.vercel.app/liquid-glass/glass-select)
- [GlassSlider](https://oiij-use.vercel.app/liquid-glass/glass-slider)
- [GlassSlideToConfirm](https://oiij-use.vercel.app/liquid-glass/glass-slide-to-confirm)
- [GlassSwitch](https://oiij-use.vercel.app/liquid-glass/glass-switch)
- [GlassCheckbox](https://oiij-use.vercel.app/liquid-glass/glass-checkbox)
- [GlassTabs](https://oiij-use.vercel.app/liquid-glass/glass-tabs)
- [GlassPopup](https://oiij-use.vercel.app/liquid-glass/glass-popup)
- [GlassPopover](https://oiij-use.vercel.app/liquid-glass/glass-popover)
- [GlassMenu](https://oiij-use.vercel.app/liquid-glass/glass-menu)
- [GlassDropdownMenu](https://oiij-use.vercel.app/liquid-glass/glass-dropdown-menu)
- [GlassDialog](https://oiij-use.vercel.app/liquid-glass/glass-dialog)
- [GlassLens](https://oiij-use.vercel.app/liquid-glass/glass-lens)
- [GlassReveal](https://oiij-use.vercel.app/liquid-glass/glass-reveal)
- [GlassIcon](https://oiij-use.vercel.app/liquid-glass/glass-icon)

## 许可

[MIT](https://github.com/oiij/use/blob/main/packages/liquid-glass/LICENSE)

WebGL2 引擎与玻璃渲染逻辑移植自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（Copyright © 2026 Bilal Abdullah Gürşen，MIT），Vue 组件层由 oiij 重写。
