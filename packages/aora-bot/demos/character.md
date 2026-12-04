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
| `fillPx`          | `number`                               | -       | 圆形内角色尺寸，默认填满；更大时裁切                   |
| `face`            | `FaceStyle`                            | -       | 覆盖角色的脸型                                         |
| `nose`            | `NoseId \| null`                       | -       | 覆盖鼻子；`null` 表示不绘制                            |
| `lineWeight`      | `number`                               | -       | 线条权重倍数                                           |
| `state`           | `CharacterState`                       | `idle`  | 动画状态，优先于 `emotionId`                           |
| `emotionId`       | `EmotionId`                            | -       | 情绪协议 id，未指定 `state` 时转换为状态               |
| `isMorphingShape` | `boolean`                              | `false` | 形状切换期间保持上一个稳定状态，避免表情与轮廓同时跳变 |
| `still`           | `boolean`                              | `false` | 输出静态 SVG，不创建动画实例                           |
| `halo`            | `boolean`                              | `false` | 在角色背后绘制柔和的颜色光晕                           |
| `badge`           | `BadgeProps`                           | -       | 右上角角标，传入后自动渲染 `Badge`                     |

`class` 与 `style` 会透传到角色根元素。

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

每个圆盘使用相邻成员的剪影作为遮罩，而不是圆形抠图，因此六边形、水滴形等轮廓之间也能保持均匀间隙。

### Badge

独立使用时的徽标，与 `Character` 的 `badge` 共享同一套 props：

- 传入 `value` 显示数字，超过 `max` 显示 `${max}+`
- 传入 `tone` 显示对应色调的状态圆点
- 传入 `dot` 显示无数字圆点
- 同时设置 `tone` 与 `value` 时，用该色调给计数徽标着色
- 三者都没有时不渲染；默认颜色为 `error`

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
| `label`      | `string`                               | -       | 可访问名称；计数模式默认 `${value} 条未读消息`                                      |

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

## 与 React 版本的差异

- Vue 包没有 Stage，`Character` 的动画分支使用单个 `AoraBot` 实例，视觉一致但没有共享引擎优化
- `isMorphingShape` 使用 1400ms 稳定窗口，暂未接入 `prefers-reduced-motion` 的 1ms 压缩
- 无障碍文案暂用中文默认值，尚未提供 LocaleProvider
- 类名使用 `aora-character-*` / `aora-badge` 前缀，不兼容 React 的 `aora-stack` 等类名
