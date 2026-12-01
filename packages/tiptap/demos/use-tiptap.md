# TiptapEditor

基于 TipTap 的富文本编辑器组件，样式由 css-render 运行时注入，支持主题变量与暗黑模式。

## 功能

- 富文本编辑（加粗、斜体、删除线、行内代码）
- 标题（H1-H6）
- 列表（有序/无序）
- 代码块、块引用、水平线
- 图片插入，支持自定义上传函数
- 撤销/重做
- 暗黑模式支持

## 安装

```bash
# 使用 pnpm
pnpm add @oiij/tiptap @oiij/css-render @tiptap/core @tiptap/pm @tiptap/starter-kit @tiptap/extension-image @vueuse/core

# 使用 npm
npm install @oiij/tiptap @oiij/css-render @tiptap/core @tiptap/pm @tiptap/starter-kit @tiptap/extension-image @vueuse/core
```

## 基本使用

> 无需引入样式文件，样式随组件自动注入。

<demo vue="./use-tiptap.vue" title="TiptapEditor" />

## 组件

### TiptapEditor

编辑器组件。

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

工具栏组件，无需传参，自动通过 provide/inject 获取编辑器实例。

#### Props

| 属性        | 类型                                        | 默认值           | 说明                           |
| ----------- | ------------------------------------------- | ---------------- | ------------------------------ |
| `items`     | `readonly MenuItem[]`                       | 内置动作         | 工具栏动作列表                 |
| `upload`    | `(file: File) => string \| Promise<string>` | -                | 图片上传，未提供时转为 DataURL |
| `accept`    | `string`                                    | `'image/*'`      | 文件选择框 `accept`            |
| `ariaLabel` | `string`                                    | `'编辑器工具栏'` | 工具栏无障碍名称               |

内置功能按钮：

- 文本格式：加粗、斜体、删除线、行内代码
- 段落格式：段落、H1-H6
- 列表：无序列表、有序列表
- 块元素：代码块、块引用、水平线、硬换行
- 媒体：图片插入
- 其他：清除格式、清除节点、撤销、重做

## Composable

### `useTipTap(templateRef, options?)`

编辑器实例随容器元素生命周期创建与销毁。

```ts
import { useTipTap } from '@oiij/tiptap'

const { value, editor, setContent, insertImage, onRendered, onUpdate } = useTipTap(
  templateRef,
  {
    value: '<p>初始内容</p>',
    extensions: [/* 自定义扩展 */],
    tiptapOptions: { editable: true },
  },
)
```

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

| 属性          | 类型                          | 说明               |
| ------------- | ----------------------------- | ------------------ |
| `editor`      | `ShallowRef<Editor \| null>`  | 编辑器实例         |
| `value`       | `Ref<string>`                 | 当前 HTML 内容     |
| `setContent`  | `(value, options?) => void`   | 设置内容           |
| `getHTML`     | `() => string`                | 获取 HTML 内容     |
| `insertImage` | `(src, alt?, title?) => void` | 插入图片           |
| `destroy`     | `() => void`                  | 销毁编辑器         |
| `onRendered`  | `EventHookOn`                 | 编辑器创建完成事件 |
| `onUpdate`    | `EventHookOn`                 | 内容更新事件       |

### `useTiptapMenu(editor, actions)`

集中计算工具栏动作的激活与禁用状态，随编辑器事务自动刷新。

| 属性         | 类型                                | 说明     |
| ------------ | ----------------------------------- | -------- |
| `state`      | `ComputedRef<{ active, disabled }>` | 动作状态 |
| `exec(name)` | `(name: string) => void`            | 执行动作 |

## 暗黑模式

添加 `.dark` class 到父元素即可启用暗黑模式：

```vue
<template>
  <div class="dark">
    <TiptapEditor v-model:value="content">
      <TiptapMenu />
    </TiptapEditor>
  </div>
</template>
```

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
