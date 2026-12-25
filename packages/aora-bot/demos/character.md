# Character

## 功能描述

角色组件把 Aora Bot 包装成可直接放进列表、会话或成员面板的圆形头像，并提供群组角色与内置角标。

同一个 `id` 会通过确定性哈希得到稳定的形状与颜色，不需要持久化任何头像状态；服务端渲染与客户端也会得到一致结果。

## 基本使用

<demo vue="./character.vue" title="Character" />

## 组件

### Character

按 `pictureUrl`、群组成员、单角色的顺序选择表现；单角色默认使用动画，也可以通过 `still` 输出静态图。

```vue
<script setup lang="ts">
import { Character } from '@oiij/aora-bot'
</script>

<template>
  <Character
    :agent="{ id: 'user-1', name: 'Ada', preset: 'mochi' }"
    size="lg"
    halo
  />
</template>
```

| 属性              | 类型                                   | 默认值  | 说明                                                   |
| ----------------- | -------------------------------------- | ------- | ------------------------------------------------------ |
| `agent`           | `AgentLike`                            | -       | 角色描述，必填                                         |
| `size`            | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `md`    | 预设尺寸，对应 16/24/32/40/80px                        |
| `sizePx`          | `number`                               | -       | 精确像素尺寸，优先于 `size`                            |
| `fillPx`          | `number`                               | -       | 圆形内角色尺寸，默认填满；大于容器时按圆形裁切         |
| `face`            | `FaceStyle`                            | -       | 覆盖角色的脸型                                         |
| `nose`            | `NoseId \| null`                       | -       | 覆盖鼻子；`null` 表示不绘制                            |
| `lineWeight`      | `number`                               | -       | 线条权重倍数，引擎会把超出 `0.8 ~ 1.25` 的值夹到区间内 |
| `state`           | `CharacterState`                       | `idle`  | 动画状态，优先于 `emotionId`                           |
| `emotionId`       | `EmotionId`                            | -       | 情绪协议 id，未指定 `state` 时转换为状态               |
| `isMorphingShape` | `boolean`                              | `false` | 形状切换期间保持上一个稳定状态，避免表情与轮廓同时跳变 |
| `still`           | `boolean`                              | `false` | 输出静态 SVG，不创建动画实例                           |
| `halo`            | `boolean`                              | `false` | 在角色背后绘制柔和的颜色光晕                           |
| `badge`           | `BadgeProps`                           | -       | 右上角角标，传入后自动渲染 `Badge`                     |
| `label`           | `string`                               | -       | 覆盖可访问名称，默认取 `agent.name`                    |

`class` 与 `style` 会透传到角色根元素。

单角色内部的动画实例默认开启 `autoPause`：离屏、页面隐藏或系统要求减少动态时停止逐帧渲染，滚动回来自动恢复。`still` 与群组画的静态图会读取 `AoraBotAppearanceProvider` 的 `styleId`、`variant`、`styleOptions`、`lineWeight`，因此贴图与旁边的动画角色是同一套画风；静态渲染结果按选项内容缓存，同一张头像不会重复构建。

角色根元素是圆角容器，但只有 `fillPx` 大于容器尺寸时才真正裁剪：形状本身是方的，猫耳、星角、幽灵下摆都落在内切圆之外，常态下按圆形裁剪会把轮廓削掉。

### 内置角标

`badge` 会自动把 `Badge` 放到右上角，不需要业务再写相对定位容器：

```vue
<template>
  <Character :agent="agent" :badge="{ value: 12 }" />
  <Character :agent="agent" :badge="{ value: 120, max: 99 }" />
  <Character :agent="agent" :badge="{ tone: 'working', processing: true }" />
  <Character :agent="agent" :badge="{ dot: true, color: '#22c55e' }" />
</template>
```

需要微调位置时，直接使用 `Badge` 的 `offset`：

```vue
<Character :agent="agent" :badge="{ value: 8, offset: [10, -10] }" />
```

### CharacterGroup

重叠的群组成员角色，最后一个位置可以显示 `+N`，同样支持 `badge`。

```vue
<script setup lang="ts">
import { CharacterGroup } from '@oiij/aora-bot'

const members = [
  { id: 'ada', name: 'Ada', preset: 'mochi' },
  { id: 'lin', name: 'Lin', preset: 'pip' },
  { id: 'kai', name: 'Kai', preset: 'dot' },
  { id: 'mira', name: 'Mira', preset: 'byte' },
]
</script>

<template>
  <CharacterGroup :members="members" :size-px="32" :badge="{ value: 5 }" />
</template>
```

