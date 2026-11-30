# UseImageVerify

## 功能描述

**UseImageVerify** 是一个用于生成和验证图片验证码的 Vue 组合式函数，支持字符型和算术运算型两种验证码类型。它提供了完整的验证码生成、验证、刷新和重置功能，可用于表单验证、用户登录等场景，防止自动化攻击。

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/use

# 使用 npm
npm install @oiij/use

# 使用 yarn
yarn add @oiij/use
```

## 依赖

- `vue`: ^3.0.0
- `@vueuse/core`: ^10.0.0

## 基本使用

<demo vue="./use-image-verify.vue" title="UseImageVerify" />

## API

### `useImageVerify(templateRef, options?)`

创建图片验证码。

#### 参数

| 参数          | 类型                                                       | 说明                                     |
| ------------- | ---------------------------------------------------------- | ---------------------------------------- |
| `templateRef` | `MaybeRefOrGetter<HTMLCanvasElement \| null \| undefined>` | Canvas 元素引用，支持元素、Ref 或 Getter |
| `options`     | `MaybeRefOrGetter<ImageVerifyOptions>`                     | 验证码配置选项，支持响应式               |

#### ImageVerifyOptions

| 选项               | 类型                         | 默认值        | 说明                                    |
| ------------------ | ---------------------------- | ------------- | --------------------------------------- |
| `width`            | `number`                     | `120`         | 画布宽度（像素）                        |
| `height`           | `number`                     | `40`          | 画布高度（像素）                        |
| `refreshOnClick`   | `boolean`                    | `true`        | 点击画布时是否刷新验证码                |
| `disturbLine`      | `number`                     | `10`          | 干扰线数量                              |
| `disturbPoint`     | `number`                     | `40`          | 干扰点数量                              |
| `type`             | `'character' \| 'operation'` | `'character'` | 验证码类型                              |
| `characterOptions` | `CharacterConfig`            | `{}`          | 字符验证码配置，仅 `character` 类型可用 |
| `operationOptions` | `OperationConfig`            | `{}`          | 算术运算配置，仅 `operation` 类型可用   |

#### 返回值

| 属性          | 类型                                                       | 说明                 |
| ------------- | ---------------------------------------------------------- | -------------------- |
| `templateRef` | `MaybeRefOrGetter<HTMLCanvasElement \| null \| undefined>` | Canvas 元素引用      |
| `value`       | `Ref<string>`                                              | 用户输入的值         |
| `code`        | `Readonly<Ref<string>>`                                    | 验证码答案           |
| `passed`      | `ComputedRef<boolean>`                                     | 是否验证通过         |
| `validate()`  | `() => Promise<true>`                                      | 验证用户输入         |
| `reset()`     | `() => void`                                               | 重置用户输入         |
| `refresh()`   | `() => string`                                             | 刷新验证码并清空输入 |

> `passed` 在输入为空时恒为 `false`；`refresh()` 会先清空用户输入再生成新验证码；`templateRef` 与 `options` 均支持 Ref / Getter，配置变化会自动重新生成。

## 类型定义

```ts
export type OperationConfig = {
  /**
   * 运算数字范围（0 到 figure-1）
   * @default 10
   */
  figure?: number
  /**
   * 运算符类型，不指定则随机选择
   */
  arith?: '+' | '-' | '*'
}

export type CharacterConfig = {
  /**
   * 验证码长度
   * @default 4
   */
  length?: number
  /**
   * 字符池
   * @default '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
   */
  characterPool?: string
}

export type ImageVerifyOptions = {
  /**
   * 画布宽度（像素）
   * @default 120
   */
  width?: number
  /**
   * 画布高度（像素）
   * @default 40
   */
  height?: number
  /**
   * 点击画布时是否刷新验证码
   * @default true
   */
  refreshOnClick?: boolean
  /**
   * 干扰线数量
   * @default 10
   */
  disturbLine?: number
  /**
   * 干扰点数量
   * @default 40
   */
  disturbPoint?: number
} & (
  | {
    /**
     * 验证码类型
     * @default 'character'
     */
    type?: 'character'
    /**
     * 字符验证码配置
     */
    characterOptions?: CharacterConfig
  }
  | {
    /**
     * 验证码类型，固定为算术运算
     */
    type: 'operation'
    /**
     * 算术运算验证码配置
     */
    operationOptions?: OperationConfig
  }
)

export type UseImageVerifyReturns = {
  templateRef: MaybeRefOrGetter<HTMLCanvasElement | null | undefined>
  value: Ref<string>
  code: Readonly<Ref<string>>
  passed: ComputedRef<boolean>
  validate: () => Promise<true>
  reset: () => void
  refresh: () => string
}

export declare function useImageVerify(
  templateRef: MaybeRefOrGetter<HTMLCanvasElement | null | undefined>,
  options?: MaybeRefOrGetter<ImageVerifyOptions>
): UseImageVerifyReturns
```

## 使用示例

### 基础用法（字符验证码）

```vue
<script setup>
import { useImageVerify } from '@oiij/use'
import { ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement>()
const { value, passed, validate, refresh } = useImageVerify(canvasRef, {
  type: 'character',
  width: 120,
  height: 40,
  characterOptions: { length: 4 }
})

async function handleVerify() {
  try {
    await validate()
    console.log('验证通过')
  }
  catch {
    console.log('验证失败')
    refresh()
  }
}
</script>

<template>
  <canvas ref="canvasRef" />
  <input v-model="value" placeholder="输入验证码">
  <button @click="handleVerify">
    验证
  </button>
</template>
```

### 算术运算验证码

```vue
<script setup>
import { useImageVerify } from '@oiij/use'
import { ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement>()
const { value, passed, validate, refresh } = useImageVerify(canvasRef, {
  type: 'operation',
  operationOptions: {
    figure: 10,
    arith: '+'
  }
})
</script>

<template>
  <canvas ref="canvasRef" />
  <input v-model="value" placeholder="输入答案">
  <button @click="validate">
    验证
  </button>
</template>
```

### 自定义字符池

```ts
import { useImageVerify } from '@oiij/use'

const { value, validate } = useImageVerify(canvasRef, {
  type: 'character',
  characterOptions: {
    length: 6,
    characterPool: '0123456789' // 只使用数字
  }
})
```

### 点击刷新

```vue
<script setup>
import { useImageVerify } from '@oiij/use'
import { ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement>()
const { value, validate, refresh } = useImageVerify(canvasRef, {
  type: 'character',
  refreshOnClick: true // 点击画布自动刷新
})
</script>

<template>
  <canvas ref="canvasRef" style="cursor: pointer;" />
  <input v-model="value">
  <button @click="validate">
    验证
  </button>
  <button @click="refresh">
    刷新
  </button>
</template>
```

### 响应式配置

`templateRef` 与 `options` 都支持 Ref / Getter，配置变化时会自动重新生成验证码。

```vue
<script setup>
import { useImageVerify } from '@oiij/use'
import { ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement>()
const width = ref(120)

const { value, validate } = useImageVerify(canvasRef, () => ({
  type: 'character',
  width: width.value
}))
</script>

<template>
  <canvas ref="canvasRef" />
  <input v-model="value">
  <button @click="width = width === 120 ? 200 : 120">
    切换宽度
  </button>
  <button @click="validate">
    验证
  </button>
</template>
```
