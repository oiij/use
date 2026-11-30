# UseScanCode

## 功能描述

**UseScanCode** 是一个用于监听扫码枪输入的 Vue 组合式函数，通过检测键盘输入速度和 Enter 键来识别扫码输入。适用于仓库管理、收银系统、库存盘点等需要快速输入条形码或二维码的场景。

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

<demo vue="./use-scan-code.vue" title="UseScanCode" />

## API

### `useScanCode()`

监听扫码枪输入。

#### 返回值

| 属性               | 类型                     | 说明             |
| ------------------ | ------------------------ | ---------------- |
| `code`             | `Readonly<Ref<string>>`  | 扫码结果         |
| `scanning`         | `Readonly<Ref<boolean>>` | 是否正在接收扫码 |
| `onScan(callback)` | `Function`               | 扫码完成事件     |

## 类型定义

```ts
export type UseScanCodeReturns = {
  /**
   * 扫码结果
   */
  code: Readonly<Ref<string>>
  /**
   * 是否正在接收扫码输入
   */
  scanning: Readonly<Ref<boolean>>
  /**
   * 扫码完成事件，返回取消监听的函数
   */
  onScan: (callback: (code: string) => void) => () => void
}

export declare function useScanCode(options?: UseScanCodeOptions): UseScanCodeReturns
```

## 使用示例

### 基础用法

```vue
<script setup>
import { useScanCode } from '@oiij/use'

const { code, scanning, onScan } = useScanCode()

onScan((value) => {
  console.log('扫码结果:', value)
})
</script>

<template>
  <p>扫码结果: {{ code }}</p>
  <p>是否正在扫码: {{ scanning }}</p>
</template>
```

### 扫码后处理

```vue
<script setup>
import { useScanCode } from '@oiij/use'

const { code, onScan } = useScanCode()

onScan(async (value) => {
  console.log('扫码结果:', value)
  // 处理扫码结果
  await handleBarcode(value)
})

async function handleBarcode(code) {
  const res = await fetch(`/api/products/${code}`)
  const data = await res.json()
  console.log('商品信息:', data)
}
</script>

<template>
  <p>最近扫码: {{ code }}</p>
</template>
```

### 多次扫码记录

```vue
<script setup>
import { useScanCode } from '@oiij/use'
import { ref } from 'vue'

const scanHistory = ref([])
const { onScan } = useScanCode()

onScan((code) => {
  scanHistory.value.push({
    code,
    time: new Date().toLocaleTimeString()
  })
})
</script>

<template>
  <ul>
    <li v-for="(item, index) in scanHistory" :key="index">
      {{ item.time }} - {{ item.code }}
    </li>
  </ul>
</template>
```