| 属性           | 类型             | 默认值 | 说明                                 |
| -------------- | ---------------- | ------ | ------------------------------------ |
| `members`      | `AgentLike[]`    | -      | 群组成员，必填                       |
| `sizePx`       | `number`         | `32`   | 单个头像直径                         |
| `overlap`      | `number`         | -      | 重叠比例，默认按尺寸档位选择         |
| `showOverflow` | `boolean`        | `true` | 超出可见数量时显示 `+N`              |
| `maxVisible`   | `number`         | -      | 最多绘制的头像数，默认按尺寸档位选择 |
| `face`         | `FaceStyle`      | -      | 覆盖所有成员的脸型                   |
| `nose`         | `NoseId \| null` | -      | 覆盖所有成员的鼻子                   |
| `lineWeight`   | `number`         | -      | 覆盖所有成员的线条权重               |
| `badge`        | `BadgeProps`     | -      | 群组右上角角标                       |
| `label`        | `string`         | -      | 覆盖可访问名称，默认为「N 位成员」   |

每个圆盘使用相邻成员的剪影作为遮罩，而不是圆形抠图，因此六边形、水滴形等轮廓之间也能保持均匀间隙；末尾的 `+N` 是圆形圆盘，按圆形挖洞。

`overlap` 与 `maxVisible` 缺省时按最近的尺寸档位取值（`xs` 16px 只叠两张、重叠更狠，`xl` 80px 可以放四张）。档位阶梯是 `16 / 24 / 32 / 40 / 80`，40 与 80 之间没有档位：这个区间直接传 `sizePx`（例如 56），比例会取最近的 `lg` 档；需要精确控制时再显式传 `overlap`。`+N` 的字号按圆盘尺寸等比缩放（`max(9, sizePx × 0.34)`），16px 圆盘也不会溢出。

### Badge

独立使用时的徽标，与 `Character` 的 `badge` 共享同一套 props：

- 传入 `value` 显示数字，超过 `max` 显示 `${max}+`
- 传入 `tone` 显示对应色调的状态圆点
- 传入 `dot` 显示无数字圆点
- 同时设置 `tone` 与 `value` 时，用该色调给计数徽标着色
- 三者都没有时不渲染；计数徽标默认 `error` 红，无 `tone` 的圆点默认强调色

```vue
<template>
  <Badge :value="12" />
  <Badge :value="120" :max="99" />
  <Badge tone="online" />
  <Badge tone="working" processing />
  <Badge dot color="#22c55e" />
</template>
```

| 属性         | 类型                                   | 默认值  | 说明                                                                                |
| ------------ | -------------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| `value`      | `string \| number \| null`             | -       | 计数值；数字小于等于 0 或空字符串时不显示数字                                       |
| `max`        | `number`                               | `99`    | 数字上限，超过时显示 `${max}+`                                                      |
| `dot`        | `boolean`                              | `false` | 只显示圆点，忽略数字                                                                |
| `show`       | `boolean`                              | `true`  | 是否显示                                                                            |
| `tone`       | `StatusTone`                           | -       | `online` / `busy` / `away` / `offline` / `working` / `attention` / `error` / `info` |
| `color`      | `string`                               | -       | 自定义颜色，覆盖 `tone`                                                             |
| `processing` | `boolean`                              | `false` | 缓慢脉冲                                                                            |
| `ring`       | `boolean`                              | -       | 扩散光环，`working` 与 `attention` 默认开启                                         |
| `offset`     | `[string \| number, string \| number]` | -       | 相对默认位置的偏移，数字按像素处理                                                  |
| `label`      | `string`                               | -       | 可访问名称；计数默认 `${display} 条未读消息`，状态圆点默认「状态：在线」            |

## 角色身份

`AgentLike` 只需要 `id`，其余字段都可以省略：

| 字段         | 类型             | 说明                                 |
| ------------ | ---------------- | ------------------------------------ |
| `id`         | `string`         | 必填，用于确定性派生形状、颜色与鼻子 |
| `name`       | `string`         | 无障碍名称                           |
| `shape`      | `ShapeId`        | 显式形状，优先于预置与哈希           |
| `color`      | `ColorId`        | 显式颜色，优先于预置与哈希           |
| `face`       | `FaceStyle`      | 脸型，缺省取预置，再回落到默认脸型   |
| `nose`       | `NoseId \| null` | 线稿脸的鼻子；`null` 表示不绘制      |
| `preset`     | `CastId`         | 角色预置，可同时提供形状与颜色       |
| `pictureUrl` | `string`         | 用户上传图片，优先级最高             |
| `members`    | `AgentLike[]`    | 群组成员；存在时按群组绘制           |

辅助函数：

- `agentShape(agent)`、`agentColor(agent)`、`agentFace(agent)`、`agentNose(agent)`
- `hasPicture(agent)`、`isGroup(agent)`
- `characterStateForAgent({ running, composing, awaitingUser, activity })`：把运行事实映射为角色状态
- `layoutCharacterGroup(count, sizePx, opts)`、`groupMetricsForPx(sizePx)`、`participantsFromMembers(members, max)`

