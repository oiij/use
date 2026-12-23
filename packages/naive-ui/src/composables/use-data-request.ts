import type { EventHookOn } from '@vueuse/core'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'
/**
 * 用于处理数据请求的组合式 API
 * 基于 vue-hooks-plus 的 useRequest，提供分页管理、响应式参数、点路径字段解析等能力
 */
import type { UseRequestOptions, UseRequestPlugin, useRequestResult } from 'vue-hooks-plus/es/useRequest/types'
import type { DataRequestCacheOptions } from './_request-cache'
import { createEventHook } from '@vueuse/core'
import { computed, getCurrentScope, onScopeDispose, reactive, ref, toValue } from 'vue'
import useRequest from 'vue-hooks-plus/es/useRequest'
import { clearRequestCache, createRequestCache } from './_request-cache'

export type { DataRequestCacheOptions, RequestCacheAdapter, RequestCacheStorage } from './_request-cache'

/**
 * 可重放的事件钩子
 * vue-hooks-plus 的 useRequest 在 setup 期就会发起首次请求，而调用方拿到返回值之后才能注册监听，
 * 因此首个 before 事件会落空。这里把「无监听时触发」的参数缓存下来，等第一个监听注册时补发一次，
 * 让 @before 能覆盖首次自动请求；有监听时行为与 createEventHook 一致
 * @template T 事件参数元组
 * @returns on 注册监听（返回 { off }），trigger 触发监听
 */
function createReplayableHook<T extends unknown[]>() {
  const listeners = new Set<(...args: T) => void>()
  let replayArgs: T | undefined

  return {
    on(fn: (...args: T) => void) {
      listeners.add(fn)
      if (replayArgs) {
        const args = replayArgs
        replayArgs = undefined
        fn(...args)
      }
      return {
        off: () => {
          listeners.delete(fn)
        },
      }
    },
    trigger(...args: T) {
      if (listeners.size === 0) {
        replayArgs = args
        return
      }
      for (const fn of [...listeners])
        fn(...args)
    },
  }
}

/**
 * 数据对象类型
 */
export type DataObject = Record<string, any>

/**
 * 分页配置默认值
 * 统一由 useDataRequest、DataTablePlus、PresetSelect 复用，避免各处默认值漂移
 */
export const DEFAULT_PAGE_SIZES: number[] = [10, 20, 30, 50, 100]

/**
 * 默认每页大小
 * 与 DEFAULT_PAGE_SIZES 首项保持一致，供分页状态初始化使用
 */
export const DEFAULT_PAGE_SIZE: number = DEFAULT_PAGE_SIZES[0] ?? 10

/**
 * 数据请求字段配置
 * 用于自定义请求参数和响应数据的字段名；list / count 支持点路径（如 'data.items'）
 */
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

/**
 * 数据请求配置选项
 * @template P 请求参数类型
 * @template D 响应数据类型
 */
export type UseDataRequestOptions<P extends DataObject = DataObject, D extends DataObject = DataObject> = {
  /** 默认请求参数，会与内置分页参数合并（内置 page / pageSize 作为兜底，用户显式传入的值优先） */
  defaultParams?: MaybeRefOrGetter<Partial<P>>
  /** 是否手动触发请求，默认 false（组件挂载时自动请求） */
  manual?: boolean
  /** 字段配置，覆盖默认字段名（page / pageSize / list / count） */
  fields?: DataRequestFields
  /** vue-hooks-plus useRequest 原生配置选项 */
  requestOptions?: UseRequestOptions<D, P[]>
  /** vue-hooks-plus useRequest 插件 */
  requestPlugins?: UseRequestPlugin<D, P[]>[]
  /** 请求缓存配置，开启后相同参数在新鲜期内直接复用缓存 */
  cache?: DataRequestCacheOptions<P>
}

/**
 * 乐观更新配置
 */
