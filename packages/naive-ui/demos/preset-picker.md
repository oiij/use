# PresetPicker 配置选择器

## 功能描述

**PresetPicker** 是一个功能强大的配置选择器组件，提供了完整的选择器配置能力，包括模态框选择、表格展示、多选支持、清空功能等特性。它基于 Naive UI 的 Button、Modal 和 DataTable 组件实现，为 Vue 应用提供了灵活的选择器配置解决方案。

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

## 基本使用

<demo vue="./preset-picker.vue" title="PresetPicker" />

## API

### `<PresetPicker />`

配置选择器组件。

#### Props

| 属性               | 类型                                            | 说明                                                               |
| ------------------ | ----------------------------------------------- | ------------------------------------------------------------------ |
| `value`            | `PresetPickerValue \| null`                     | 选择器的值，`null` 表示未选择 / 已清空，支持 `v-model:value`       |
| `fallbackLabel`    | `string \| ((val: string \| number) => string)` | 选择器的值为空时的提示；字符串为统一占位文案，多选时直接展示该文案 |
| `multiple`         | `boolean`                                       | 是否多选                                                           |
| `disabled`         | `boolean`                                       | 是否禁用                                                           |
| `clearable`        | `boolean`                                       | 是否可清空                                                         |
| `tooltip`          | `boolean`                                       | 是否显示提示，默认 `true`                                          |
| `placeholder`      | `string`                                        | 输入框占位符，默认 `'请选择'`                                      |
| `type`             | `ButtonProps['type']`                           | 按钮类型                                                           |
| `columns`          | `DataTableColumns`                              | 数据列                                                             |
| `selectionOptions` | `TableSelectionColumn`                          | 选择列配置                                                         |
| `fields`           | `{ label?: string, value?: string }`            | 字段映射（label / value）                                          |
| `buttonProps`      | `ButtonProps`                                   | 按钮配置                                                           |
| `clearButtonProps` | `ButtonProps`                                   | 清空按钮配置                                                       |
| `badgeProps`       | `BadgeProps`                                    | 徽章配置                                                           |
| `modalProps`       | `ModalProps`                                    | 弹窗配置                                                           |

#### Events

| 事件            | 参数                                      | 说明                   |
| --------------- | ----------------------------------------- | ---------------------- |
| `update:value`  | `(val: V \| null, raw: R \| R[] \| null)` | 值更新时               |
| `updateValue`   | `(val: V \| null, raw: R \| R[] \| null)` | 值更新时（与上者同时） |
| `afterEnter`    | -                                         | 弹窗进入动画结束时     |
| `afterLeave`    | -                                         | 弹窗离开动画结束时     |
| `esc`           | -                                         | 按下 esc 键时          |
| `maskClick`     | -                                         | 点击遮罩层时           |
| `update:show`   | `(val: boolean)`                          | 弹窗显示状态更新时     |
| `close`         | -                                         | 弹窗关闭时             |
| `negativeClick` | -                                         | 取消按钮点击时         |
| `positiveClick` | -                                         | 确定按钮点击时         |

> 多选时 `raw` 仅包含已加载到的行，数量可能少于 `keys`。

#### Expose（通过 ref 访问）

