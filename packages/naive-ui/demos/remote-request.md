# RemoteRequest 远程请求

## 功能描述

**RemoteRequest** 是一个功能强大的远程请求组件，提供了完整的异步数据请求能力，包括 API 调用、参数管理、请求状态控制、分页管理等特性。它基于 `useDataRequest` + VueHooks Plus 的 useRequest 实现，支持 list / count 字段点路径解析（如后端返回 `{ data: { items: [], total: 10 } }`）。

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
- `naive-ui`: ^2.45.0（可选，仅分页场景）
- `vue-hooks-plus`: ^2.4.0
- `es-toolkit`: ^1.52.0

## 基本使用

<demo vue="./remote-request.vue" title="RemoteRequest" />

## API

### `<RemoteRequest />`

#### Props

| 属性             | 类型                        | 说明                                                                                     |
| ---------------- | --------------------------- | ---------------------------------------------------------------------------------------- |
| `api`            | `(params: P) => Promise<D>` | 异步接口方法，接收一个参数对象，返回 Promise                                             |
| `defaultParams`  | `object`                    | 默认请求参数；内置 page / pageSize 会在此值之后作为兜底，用户显式传入不会被覆盖          |
| `manual`         | `boolean`                   | 是否手动触发请求，默认 `false`                                                           |
| `fields`         | `DataRequestFields`         | 字段重命名；`list` / `count` 支持点路径（如 `'data.items'` / `'data.total'`）            |
| `requestOptions` | `UseRequestOptions`         | vue-hooks-plus useRequest 原生配置（包含 onBefore / onSuccess / onError / onFinally 等） |
| `requestPlugins` | `UseRequestPlugin[]`        | vue-hooks-plus useRequest 插件                                                           |
| `cache`          | `DataRequestCacheOptions`   | 请求缓存配置；开启后相同参数在新鲜期内直接复用缓存，详见下方「请求缓存」                 |

#### Events

| 事件                | 参数                                   | 说明                                                                         |
| ------------------- | -------------------------------------- | ---------------------------------------------------------------------------- |
| `before`            | `(params: P[])`                        | 数据加载前（封装层事件钩子，先于 `requestOptions.onBefore` 触发）            |
| `success`           | `(data: D, params: P[])`               | 数据加载完成（先于 `requestOptions.onSuccess` 触发，此时 pagination 已更新） |
| `error`             | `(error: Error, params: P[])`          | 数据加载失败                                                                 |
| `finally`           | `(params: P[], data?: D, err?: Error)` | 数据加载完成或失败                                                           |
| `pagination-change` | `(state: UseDataRequestPagination)`    | 分页状态变更时触发（首次加载完成、`runParams` 换页等）                       |

#### Expose（通过 ref 访问）

继承自 `useDataRequest` 的全部返回值，常用：