export type RunOptimisticOptions = {
  /** 请求失败时是否回滚到乐观更新前的数据，默认 true */
  rollback?: boolean
  /**
   * 乐观阶段同步修正分页状态（如删除一行后 `itemCount - 1`），失败时随数据一起回滚
   */
  patchPagination?: Partial<UseDataRequestPagination>
  /**
   * 乐观更新后失效的缓存范围，默认 `'all'`
   *
   * 列表增删会改变数据的分页归属（第一页删除一行后，第二页的首行会被挤到第一页），
   * 只失效当前页会让其它页继续命中旧缓存，出现重复行，因此默认清空整个命名空间。
   */
  invalidate?: 'all' | 'current'
}

/**
 * 数据请求分页状态
 * 内部状态 ref，可手动写 .value.page = 2；与 paginationProps 共享同一份源数据
 */
export type UseDataRequestPagination = {
  /** 当前页码 */
  page: number
  /** 每页大小 */
  pageSize: number
  /** 总数据量 */
  itemCount: number
  /** 总页数，由 itemCount 和 pageSize 自动计算（读值即可，不要手动改） */
  pageCount: number
}

/**
 * 安全地按点路径从对象取值
 * 支持 'a.b.c' 或 'a[0].b' 两种写法；路径上任何环节为 undefined / null 时返回 fallback
 */
function pathGet(target: unknown, path: string | undefined, fallback?: any) {
  if (target == null || !path)
    return fallback
  const segments = path.split(/[.[\]]/).filter(Boolean)
  let current: any = target
  for (const seg of segments) {
    if (current == null || typeof current !== 'object')
      return fallback
    current = current[seg]
  }
  return current === undefined ? fallback : current
}

/**
 * 解析分页数据：从请求参数读取 page / pageSize，从响应数据（支持点路径）读取 count
 * 最后会把 `page` 夹回 `[1, pageCount]`，避免总数缩水（删除最后一条、筛选命中变少）后停在越界空页
 * @returns 是否发生了页码夹取
 */
function parsePagination<P extends DataObject, D extends DataObject>(
  params: P[] | undefined,
  data: D | undefined,
  fields: Required<DataRequestFields>,
  state: UseDataRequestPagination,
): boolean {
  const param = params?.[0]
  if (param) {
    const _page = Number(pathGet(param, fields.page))
    if (!Number.isNaN(_page))
      state.page = _page
    const _pageSize = Number(pathGet(param, fields.pageSize))
    if (!Number.isNaN(_pageSize))
      state.pageSize = _pageSize
  }
  if (data != null) {
    const _count = Number(pathGet(data, fields.count))
    if (!Number.isNaN(_count))
      state.itemCount = _count
  }
  state.pageCount = Math.max(0, Math.ceil(state.itemCount / state.pageSize))
  // 页码收敛：总数变小后把 page 夹回有效范围，调用方据此决定是否补拉正确页
  const maxPage = Math.max(1, state.pageCount)
  if (state.page > maxPage) {
    state.page = maxPage
    return true
  }
  if (state.page < 1) {
    state.page = 1
    return true
  }
  return false
}

/**
 * 用于处理数据请求的组合式 API
 * 封装 vue-hooks-plus useRequest，统一分页管理、点路径字段解析、事件钩子与分页状态
 *
 * 注意：内部基于 `useRequest`，会读取 Vue 的注入上下文，因此必须在组件 `setup`
 * 或 `app.runWithContext(fn)` 中调用；直接在 Pinia store 顶层或普通 ts 模块里调用会触发
 * `inject() can only be used inside setup()` 告警（`effectScope` 无法替代注入上下文）。
 * @template P 请求参数类型
 * @template D 响应数据类型
 * @template R 列表项类型
 * @param api 请求 API 函数，接收一个 P 类型参数对象，返回 Promise<D>
 * @param options 配置选项
 * @returns 数据请求操作对象
 * @example
 * ```ts
 * const { loading, list, pagination, runParams } = useDataRequest(api, {
 *   defaultParams: { type: 'user' },
 *   fields: { page: 'page', pageSize: 'size', list: 'data.items', count: 'data.total' },
 * })
 * runParams({ page: 2 })
 * ```
 */
