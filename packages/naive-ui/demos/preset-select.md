# PresetSelect 配置选择器

## 功能描述

**PresetSelect** 是一个功能强大的配置选择器组件，提供了完整的选择器配置能力，包括远程数据请求、分页加载、防抖搜索、多选支持、自定义选项格式化等特性。它基于 Naive UI 的 Select + `useDataRequest` 实现，支持 list / count 字段点路径解析（如后端返回 `{ data: { items: [], total: 10 } }`）。

## 安装

```bash
pnpm add @oiij/naive-ui
# or
npm install @oiij/naive-ui
# or
yarn add @oiij/naive-ui
```

## 依赖

- `vue`: ^3.5.0
- `naive-ui`: ^2.45.0
- `vue-hooks-plus`: ^2.4.0
- `es-toolkit`: ^1.52.0

## 基本使用

<demo vue="./preset-select.vue" title="PresetSelect" />

## API

### `<PresetSelect />`

#### Props

| 属性             | 类型                                                  | 说明                                                                                                                 |
| ---------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `api`            | `(params: P) => Promise<D>`                           | 异步接口方法，接收一个参数对象                                                                                       |
| `value`          | `PresetSelectValue \| null`                           | 选择器的值，`null` 表示未选择 / 已清空（支持 `v-model:value`）                                                       |
| `fallbackLabel`  | `string \| ((val: string \| number) => SelectOption)` | 字符串作为所有缺失项的统一占位文案，函数可按值返回选项                                                               |
| `defaultParams`  | `Partial<P>`                                          | 默认请求参数；内置 page / pageSize 会在此值之后作为兜底，用户显式传入不会被覆盖                                      |
| `manual`         | `boolean`                                             | 是否手动触发请求，默认 `false`                                                                                       |
| `multiple`       | `boolean`                                             | 是否多选                                                                                                             |
| `disabled`       | `boolean`                                             | 是否禁用                                                                                                             |
| `debounce`       | `boolean \| number`                                   | 搜索防抖时间（毫秒）；传 `true` 使用默认 500ms                                                                       |
| `optionFormat`   | `OptionFormat<R>`                                     | 把响应列表项格式化为 Naive UI SelectOption / SelectGroupOption / false（过滤掉）                                     |
| `fields`         | `PresetSelectFields`                                  | 字段重命名；`list` / `count` 支持点路径（如 `'data.items'` / `'data.total'`）                                        |
| `pagination`     | `PaginationProps \| boolean`                          | 分页展示配置；传 `true` 使用默认配置；切换每页数量会自动回到第一页。`page` / `pageSize` / `itemCount` 由内部状态托管，传进来会被忽略——初始每页数量请用 `defaultParams: { pageSize: 20 }`             |
| `selectProps`    | `PresetSelectPassThroughProps`                        | 透传给 Naive UI Select 的配置；已排除 value / options / multiple / loading / show 等受控字段，不可覆盖               |
| `requestOptions` | `UseRequestOptions`                                   | vue-hooks-plus useRequest 原生配置                                                                                   |
| `requestPlugins` | `UseRequestPlugin[]`                                  | vue-hooks-plus useRequest 插件                                                                                       |
| `cache`          | `DataRequestCacheOptions`                             | 请求缓存配置；搜索词参与参数分桶，重新展开下拉时可直接命中，详见 [RemoteRequest 请求缓存](./remote-request#请求缓存) |
| `prefetch`       | `boolean`                                             | 是否在挂载时静默预取首屏数据，配合 `cache` 可在首次展开时直接命中                                                    |

#### Events

| 事件              | 参数                                                                                      | 说明                                                                |
| ----------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `before`          | `(params: P[])`                                                                           | 请求前（封装层事件钩子，先于 `requestOptions.onBefore` 触发）       |
| `success`         | `(data: D, params: P[])`                                                                  | 请求成功（先于 `requestOptions.onSuccess`，此时 pagination 已更新） |
| `error`           | `(error: Error, params: P[])`                                                             | 请求失败                                                            |
| `finally`         | `(params: P[], data?: D, err?: Error)`                                                    | 请求结束（无论成功失败）                                            |
| `update:show`     | `(show: boolean)`                                                                         | 下拉显隐变化时                                                      |
| `update:value`    | `(val: V \| null, option: SelectOption \| SelectOption[] \| null, raw: R \| R[] \| null)` | 值变更时（支持 `v-model:value`）                                    |
| `updateValue`     | `(val: V \| null, option: SelectOption \| SelectOption[] \| null, raw: R \| R[] \| null)` | 值变更时（与 `update:value` 同时触发）                              |
| `update:page`     | `(page: number)`                                                                          | 页码变更时                                                          |
| `update:pageSize` | `(pageSize: number)`                                                                      | 每页数量变更时                                                      |

#### Slots

| 插槽           | 作用域   | 说明                                                         |
| -------------- | -------- | ------------------------------------------------------------ |
| `header`       | 暴露对象 | 下拉顶部内容                                                 |
| `footer`       | 暴露对象 | **完全替换**底部 action 区域（传了它，`footer-extra` 与分页器都不渲染） |
| `footer-extra` | 暴露对象 | 底部附加操作区，与分页器并排靠左（`extra` 在前）             |
| `empty`        | 暴露对象 | 空状态                                                       |
| `arrow`        | 暴露对象 | 选择器箭头                                                   |

> `footer` / `footer-extra` / `pagination` 都不存在时不会渲染底部区域（避免下拉里留一条空白）。`footer` 语义与 NSelect 原生插槽一致——它替换整个 action 区域，需要分页时请自行在 `footer` 里渲染，或改用 `footer-extra` + `pagination`。

未传 `footer` 时底部布局固定为：`footer-extra` 靠左、分页器**贴右**；分页器默认 `size="small"`，需要更大可传 `pagination.size`（如 `{ size: 'medium' }`）覆盖。

#### 选项与字段

- `fields.label` / `fields.value` / `fields.children` **只描述响应行的字段名**；组件内部会把行统一映射成 Naive UI 标准 `SelectOption`（`label` / `value` / `children`）再交给 `NSelect`。
- `optionFormat` 必须返回标准键的 `SelectOption` / `SelectGroupOption`（`{ label, value }`，分组用 `type: 'group'` + `children`），返回 `false` / `null` / `undefined` 表示过滤掉该行。
- 组件不会把 `labelField` / `valueField` / `childrenField` 传给 `NSelect`（`selectProps` 中也已排除）。这很重要：一旦透传自定义字段名，`optionFormat` 返回的标准键就全部读不到，所有选项的 `value` 都是 `undefined`，表现为**整列同时高亮（pending/selected）且没有文字**。

#### Expose（通过 ref 访问）

继承自 `useDataRequest` 的全部返回值 + Select 实例：

| 属性/方法              | 类型                                                                    | 说明                                                         |
| ---------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------ |
| `loading`              | `Readonly<Ref<boolean>>`                                                | 请求进行中                                                   |
| `data`                 | `Readonly<Ref<D \| undefined>>`                                         | 原始响应数据                                                 |
| `list`                 | `ComputedRef<R[]>`                                                      | 列表数据（按 `fields.list` 点路径解析）                      |
| `pagination`           | `Ref<UseDataRequestPagination>`                                         | 分页状态（可手动写 `.value.page = 2`；包含 `pageCount`）     |
| `paginationProps`      | `ComputedRef<{ page, pageSize, itemCount, showSizePicker, pageSizes }>` | 可直接丢给 `<n-pagination v-bind>` 的 props 对象             |
| `runParams(next)`      | `(next: Partial<P>) => void`                                            | 基于当前参数 + 增量参数发起请求                              |
| `runParamsAsync(next)` | `(next: Partial<P>) => Promise<D>`                                      | 同上，返回 Promise                                           |
| `getQuery()`           | `() => P`                                                               | 安全读取当前请求参数                                         |
| `setParams(next)`      | `(next: Partial<P>) => void`                                            | 合并当前参数（不发起请求）                                   |
| `selectInst`           | `Ref<SelectInst \| null>`                                               | Naive UI Select 原生实例                                     |
| `forgetSelected(keys)` | `(keys: (string \| number)[]) => void`                                  | 清除已选项缓存中的指定值，行被删除后调用避免继续展示旧 label |
| … 其余                 | 同 `useDataRequest` 返回值                                              | ——                                                           |

> 已选项会缓存，跨页 / 搜索后 label 与多选的 raw 仍可还原；从未加载过的值可能只有 fallback（或 `fallbackLabel`）。缓存按 LRU 维护（上限 500 条），只在行被「选中 / 回显」时写入，翻页浏览不会无限增长。

#### 配置快照约束

`api` / `defaultParams` / `debounce` / `optionFormat` 都在 `setup` 期被读取并固化：

- `api` 换成另一个函数不会切换请求源，需要重建组件（`<PresetSelect :key="apiVersion" />`）。
- `defaultParams` 的后续修改不会合并进请求；需要改参数请用 `runParams()` / `setParams()`。
- `debounce` 改值不改变已生效的防抖间隔。

`api` 必须返回 Promise 且满足 `fields` 描述的 list / count 结构；请求函数在 vue-hooks-plus 的 `useRequest` 中被调用，因此 **必须在 `setup`（或 `app.runWithContext`）内使用本组件**。

## 类型定义

```ts
/** 等同于共享的 PresetValue */
export type PresetSelectValue = string | number | (string | number)[] | null

export type OptionFormat<R> = (row: R) => SelectOption | SelectGroupOption | false | undefined | null

export type PresetSelectFields = DataRequestFields & {
  /** 选项显示文本字段名 */
  label?: string
  /** 选项值字段名 */
  value?: string
  /** 搜索请求参数字段名 */
  search?: string
  /** 子节点字段名（分组） */
  children?: string
}

export type UseDataRequestPagination = {
  /** 当前页码 */
  page: number
  /** 每页大小 */
  pageSize: number
  /** 总数据量 */
  itemCount: number
  /** 总页数，由 itemCount 和 pageSize 自动计算，不要手动修改 */
  pageCount: number
}
```

## 使用示例

### 基础用法

```vue
<script setup>
import { PresetSelect } from '@oiij/naive-ui'
import { ref } from 'vue'

const value = ref('')

async function fetchData(params) {
  const res = await fetch('/api/users', { body: JSON.stringify(params) })
  return res.json()
}
</script>

<template>
  <PresetSelect
    v-model:value="value"
    :api="fetchData"
    :option-format="row => ({ label: row.name, value: row.id })"
  />
</template>
```

### 点路径 + 防抖搜索 + 分页

```vue
<script setup>
import { PresetSelect } from '@oiij/naive-ui'
import { ref } from 'vue'

const value = ref()

async function fetchData(params) {
  // 后端返回 { code: 0, data: { items: [...], total: 100 } }
  return await api.searchUsers(params)
}
</script>

<template>
  <PresetSelect
    v-model:value="value"
    :api="fetchData"
    :debounce="300"
    :pagination="true"
    :fields="{ list: 'data.items', count: 'data.total', search: 'keyword' }"
    :option-format="row => ({ label: row.name, value: row.id })"
  />
</template>
```
