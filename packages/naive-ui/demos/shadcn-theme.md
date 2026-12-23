# ShadcnTheme shadcn 主题

## 功能描述

**ShadcnTheme** 提供 shadcn/ui 风格的 Naive UI 主题预设，以中性色板（zinc）、细边框、小圆角与扁平化控件为核心，同时覆盖浅色与暗色两套 `themeOverrides`。预设通过 `shadcnPreset` 单独导入，直接传给 `useNaiveTheme` 的 `preset` 选项即可使用，暗黑模式切换时自动选用对应的主题覆盖。

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/naive-ui

# 使用 npm
npm install @oiij/naive-ui

# 使用 yarn
yarn add @oiij/naive-ui
```

## 依赖

- `vue`: ^3.5.0
- `naive-ui`: ^2.45.0
- `colord`: ^2.10.0

## 基本使用

<demo vue="./shadcn-theme.vue" title="ShadcnTheme" />

## API

### `shadcnPreset`

shadcn 主题预设，类型为 `NaiveThemePreset`，可直接传给 `useNaiveTheme` 的 `preset` 选项。

```ts
import { shadcnPreset, useNaiveTheme } from '@oiij/naive-ui'

const { theme, darkMode, themeOverrides } = useNaiveTheme({ preset: shadcnPreset })
```

### `useNaiveTheme({ preset })`

`preset` 为新增的主题预设选项，会按当前暗黑模式自动选用 `preset.light` 或 `preset.dark`。

#### 与预设相关的优先级

- `globalThemeOverrides` 优先级最高，可覆盖预设中的任意变量
- 预设覆盖由 `colors` 派生的颜色
- 未传入 `preset` 时行为与此前一致

### `createShadcnThemeOverrides(options?)`

创建 shadcn 风格的 `themeOverrides`，用于自定义主色或圆角后组装成自定义预设。

| 选项      | 类型      | 默认值                         | 说明     |
| --------- | --------- | ------------------------------ | -------- |
| `dark`    | `boolean` | `false`                        | 暗色主题 |
| `primary` | `string`  | 浅色 `#18181b`、暗色 `#fafafa` | 主色     |
| `radius`  | `string`  | `'8px'`                        | 基准圆角 |

### 基础覆盖常量

| 名称                       | 类型                   | 说明                |
| -------------------------- | ---------------------- | ------------------- |
| `shadcnThemeOverrides`     | `GlobalThemeOverrides` | shadcn 浅色主题覆盖 |
| `shadcnDarkThemeOverrides` | `GlobalThemeOverrides` | shadcn 暗色主题覆盖 |

## 类型定义

```ts
export type NaiveThemePreset = {
  name: string
  light: GlobalThemeOverrides
  dark: GlobalThemeOverrides
}

export type ShadcnThemeOverridesOptions = {
  dark?: boolean
  primary?: string
  radius?: string
}
```

## 使用示例

### 配合 useNaiveTheme

```vue
<script setup lang='ts'>
import { shadcnPreset, useNaiveTheme } from '@oiij/naive-ui'

const { darkMode, theme, themeOverrides, locale } = useNaiveTheme({
  preset: shadcnPreset,
})
</script>

<template>
  <NConfigProvider
    :theme="theme"
    :theme-overrides="themeOverrides"
    :locale="locale.locale"
    :date-locale="locale.dateLocale"
  >
    <NButton @click="darkMode = !darkMode">
      {{ darkMode ? '切换到浅色' : '切换到暗色' }}
    </NButton>
  </NConfigProvider>
</template>
```

### 自定义主色与圆角

```ts
import { createShadcnThemeOverrides, useNaiveTheme } from '@oiij/naive-ui'

const preset = {
  name: 'shadcn-blue',
  light: createShadcnThemeOverrides({ primary: '#2563eb', radius: '6px' }),
  dark: createShadcnThemeOverrides({ primary: '#2563eb', radius: '6px', dark: true }),
}

const { theme, themeOverrides } = useNaiveTheme({ preset })
```

> 主色上的文字颜色会根据主色明暗自动选择，无需额外配置。

### 仅覆盖部分变量

```ts
import { shadcnPreset, useNaiveTheme } from '@oiij/naive-ui'

const { themeOverrides } = useNaiveTheme({
  preset: shadcnPreset,
  globalThemeOverrides: {
    Button: { borderRadiusMedium: '4px' },
  },
})
```

`globalThemeOverrides` 会与预设深度合并，只需声明需要调整的变量。