export function useDataRequest<P extends DataObject = DataObject, D extends DataObject = DataObject, R extends DataObject = DataObject>(
  api: (...args: P[]) => Promise<D>,
  options?: UseDataRequestOptions<P, D>,
): UseDataRequestReturns<P, D, R> {
  const { defaultParams, manual, fields, requestOptions, requestPlugins, cache } = options ?? {}

  // 字段配置默认值；page / pageSize 用于 params，list / count 支持点路径
  const _fields: Required<DataRequestFields> = {
    page: 'page',
    pageSize: 'pageSize',
    list: 'list',
    count: 'count',
    ...fields,
  }

  // 分页内部状态（reactive 让手动赋值也能触发更新）
  const paginationState = reactive<UseDataRequestPagination>({
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    itemCount: 0,
    pageCount: 0,
  })

  const onPaginationChangeEvent = createEventHook<[UseDataRequestPagination]>()

  // manual 模式首次请求前还没有 params 对象，暂存 setParams 的增量，交由 getQuery 合并
  let pendingParams: Partial<P> | undefined

  const onBeforeEvent = createReplayableHook<[P[]]>()
  const onSuccessEvent = createEventHook<[D, P[]]>()
  const onErrorEvent = createEventHook<[Error, P[]]>()
  const onFinallyEvent = createEventHook<[P[], D | undefined, Error | undefined]>()

  // 当前数据是否来自缓存命中，供 UI 展示「已缓存」等状态
  const fromCache = ref(false)
  // 预取过程中不改变 fromCache，避免影响已展示数据的来源标记
  let warming = false
  // 乐观更新序号，用于避免过期请求失败后回滚掉更新的数据
  let optimisticSeq = 0
  // SWR 后台校验成功后把新数据写回请求状态的入口，需在 useRequest 初始化后才能赋值
  let applyRevalidate: ((next: D, source: P[]) => void) | undefined

  const requestCache = cache?.key
    ? createRequestCache<P, D>({
        ...cache,
        api,
        onCacheHit: (hit) => {
          // 预取只写缓存，不改变当前数据来源标记
          if (!warming)
            fromCache.value = hit
        },
        onRevalidate: (next, source) => {
          applyRevalidate?.(next, source)
        },
      })
    : undefined

  const { loading, data, error, params, run, runAsync, refresh, refreshAsync, cancel, mutate: rawMutate } = useRequest<D, P[]>(requestCache?.service ?? api, {
    // 内置分页字段作为兜底，用户显式传入的 defaultParams 优先，避免用户配置的 page / pageSize 被覆盖
    defaultParams: [
      {
        [_fields.page]: paginationState.page,
        [_fields.pageSize]: paginationState.pageSize,
        ...toValue(defaultParams) as P,
      },
    ],
    manual,
    ...requestOptions,
    // 事件钩子顺序：先触发封装层的 EventHook（允许列表组件在此清空/更新状态），再透传用户显式传入的 requestOptions 钩子
    onBefore: (p) => {
      // 请求即将发出，暂存参数已完成使命
      pendingParams = undefined
      onBeforeEvent.trigger(p)
      requestOptions?.onBefore?.(p)
    },
    onSuccess: (d, p) => {
      onSuccessEvent.trigger(d, p)
      const clamped = parsePagination(p, d, _fields, paginationState)
      onPaginationChangeEvent.trigger({ ...paginationState })
      requestOptions?.onSuccess?.(d, p)
      // 页码被夹回、且这一页本来就是空的（删掉最后一条 / 筛选后命中变少）时，补拉一次正确页，
      // 否则会停在越界的空页上；只有空页才补拉，避免覆盖乐观更新等非空结果。
      // 夹取后 page 一定落在有效范围内，补拉拿到的新响应不会再触发补拉，不会形成循环
      const rows = pathGet(d, _fields.list)
      if (clamped && Array.isArray(rows) && rows.length === 0 && Number(pathGet(p?.[0], _fields.page)) !== paginationState.page)
        void runParamsAsync({ [_fields.page]: paginationState.page } as Partial<P>).catch(() => {})
    },
    onError: (err, p) => {
      onErrorEvent.trigger(err, p)
      requestOptions?.onError?.(err, p)
    },
    onFinally: (p, d, err) => {
      onFinallyEvent.trigger(p, d, err)
      requestOptions?.onFinally?.(p, d, err)
    },
  }, requestPlugins)

  // 列表数据 computed：支持点路径，undefined 时返回空数组
  const list = computed<R[]>(() => pathGet(data.value, _fields.list, []) ?? [])

  applyRevalidate = (next, source) => {
    fromCache.value = false
    rawMutate(next)
    parsePagination(source, next, _fields, paginationState)
    onPaginationChangeEvent.trigger({ ...paginationState })
    onSuccessEvent.trigger(next, source)
    requestOptions?.onSuccess?.(next, source)
  }

  // 同一命名空间下的其它实例变更缓存后，同步数据或重新拉取当前页
  if (requestCache) {
    // 失效刷新合并到同一轮宏任务，避免一次 clear 让 N 个实例在同一 tick 内各发一次请求
    let refreshTimer: ReturnType<typeof setTimeout> | undefined
    const scheduleStaleRefresh = () => {
      if (refreshTimer !== undefined)
        return
      refreshTimer = setTimeout(() => {
        refreshTimer = undefined
        if (data.value === undefined || loading.value)
          return
        void refreshAsync().catch(() => {})
      }, 0)
    }

    const unsubscribe = requestCache.subscribe((event) => {
      if (event.source === requestCache.id)
        return
      if (event.type === 'write') {
        // 未加载过的实例（如手动模式尚未展开）不被动接收数据，保持首次请求语义
        if (data.value !== undefined && requestCache.entryKey(event.params) === requestCache.entryKey(getQuery()))
          applyRevalidate?.(event.data, [event.params])
        return
      }
      // 缓存被移除时，已加载过的实例重新拉取当前页；未加载过（如手动模式未展开）则保持不动
      if (data.value === undefined)
        return
      const affected = event.type === 'clear' || requestCache.entryKey(event.params) === requestCache.entryKey(getQuery())
      if (affected)
        scheduleStaleRefresh()
    })
    if (getCurrentScope()) {
      onScopeDispose(() => {
        if (refreshTimer !== undefined)
          clearTimeout(refreshTimer)
        unsubscribe()
      })
    }
  }

  /**
   * 分页状态 ref（向后兼容）
   * 指向同一份 reactive 状态，读取/写入都能触发响应式更新
   */
  const pagination = ref<UseDataRequestPagination>(paginationState)

  /**
   * 分页配置，可直接丢给 `<n-data-table :pagination>` 或 `<n-pagination v-bind>`
   * 只包含分页状态和基础配置（page / pageSize / itemCount / showSizePicker / pageSizes）
   * 注意：不暴露 pageCount，Naive UI NPagination 会基于 itemCount + pageSize 自动计算，两者共存会触发警告
   * 分页切换事件（onChange）在消费者组件里通过 @update:page / @update:page-size 自行绑定
   */
  const paginationProps = computed(() => ({
    page: paginationState.page,
    pageSize: paginationState.pageSize,
    itemCount: paginationState.itemCount,
    showSizePicker: true,
    pageSizes: [...DEFAULT_PAGE_SIZES],
  }))

  /**
   * 安全读取当前请求参数（params[0]）
   * 比 params.value?.[0] as P 更干净，不会因为 params 为 undefined 而报类型错误
   * manual 模式首次请求前 params 尚未播种，此时返回 defaultParams、内置分页参数与 setParams 暂存值组成的种子，保证增量合并语义一致
   * @returns 当前参数对象；尚未发起过请求时返回默认参数种子
   * @example
   * ```ts
   * const currentParams = getQuery()
   * ```
   */
  function getQuery(): P {
    return (params.value?.[0] ?? {
      [_fields.page]: paginationState.page,
      [_fields.pageSize]: paginationState.pageSize,
      ...toValue(defaultParams),
      ...pendingParams,
    }) as P
  }

  /**
   * 合并当前参数（**不发起请求**）
   * 已有 params 时原地合并，保证与 useRequest 内部参数引用保持一致
   * manual 模式首次请求前没有 params 对象，增量会暂存并在 getQuery / 后续 runParams 中合并生效
   * @param next 要合并的参数
   * @example
   * ```ts
   * setParams({ type: 'admin' })
   * // 之后需要手动 runParams() 或 run()
   * runParams({ page: 1 })
   * ```
   */
  function setParams(next: Partial<P>): void {
    if (params.value?.[0]) {
      Object.assign(params.value[0], next)
      return
    }
    pendingParams = { ...pendingParams, ...next }
  }

  /**
   * 基于当前参数 + 增量参数发起请求（不返回 Promise）
   * 内部与 runParamsAsync 共用同一段参数构造逻辑，需要等待结果时请改用 runParamsAsync
   * @param next 增量参数
   * @example
   * ```ts
   * runParams({ page: 2 })
   * ```
   */
  function runParams(next: Partial<P>): void {
    return run({ ...getQuery(), ...next } as P)
  }

  /**
   * 基于当前参数 + 增量参数发起请求（返回 Promise）
   * @param next 增量参数
   * @returns Promise<D>
   * @example
   * ```ts
   * const result = await runParamsAsync({ page: 2 })
   * ```
   */
  function runParamsAsync(next: Partial<P>): Promise<D> {
    return runAsync({ ...getQuery(), ...next } as P)
  }

  /**
   * 直接修改响应数据（**不发起请求**），并把结果同步写回请求缓存
   * 未开启缓存时行为与 useRequest 原生 mutate 一致
   *
   * 注意：仅同步当前参数对应的缓存；若修改影响其它分页的数据，请额外调用 `invalidateCache()`
   * @param next 新的响应数据，或基于旧数据生成新数据的更新函数
   * @example
   * ```ts
   * mutate(prev => ({ ...prev!, list: [] }))
   * ```
   */
  function mutate(next?: D | ((oldData?: D) => D | undefined)): void {
    rawMutate(next)
    if (requestCache && data.value !== undefined)
      requestCache.write(getQuery(), data.value as D)
  }

  /**
   * 乐观更新：先修改本地数据与缓存，再发起请求，失败时自动回滚
   *
   * 更新函数必须是不可变更新（返回新对象），内部按引用保存快照，避免深拷贝大列表。
   * 若 `next` 修改了参与缓存 key 的参数（分页、搜索、筛选等），乐观更新没有意义，会降级为普通请求。
   * 列表增删会改变分页归属，因此默认清空整个命名空间的缓存，可用 `invalidate: 'current'` 只失效当前页。
   * 需要乐观阶段就修正分页数字时，传 `patchPagination`（如 `{ itemCount: count - 1 }`），失败会一并回滚。
   * @param next 本次请求的增量参数
   * @param updater 乐观更新函数，接收当前数据并返回新数据
   * @param optimisticOptions 乐观更新配置
   * @returns 请求返回的响应数据
   * @example
   * ```ts
   * // 删除一行：先本地移除，失败自动回滚
   * await runOptimistic(
   *   { page: pagination.value.page },
   *   current => ({ ...current!, list: current!.list.filter(row => row.id !== id) }),
   * )
   * ```
   */
  async function runOptimistic(
    next: Partial<P>,
    updater: (current: D | undefined) => D,
    optimisticOptions?: RunOptimisticOptions,
  ): Promise<D> {
    const rollback = optimisticOptions?.rollback ?? true
    const current = getQuery()
    const target = { ...current, ...next } as P

    if (requestCache && requestCache.entryKey(target) !== requestCache.entryKey(current)) {
      console.warn('[useDataRequest] runOptimistic 修改了参与缓存 key 的参数，已降级为普通请求')
      return runParamsAsync(next)
    }

    const seq = ++optimisticSeq
    const snapshot = data.value
    const paginationSnapshot = { ...paginationState }
    const invalidate = optimisticOptions?.invalidate ?? 'all'
    mutate(updater(data.value))
    if (optimisticOptions?.patchPagination) {
      Object.assign(paginationState, optimisticOptions.patchPagination)
      onPaginationChangeEvent.trigger({ ...paginationState })
    }
    // 乐观数据需要真实请求校验，先失效缓存，避免新鲜缓存直接命中把乐观值当成结果；
    // 列表增删会改变分页归属，默认清空整个命名空间，否则其它页会继续返回旧数据
    if (requestCache) {
      if (invalidate === 'all')
        requestCache.removeAll()
      else
        requestCache.remove(target)
    }

    try {
      return await runParamsAsync(next)
    }
    catch (error) {
      if (rollback && seq === optimisticSeq) {
        rawMutate(snapshot)
        if (optimisticOptions?.patchPagination) {
          Object.assign(paginationState, paginationSnapshot)
          onPaginationChangeEvent.trigger({ ...paginationState })
        }
        if (requestCache) {
          if (snapshot === undefined)
            requestCache.remove(target)
          else
            requestCache.write(target, snapshot)
        }
      }
      throw error
    }
  }

  /**
   * 预热缓存：静默请求并写入缓存，**不改变当前数据、loading 与参数**
   *
   * 适用于手动模式（如 PresetSelect 默认 `manual: true`）在挂载或悬停时提前取数，
   * 用户首次展开时可直接命中缓存。
   * @param next 可选，按增量参数预热；不传则预热当前参数
   * @example
   * ```ts
   * // 组件挂载后预取首屏下拉数据
   * onMounted(() => warmCache({ page: 1, search: null }))
   * ```
   */
  async function warmCache(next?: Partial<P>): Promise<void> {
    if (!requestCache)
      return
    const target = { ...getQuery(), ...next } as P
    warming = true
    try {
      await requestCache.service(target)
    }
    catch (error) {
      console.warn('[useDataRequest] 缓存预热失败', error)
    }
    finally {
      warming = false
    }
  }

  /**
   * 使请求缓存失效
   * @param next 可选，按增量参数定位单条缓存；不传则清空当前命名空间下的全部缓存
   * @example
   * ```ts
   * invalidateCache()
   * invalidateCache({ page: 1 })
   * ```
   */
  function invalidateCache(next?: Partial<P>): void {
    if (!requestCache)
      return
    if (next)
      requestCache.remove({ ...getQuery(), ...next } as P)
    else
      requestCache.removeAll()
  }

  return {
    loading,
    data,
    error,
    params,
    list,
    pagination,
    paginationProps,
    run,
    runAsync,
    refresh,
    refreshAsync,
    cancel,
    mutate,
    fromCache,
    runOptimistic,
    invalidateCache,
    clearRequestCache,
    warmCache,
    getQuery,
    setParams,
    runParams,
    runParamsAsync,
    onBefore: onBeforeEvent.on,
    onSuccess: onSuccessEvent.on,
    onError: onErrorEvent.on,
    onFinally: onFinallyEvent.on,
    onPaginationChange: onPaginationChangeEvent.on,
  }
}

