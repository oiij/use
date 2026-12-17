# oiijPreset

## 功能描述

**oiijPreset** 是 `@oiij/unocss-preset` 提供的 UnoCSS 预设，内置多行文本截断规则与一组日常开发常用的快捷类。

## 安装

```bash
# 使用 pnpm
pnpm add -D @oiij/unocss-preset

# 使用 npm
npm install -D @oiij/unocss-preset

# 使用 yarn
yarn add -D @oiij/unocss-preset
```

## 依赖

- `@unocss/core`: ^66.10.0

## 基本使用

```ts
// uno.config.ts
import { oiijPreset } from '@oiij/unocss-preset'
import { defineConfig, presetWind3 } from 'unocss'

export default defineConfig({
  presets: [
    presetWind3(),
    oiijPreset(),
  ],
})
```

## 示例

<demo vue="./unocss-preset.vue" title="oiijPreset" />

## 规则

| 规则             | 说明                                      |
| ---------------- | ----------------------------------------- |
| `line-clamp-<n>` | 多行文本截断，最多显示 `n` 行并追加省略号 |

## 快捷类

| 快捷类               | 对应样式                                  |
| -------------------- | ----------------------------------------- |
| `wh-full`            | `w-full h-full`                           |
| `flex-center`        | `flex justify-center items-center`        |
| `flex-col`           | `flex flex-col`                           |
| `flex-col-center`    | `flex-col flex-center`                    |
| `flex-col-stretch`   | `flex-col items-stretch`                  |
| `flex-x-center`      | `flex justify-center`                     |
| `flex-y-center`      | `flex items-center`                       |
| `i-flex-center`      | `inline-flex justify-center items-center` |
| `i-flex-x-center`    | `inline-flex justify-center`              |
| `i-flex-y-center`    | `inline-flex items-center`                |
| `i-flex-col`         | `inline-flex flex-col`                    |
| `i-flex-col-stretch` | `i-flex-col items-stretch`                |
| `flex-1-hidden`      | `flex-1 overflow-hidden`                  |
| `absolute-lt`        | `absolute left-0 top-0`                   |
| `absolute-lb`        | `absolute left-0 bottom-0`                |
| `absolute-rt`        | `absolute right-0 top-0`                  |
| `absolute-rb`        | `absolute right-0 bottom-0`               |
| `absolute-tl`        | `absolute-lt`                             |
| `absolute-tr`        | `absolute-rt`                             |
| `absolute-bl`        | `absolute-lb`                             |
| `absolute-br`        | `absolute-rb`                             |
| `absolute-center`    | `absolute-lt flex-center wh-full`         |
| `absolute-full`      | `absolute inset-0`                        |
| `fixed-lt`           | `fixed left-0 top-0`                      |
| `fixed-lb`           | `fixed left-0 bottom-0`                   |
| `fixed-rt`           | `fixed right-0 top-0`                     |
| `fixed-rb`           | `fixed right-0 bottom-0`                  |
| `fixed-tl`           | `fixed-lt`                                |
| `fixed-tr`           | `fixed-rt`                                |
| `fixed-bl`           | `fixed-lb`                                |
| `fixed-br`           | `fixed-rb`                                |
| `fixed-center`       | `fixed-lt flex-center wh-full`            |
| `fixed-full`         | `fixed inset-0`                           |
| `transition-base`    | `transition-all duration-300 ease-in-out` |

## API

### `oiijPreset(options?)`

创建 `@oiij/use` 专用 UnoCSS 预设。

#### 参数

| 参数      | 类型      | 默认值 | 说明                       |
| --------- | --------- | ------ | -------------------------- |
| `options` | `Options` | -      | 预留配置项，目前无可用字段 |

#### 返回值

返回 UnoCSS 预设对象，`name` 为 `oiij-preset`，包含 `rules` 与 `shortcuts`。