```ts
import { characterStateForAgent } from '@oiij/aora-bot'

characterStateForAgent({ running: true, activity: 'search' }) // searching
characterStateForAgent({ awaitingUser: true }) // waiting
```

## 样式

角色与徽标样式分别通过 `@oiij/css-render` 自动注入，同时会确保 Aora Bot 的官方 tokens 已挂载，因此 `--aora-status-*` 等颜色可以直接使用。

需要提前注入或自定义挂载时机时：

```ts
import {
  AORA_BADGE_STYLE_ID,
  AORA_CHARACTER_STYLE_ID,
  aoraBadgeStyleCssr,
  aoraCharacterStyleCssr,
  useAoraBadgeStyle,
  useAoraCharacterStyle,
} from '@oiij/aora-bot'

useAoraCharacterStyle()
useAoraBadgeStyle()
// 或
aoraCharacterStyleCssr().mount({ id: AORA_CHARACTER_STYLE_ID })
aoraBadgeStyleCssr().mount({ id: AORA_BADGE_STYLE_ID })
```

样式层包含 `prefers-reduced-motion` 与 `forced-colors` 处理。

### 可覆盖的 token

tokens 都落在 `--aora-*` 命名空间里，宿主在自己的选择器上重写同名变量即可整体换肤：

| token | 默认 | 用途 |
| --- | --- | --- |
| `--aora-accent` / `--aora-accent-hover` / `--aora-on-accent` | 蓝 | 强调色、强调色上的前景 |
| `--aora-bg-base` / `--aora-surface` | 随明暗 | 页面底色、卡片面 |
| `--aora-text` / `--aora-text-muted` / `--aora-text-faint` | 随明暗 | 三级文字 |
| `--aora-status-*` | 随明暗 | 八种状态色，徽标 `tone` 直接映射 |
| `--aora-space-1` / `--aora-text-xs` / `--aora-weight-semibold` | `4px` / `0.75rem` / `600` | 计数徽标的内边距与字号字重 |
| `--aora-duration-pulse` / `--aora-duration-ring` | `1.8s` / `1.9s` | 徽标脉冲与扩散光环的节奏 |
| `--aora-badge-gap` / `--aora-badge-gap-color` | `2px` / `var(--aora-bg-base)` | 状态圆点的挖空描边宽度与颜色 |

`color-scheme` 只是 `:where(:root)` 上的低优先级默认值（`light dark`）：宿主页面自己在 `:root`、媒体查询或主题类里声明就会覆盖。若页面只用 `.dark` / `[data-theme="dark"]` 这类类名切主题，本包也会把组件内的配色方案切到 `dark`，但只作用于 `.aora-bot`、`.aora-character`、`.aora-badge` 自身，不改动页面其余部分的 `color-scheme`。深色卡片或图片上叠角标时，把 `--aora-badge-gap-color` 改成卡片的颜色，圆点就不会露出底色圈。

## 可访问性

角色本身不是可交互控件，因此不参与 Tab 顺序；它只负责给辅助技术一句能读的说明。

- **单角色**：图片区域是一个 `role="img"`，名称取 `label` 或 `agent.name`。没有名称时整块按装饰隐藏，不制造"无名图片"。
- **群组**：整个群组朗读成一句话，例如「产品组，5 位成员」；成员因为超出上限被折叠时补一句「另有 2 位未显示」。逐个圆盘的 `alt` 与 `+N` 不再单独朗读，避免把一排头像念成四段互不相干的文字。
- **角标**：单独成一个可读节点。计数读作「5 条未读消息」，超过上限读作「超过 99 条未读消息」；状态圆点读作「状态：在线」这类说法；没有 `tone` 的裸圆点没有确定含义，按装饰隐藏，需要时用 `label` 说明。
- **覆盖文案**：`Character`、`CharacterGroup`、`Badge` 都接受 `label`，用于本地化或让措辞贴合业务。

```vue
<template>
  <Character :agent="ada" :badge="{ value: 5 }" label="Ada，设计负责人" />
  <CharacterGroup :members="members" label="设计组，5 人" />
  <Badge dot label="有新的构建结果" />
</template>
```

## 与 React 版本的差异

- Vue 包没有 Stage，`Character` 的动画分支使用单个 `AoraBot` 实例，视觉一致但没有共享引擎优化
- `isMorphingShape` 使用 1400ms 稳定窗口，暂未接入 `prefers-reduced-motion` 的 1ms 压缩
- 无障碍文案为中文默认值（可用 `label` 覆盖），尚未提供 LocaleProvider
- 类名使用 `aora-character-*` / `aora-badge` 前缀，不兼容 React 的 `aora-stack` 等类名