/**
 * useDataRequest 返回类型
 * @template P 请求参数类型
 * @template D 响应数据类型
 * @template R 列表项类型
 */
export type UseDataRequestReturns<P extends DataObject = DataObject, D extends DataObject = DataObject, R extends DataObject = DataObject> = useRequestResult<D, P[], false, false> & {
  list: ComputedRef<R[]>
  pagination: Ref<UseDataRequestPagination>
  paginationProps: ComputedRef<{
    page: number
    pageSize: number
    itemCount: number
    showSizePicker: boolean
    pageSizes: number[]
  }>
  getQuery: () => P
  setParams: (next: Partial<P>) => void
  runParams: (next: Partial<P>) => void
  runParamsAsync: (next: Partial<P>) => Promise<D>
  /** 当前数据是否命中缓存 */
  fromCache: Ref<boolean>
  /** 乐观更新：先改本地数据与缓存，再发起请求，失败自动回滚 */
  runOptimistic: (next: Partial<P>, updater: (current: D | undefined) => D, options?: RunOptimisticOptions) => Promise<D>
  /** 使请求缓存失效，不传参数时清空当前命名空间 */
  invalidateCache: (next?: Partial<P>) => void
  /** 清空全部请求缓存（内存与持久化存储） */
  clearRequestCache: () => void
  /** 预热缓存：静默请求并写入缓存，不改变当前数据、loading 与参数 */
  warmCache: (next?: Partial<P>) => Promise<void>
  onBefore: EventHookOn<[P[]]>
  onSuccess: EventHookOn<[D, P[]]>
  onError: EventHookOn<[Error, P[]]>
  onFinally: EventHookOn<[P[], D | undefined, Error | undefined]>
  onPaginationChange: EventHookOn<[UseDataRequestPagination]>
}
