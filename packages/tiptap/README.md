# @oiij/tiptap

[![NPM version](https://img.shields.io/npm/v/@oiij/tiptap)](https://www.npmjs.com/package/@oiij/tiptap)
[![MIT-license](https://img.shields.io/npm/l/@oiij/tiptap)](https://github.com/oiij/use/blob/main/packages/tiptap/LICENSE)

## 简介

Use TipTap 是基于 TipTap 的 Vue 3 组件库封装，提供富文本编辑器组件和组合式 API，帮助开发者快速构建现代化的内容编辑应用。样式通过 `@oiij/css-render` 在运行时注入，无需额外引入样式文件。

## 特点

- **富文本编辑**：加粗、斜体、删除线、行内代码，H1-H6 标题，有序/无序列表，代码块、块引用、水平线
- **图片插入**：内置文件选择，支持自定义上传函数
- **组件化设计**：`TiptapEditor` + `TiptapMenu`，工具栏通过 `provide/inject` 自动获取编辑器
- **零样式文件**：样式由 css-render 注入，支持 SSR 与主题变量覆盖
- **类型安全**：完整的 TypeScript 类型定义

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/tiptap @oiij/css-render @tiptap/core @tiptap/pm @tiptap/starter-kit @tiptap/extension-image @vueuse/core

# 使用 npm
npm install @oiij/tiptap @oiij/css-render @tiptap/core @tiptap/pm @tiptap/starter-kit @tiptap/extension-image @vueuse/core
```

## 示例

### 基础使用

```vue
<script setup>
import { TiptapEditor, TiptapMenu } from '@oiij/tiptap/components'
import { ref } from 'vue'

const content = ref('<p>欢迎使用 Tiptap 编辑器！</p>')
</script>

<template>
  <TiptapEditor v-model:value="content">
    <TiptapMenu />
  </TiptapEditor>
</template>
```

### 暗黑模式

在任意祖先元素添加 `.dark` 即可切换主题变量：

```vue
<template>
  <div class="dark">
    <TiptapEditor v-model:value="content">
      <TiptapMenu />
    </TiptapEditor>
  </div>
</template>
```

### 自定义图片上传

```vue
<script setup>
import { TiptapEditor, TiptapMenu } from '@oiij/tiptap/components'

async function upload(file) {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch('/api/upload', { method: 'POST', body: form })
  return (await res.json()).url
}
</script>

<template>
  <TiptapEditor v-model:value="content">
    <TiptapMenu :upload="upload" />
  </TiptapEditor>
</template>
```

### 使用 Composable

```vue
<script setup>
import { useTipTap } from '@oiij/tiptap'
import { useTemplateRef } from 'vue'

const { value, insertImage } = useTipTap(useTemplateRef('editor'), {
  value: '<p>初始内容</p>',
})
</script>

<template>
  <div ref="editor" />
</template>
```

## 组件

### TiptapEditor

#### Props

| 属性         | 类型                     | 说明                                |
| ------------ | ------------------------ | ----------------------------------- |
| `value`      | `string`                 | 编辑器内容，支持 `v-model:value`    |
| `extensions` | `Extensions`             | 编辑器扩展，默认 StarterKit + Image |
| `options`    | `Partial<EditorOptions>` | 透传给 TipTap 的其他配置            |

#### Events

| 事件           | 参数              | 说明           |
| -------------- | ----------------- | -------------- |
| `update:value` | `(value: string)` | 内容更新时触发 |

#### Expose

| 属性          | 类型                 | 说明           |
| ------------- | -------------------- | -------------- |
| `editor`      | `ShallowRef<Editor>` | 编辑器实例     |
| `setContent`  | `(value: string)`    | 设置编辑器内容 |
| `insertImage` | `(src: string)`      | 插入图片       |

### TiptapMenu

自动通过 `provide/inject` 获取编辑器实例。

#### Props

| 属性        | 类型                                        | 默认值           | 说明                           |
| ----------- | ------------------------------------------- | ---------------- | ------------------------------ |
| `items`     | `readonly MenuItem[]`                       | 内置动作         | 工具栏动作列表                 |
| `upload`    | `(file: File) => string \| Promise<string>` | -                | 图片上传，未提供时转为 DataURL |
| `accept`    | `string`                                    | `'image/*'`      | 文件选择框 `accept`            |
| `ariaLabel` | `string`                                    | `'编辑器工具栏'` | 工具栏无障碍名称               |

#### 自定义动作

```ts
import type { MenuItem } from '@oiij/tiptap/components'

const items: MenuItem[] = [
  {
    name: 'bold',
    label: '加粗',
    icon: '<path d="..."/>',
    isActive: e => e.isActive('bold'),
    isDisabled: e => !e.can().toggleBold(),
    run: (e) => { e.chain().focus().toggleBold().run() },
  },
]
```

## API

### `useTipTap(templateRef, options?)`

编辑器实例随容器元素生命周期创建与销毁，容器重新挂载时会自动重建。

#### 参数

| 参数          | 类型                       | 说明                 |
| ------------- | -------------------------- | -------------------- |
| `templateRef` | `TemplateRef<HTMLElement>` | 编辑器容器的模板引用 |
| `options`     | `UseTipTapOptions`         | 配置选项             |

#### UseTipTapOptions

| 选项            | 类型                       | 说明                                   |
| --------------- | -------------------------- | -------------------------------------- |
| `value`         | `MaybeRefOrGetter<string>` | 编辑器内容，外部变化会同步到编辑器     |
| `extensions`    | `Extensions`               | 编辑器扩展，默认 `[StarterKit, Image]` |
| `tiptapOptions` | `Partial<EditorOptions>`   | 透传给 TipTap 的其他配置               |

#### 返回值

| 属性                             | 类型                         | 说明               |
| -------------------------------- | ---------------------------- | ------------------ |
| `editor`                         | `ShallowRef<Editor \| null>` | 编辑器实例         |
| `value`                          | `Ref<string>`                | 当前 HTML 内容     |
| `setContent(value, options?)`    | `Function`                   | 设置编辑器内容     |
| `getHTML()`                      | `() => string`               | 获取 HTML 内容     |
| `insertImage(src, alt?, title?)` | `Function`                   | 插入图片           |
| `destroy()`                      | `() => void`                 | 销毁编辑器         |
| `onRendered(callback)`           | `EventHookOn`                | 编辑器创建完成事件 |
| `onUpdate(callback)`             | `EventHookOn`                | 内容更新事件       |

### `useTiptapMenu(editor, actions)`

集中计算工具栏动作的激活与禁用状态。

| 属性         | 类型                                | 说明                     |
| ------------ | ----------------------------------- | ------------------------ |
| `state`      | `ComputedRef<{ active, disabled }>` | 动作状态，随事务自动刷新 |
| `exec(name)` | `(name: string) => void`            | 执行指定动作             |

## 样式自定义

样式由 css-render 注入，默认变量定义在 `.t-editor` 上，可通过 CSS 变量覆盖：

```css
.t-editor {
  --t-background: 0 0% 100%;
  --t-foreground: 240 10% 3.9%;
  --t-muted: 240 4.8% 95.9%;
  --t-muted-foreground: 240 3.8% 46.1%;
  --t-accent: 240 4.8% 95.9%;
  --t-accent-foreground: 240 5.9% 10%;
  --t-border: 240 5.9% 90%;
}
```

## 在线文档

[在线文档](https://oiij-use.vercel.app/tiptap/tiptap)