| 属性/方法              | 类型                                                                               | 说明                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `loading`              | `Readonly<Ref<boolean>>`                                                           | 请求进行中                                                                       |
| `data`                 | `Readonly<Ref<D \| undefined>>`                                                    | 原始响应数据                                                                     |
| `list`                 | `ComputedRef<R[]>`                                                                 | 列表数据（按 `fields.list` 点路径解析，路径缺失时返回空数组）                    |
| `pagination`           | `Ref<UseDataRequestPagination>`                                                    | 分页状态（可手动写 `.value.page = 2`；包含 `pageCount`）                         |
| `paginationProps`      | `ComputedRef<{ page, pageSize, itemCount, pageCount, showSizePicker, pageSizes }>` | 可直接丢给 `<n-pagination v-bind>` 或 `<n-data-table :pagination>` 的 props 对象 |
| `run(params)`          | `(params?: P) => void`                                                             | 发起一次请求（不返回 Promise，需要结果请用 `runAsync`）                          |
| `runAsync(params)`     | `(params?: P) => Promise<D>`                                                       | 发起一次请求（返回 Promise）                                                     |
| `runParams(next)`      | `(next: Partial<P>) => void`                                                       | 基于当前参数 + 增量参数发起请求                                                  |
| `runParamsAsync(next)` | `(next: Partial<P>) => Promise<D>`                                                 | 同上，返回 Promise                                                               |
| `getQuery()`           | `() => P`                                                                          | 安全读取当前请求参数；尚未发起请求（manual 模式）时返回默认参数种子              |
| `setParams(next)`      | `(next: Partial<P>) => void`                                                       | 合并当前参数（**不**发起请求，需手动调用 `run` / `runParams`）                   |
| `refresh()`            | `() => void`                                                                       | 用当前参数重新发起请求                                                           |
| `cancel()`             | `() => void`                                                                       | 取消请求                                                                         |
| `mutate(data)`         | `(data?: D) => void`                                                               | 直接修改响应数据（不触发请求），并同步写回请求缓存                               |
| `fromCache`            | `Ref<boolean>`                                                                     | 当前数据是否命中缓存                                                             |
| `runOptimistic`        | `(next, updater, options?) => Promise<D>`                                          | 乐观更新：先改本地数据与缓存，再发起请求，失败自动回滚                           |
| `invalidateCache`      | `(next?: Partial<P>) => void`                                                      | 使缓存失效，不传参数时清空当前命名空间                                           |
| `clearRequestCache`    | `() => void`                                                                       | 清空全部请求缓存（内存与持久化存储）                                             |
| `warmCache`            | `(next?: Partial<P>) => Promise<void>`                                             | 静默预热缓存，不改变当前数据、`loading` 与参数                                   |
| `onPaginationChange`   | `(cb: (state: UseDataRequestPagination) => void) => void`                          | 分页变更监听（可多次注册，返回取消函数）                                         |

> **使用约束**：`api` / `defaultParams` 在 `setup` 期读取并固化（组件内交给 `useRequest`）。替换 `api` 函数不会切换请求源，需要先用 `runParams()` / `setParams()` 改参数，或给组件换 `:key` 重建。同理，`useDataRequest` 内部调用了 vue-hooks-plus 的 `useRequest`，必须在 `setup`（或 `app.runWithContext`）内调用，在普通 ts 模块 / Pinia store 顶层调用会收到 `inject() can only be used inside setup()` 告警并拿不到全局配置。

## 类型定义

```ts
export type DataRequestFields = Record<string, string | undefined> & {
  /** 请求参数里的页码字段名，默认 'page' */
  page?: string
  /** 请求参数里的每页大小字段名，默认 'pageSize' */
  pageSize?: string
  /** 响应数据里的列表字段名，支持点路径（如 'data.items'），默认 'list' */
  list?: string
  /** 响应数据里的总数字段名，支持点路径（如 'data.total'），默认 'count' */
  count?: string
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
import { RemoteRequest } from '@oiij/naive-ui'

async function fetchData(params) {
  const res = await fetch('/api/data', { body: JSON.stringify(params) })
  return res.json()
}
</script>

<template>
  <RemoteRequest :api="fetchData">
    <template #default="{ data, loading }">
      <div v-if="loading">
        加载中...
      </div>
      <div v-else>
        {{ data }}
      </div>
    </template>
  </RemoteRequest>
</template>
```

### 点路径字段 + 分页事件

```vue
<script setup>
import { RemoteRequest } from '@oiij/naive-ui'
import { ref } from 'vue'

const remoteRef = ref()

async function fetchData(params) {
  // 后端返回形如 { code: 0, data: { items: [...], total: 100 } }
  const res = await fetch('/api/users', { body: JSON.stringify(params) })
  return res.json()
}

remoteRef.value?.onPaginationChange((state) => {
  console.log('分页变了', state.page, state.pageSize, state.itemCount, state.pageCount)
})
</script>

<template>
  <RemoteRequest
    ref="remoteRef"
    :api="fetchData"
    :fields="{ list: 'data.items', count: 'data.total' }"
  />
</template>
```