| 属性/方法                    | 类型                                      | 说明                                                    |
| ---------------------------- | ----------------------------------------- | ------------------------------------------------------- |
| `showModalFlag`              | `Ref<boolean>`                            | 弹窗是否显示                                            |
| `checkedRowKeys`             | `Ref<(string \| number)[]>`               | 选中行键                                                |
| `checkedRows`                | `Ref<R[]>`                                | 选中行数据                                              |
| `columns`                    | `DataTableColumns`                        | 响应式列数组（selection 列 + 用户 columns 实时同步）    |
| `showModal()`                | `() => void`                              | 打开弹窗                                                |
| `updateCheckedRowKeysEffect` | `(keys, rows, meta, currentData) => void` | 同步选中行键 / 行数据（check / uncheck / checkAll / uncheckAll 全覆盖） |
| `clickRowEffect(row)`        | `(row: R, index?, event?) => void`        | 行点击切换选中（自动跳过复选框 / 单选列的点击）         |
| `handleLoadedRows(rows)`     | `(rows: R[]) => void`                     | 数据加载后补齐已选行的原始数据（接到表格的 `loaded-rows`） |
| `clearValue()`               | `() => void`                              | 清空值                                                  |
| `setCheckedRowKeys(keys)`    | `(keys: (string \| number)[]) => void`    | 设置选中行键                                            |
| `setCheckedRows(rows)`       | `(rows: R[]) => void`                     | 设置选中行数据                                          |
| `pruneSelection(keys)`       | `(keys: (string \| number)[]) => void`    | 移除本地指定选中项（不触发 value 更新），行被删除后调用 |
| `runPositiveClick()`         | `() => void`                              | 执行确定按钮逻辑                                        |

#### Slots

| 插槽                | 参数（slotProps）                                  | 说明                                                       |
| ------------------- | -------------------------------------------------- | ---------------------------------------------------------- |
| `default`           | `columns` / `checkedRowKeys` / `checkedRows` / `clickRowEffect` / `updateCheckedRowKeysEffect` / `runPositiveClick` / `handleLoadedRows` / `showModal` 等 | 弹窗内容，通常放 `DataTablePlus`      |
| `button`            | -                                                  | 主按钮文案（默认「已选择」/ label）                        |
| `button-icon`       | -                                                  | 主按钮图标                                                 |
| `clear-button`      | -                                                  | 自定义清空按钮（替换内置圆形按钮）                         |
| `clear-icon`        | -                                                  | 清空按钮图标                                               |
| `modal-header`      | -                                                  | 弹窗标题区                                                 |
| `modal-icon`        | -                                                  | 弹窗标题图标                                               |
| `modal-close`       | -                                                  | 弹窗关闭按钮                                               |
| `modal-action`      | `slotProps`                                        | **替换**整个底部操作区（替换掉「取消 / 确认」，语义同 `PresetSelect` 的 `#footer`） |
| `modal-action-extra`| `slotProps`                                        | 追加在「取消 / 确认」左侧的自定义按钮                      |

#### 行为说明

- 外部修改 `value` 会立即同步选中键，并清理无效行（已不在 value 内的 `checkedRows`）。
- `columns` / `selectionOptions` / `multiple` 变化会实时反映到表格列；内部列是父级列对象的**浅克隆**，表格写入的筛选 / 排序状态不会污染父级 `columns`。
- 勾选有三条路径都可用：点复选框（`update:checked-row-keys` → `updateCheckedRowKeysEffect`）、点整行（`click-row` → `clickRowEffect`）、`setCheckedRowKeys()` 命令式设置。点复选框时 `clickRowEffect` 会自动跳过，不会与勾选事件互相抵消。
- `handleLoadedRows` 已放进插槽属性与 expose，接 `@loaded-rows="handleLoadedRows"` 即可让「已选但本页未加载」的行还原 label；不接也能工作，只是这些行会落到 `fallbackLabel`。
- 清空按钮调用 `clearValue()`：**多选回传空数组 `[]`，单选回传 `null`**，并同时清空本地勾选，因此 `v-model` 绑定 `Ref<number[]>` 时不会拿到 `null`。
- 按钮文案：多选且有选中项时固定显示「已选择」（数量看徽标）；`value` 为 `null` / `[]` / 单选空值时回落到 `placeholder`，不会出现「已选择」但徽标为 0 的矛盾状态。
- 弹窗底部操作区：不传插槽时始终渲染「取消 / 确认」，点确认按 `value` 回传选中键与已加载行；只想加按钮用 `#modal-action-extra`（会保留确认入口），需要整块自绘再用 `#modal-action`。
- 弹窗宽度自适应插槽内容（默认的 `.n-dialog` 446px 会被覆盖），需要固定宽度时传 `modal-props.style.width`，例如 `:modal-props="{ style: { width: '900px' } }"`。
- 表格放弹窗里建议 `width: 100%` + 外层容器限宽，避免在窄屏下超出视口被裁切。