### 请求缓存

传入 `cache` 即可开启自动缓存。缓存 key 由命名空间与请求参数共同决定，分页、搜索、筛选天然分桶，因此「第 1 页 → 第 2 页 → 第 1 页」不会重复请求：

```vue
<script setup>
import { RemoteRequest } from '@oiij/naive-ui'

async function fetchData(params) {
  const res = await fetch('/api/users', { body: JSON.stringify(params) })
  return res.json()
}
</script>

<template>
  <RemoteRequest
    :api="fetchData"
    :cache="{ key: 'user-list', staleTime: 60_000, storage: 'session' }"
  />
</template>
```

| 字段        | 类型                                         | 默认值     | 说明                                                    |
| ----------- | -------------------------------------------- | ---------- | ------------------------------------------------------- |
| `key`       | `string`                                     | —          | 必填，缓存命名空间；建议带上用户 / 租户维度避免串数据   |
| `cacheTime` | `number`                                     | `300000`   | 条目存活时间（毫秒），`-1` 永不过期                     |
| `staleTime` | `number`                                     | `60000`    | 新鲜期（毫秒），期内命中缓存不再请求；`-1` 表示永远新鲜 |
| `mode`      | `'swr' \| 'network-first'`                   | `'swr'`    | 过期后先返回旧数据再后台刷新，或等待请求返回            |
| `storage`   | `'memory' \| 'session' \| 'local' \| 适配器` | `'memory'` | 存储位置；持久化单条超过 512KB 会跳过并告警             |
| `max`       | `number`                                     | `50`       | 单个命名空间最多缓存的参数组合数                        |
| `exclude`   | `string[]`                                   | —          | 不参与缓存 key 计算的参数（时间戳、nonce 等）           |
| `hash`      | `(params: P) => string`                      | —          | 自定义缓存 key 生成函数                                 |

缓存命中时仍会完整触发 `before` / `success` / `pagination-change` 事件，分页状态与表格筛选回显不受影响。

同一 `key` 的多个实例会自动同步：任一实例写入缓存（请求成功、`mutate`、乐观更新）时，参数一致的其它实例会同步数据；任一实例调用 `invalidateCache()` 时，已加载过的其它实例会自动重新拉取当前页。未加载过的实例（如手动模式尚未展开）不会被被动写入数据。

手动模式（`manual: true`）可配合 `warmCache` 预取，首次展开直接命中缓存：

```ts
// 组件挂载、列表行悬浮时提前取数
void remoteRef.value?.warmCache({ page: 1 })
```

### 乐观更新

`runOptimistic` 会先修改本地数据与缓存，再发起请求；请求失败时自动回滚数据与缓存：

```ts
// 删除一行：先本地移除，服务端失败时自动还原
await remoteRef.value?.runOptimistic(
  { page: 1 },
  current => ({
    ...current,
    list: current.list.filter(row => row.id !== id),
    count: current.count - 1,
  }),
)
```

注意：

- 更新函数必须是不可变更新（返回新对象），内部按引用保存快照，不会深拷贝大列表
- `next` 若修改了分页、搜索等参与缓存 key 的参数，乐观更新没有意义，会自动降级为普通请求
- 列表增删会改变数据的分页归属（第一页删除一行后，第二页首行会挤到第一页），因此默认清空整个命名空间缓存；只更新单行且不影响分页时，可传 `{ invalidate: 'current' }` 只失效当前页
- 需要乐观阶段就修正分页数字时传 `patchPagination`（如 `{ itemCount: count - 1 }`），失败会随数据一起回滚
- 服务端成功后会用返回数据覆盖乐观值；失败时如需保持乐观结果，可传 `{ rollback: false }`
- `refresh()` 会命中缓存，需要强制刷新时先 `invalidateCache()` 再 `refresh()`