## 类型定义

```ts
export type PresetPickerValue = string | number | (string | number)[] | null

export type PresetPickerProps<V, R> = {
  /**
   * 选择器的值，null 表示未选择 / 已清空
   */
  value?: V | null
  /**
   * 选择器的值为空时的提示
   */
  fallbackLabel?: string | ((val: string | number) => string)
  /**
   * 是否多选
   */
  multiple?: boolean
  /**
   * 是否禁用
   */
  disabled?: boolean
  /**
   * 是否可清空
   */
  clearable?: boolean
  /**
   * 是否显示提示，默认 true
   */
  tooltip?: boolean
  /**
   * 输入框占位符，默认 '请选择'
   */
  placeholder?: string
  /**
   * 按钮类型
   */
  type?: ButtonProps['type']
  /**
   * 数据列
   */
  columns?: DataTableColumns<R>
  /**
   * 选择列配置
   */
  selectionOptions?: TableSelectionColumn
  /**
   * 数据列配置
   */
  fields?: { label?: string, value?: string }
  /**
   * 按钮配置
   */
  buttonProps?: ButtonProps & ClassStyle
  /**
   * 清空按钮配置
   */
  clearButtonProps?: ButtonProps & ClassStyle
  /**
   * 徽章配置
   */
  badgeProps?: BadgeProps & ClassStyle
  /**
   * 弹窗配置
   */
  modalProps?: ModalProps & ClassStyle
}
```

## 使用示例

### 基础用法

```vue
<script setup>
import { PresetPicker } from '@oiij/naive-ui'
import { ref } from 'vue'

const value = ref(null)
const data = [
  { id: 1, name: '张三', age: 18 },
  { id: 2, name: '李四', age: 20 }
]

const columns = [
  { title: '姓名', key: 'name' },
  { title: '年龄', key: 'age' }
]
</script>

<template>
  <PresetPicker
    v-model:value="value"
    :data="data"
    :columns="columns"
    :fields="{ label: 'name', value: 'id' }"
  />
</template>
```

### 多选

```vue
<script setup>
import { PresetPicker } from '@oiij/naive-ui'
import { ref } from 'vue'

const value = ref([])
const data = [
  { id: 1, name: '张三' },
  { id: 2, name: '李四' },
  { id: 3, name: '王五' }
]

const columns = [
  { title: '姓名', key: 'name' }
]
</script>

<template>
  <PresetPicker
    v-model:value="value"
    :data="data"
    :columns="columns"
    :multiple="true"
    :fields="{ label: 'name', value: 'id' }"
  />
</template>
```

### 弹窗宽度与清空语义

弹窗默认按插槽内容自适应宽度；要固定宽度就传 `modalProps.style.width`。

```vue
<script setup>
import { PresetPicker } from '@oiij/naive-ui'
import { ref } from 'vue'

// 多选：清空后仍是数组（[]），不会是 null
const value = ref([])
</script>

<template>
  <PresetPicker
    v-model:value="value"
    :multiple="true"
    :columns="columns"
    :fields="{ label: 'name', value: 'id' }"
    :modal-props="{ style: { width: '900px' } }"
  >
    <template #default="{ columns, checkedRowKeys, clickRowEffect, updateCheckedRowKeysEffect, runPositiveClick, handleLoadedRows }">
      <div style="width: 840px; max-width: 100%">
        <NDataTablePlus
          pagination
          search
          style="width: 100%; height: 440px"
          :api="api"
          :columns="columns"
          :data-table-props="{ checkedRowKeys }"
          @click-row="clickRowEffect"
          @dblclick-row="runPositiveClick"
          @loaded-rows="handleLoadedRows"
          @update:checked-row-keys="updateCheckedRowKeysEffect"
        />
      </div>
    </template>
  </PresetPicker>
</template>
```
