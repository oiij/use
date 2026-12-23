import { toRaw } from 'vue'

/**
 * 请求缓存内核
 * 为 useDataRequest 提供按参数分桶的缓存读写、TTL、LRU、并发去重与失效能力
 * 组件侧不直接使用本文件，统一通过 useDataRequest 的 cache 选项开启
 */

/** 缓存参数对象类型 */
type CacheParams = Record<string, any>

/** 持久化数据的版本号，结构变更时递增 */
const CACHE_VERSION = 2

/** 持久化存储的键前缀 */
const STORAGE_PREFIX = 'oiij:request-cache:'

/** 默认条目存活时间：5 分钟 */
const DEFAULT_CACHE_TIME = 5 * 60 * 1000

/** 默认新鲜期：60 秒 */
const DEFAULT_STALE_TIME = 60 * 1000

/** 默认单个命名空间的缓存条目上限 */
const DEFAULT_MAX = 50

/** 单条缓存允许持久化的最大体积（约 512KB） */
const MAX_PERSIST_SIZE = 512 * 1024

/** 持久化写入的合并窗口（毫秒） */
const PERSIST_DEBOUNCE = 200

/**
 * 按命名空间分桶的内存缓存，跨组件卸载保留
 * 分桶后淘汰只需处理当前命名空间，写入成本与其它命名空间无关
 */
const memoryStores = new Map<string, Map<string, RequestCacheEntry<any, any>>>()

/** 缓存实例自增标识 */
let cacheInstanceSeed = 0

/** 按命名空间维护的缓存变更监听表，用于跨实例同步 */
const namespaceListeners = new Map<string, Set<(event: RequestCacheEvent<any, any>) => void>>()

/**
 * 进行中的请求表（模块级，key 已包含命名空间）
 * 同一命名空间下的多个实例共享同一个 Promise，避免重复请求
 */
const inflightRequests = new Map<string, Promise<unknown>>()

/** 待刷盘的实例集合，页面隐藏时统一写出 */
const persistFlushers = new Set<() => void>()

/** 持久化状态的重置函数，clearRequestCache 时连同自定义适配器一起清空 */
const persistResetters = new Set<() => void>()

/** 是否已绑定页面级刷盘事件 */
let pageHideBound = false

/** clearRequestCache 广播时使用的来源标识，与实例 id 不冲突 */
const CLEAR_SOURCE = -1

/**
 * 自定义缓存存储适配器
 * 传入该适配器时 cacheTime 与内置清理逻辑仍然生效，适配器只负责字符串读写
 */
export type RequestCacheAdapter = {
  /** 读取字符串内容 */
  get: (key: string) => string | null
  /** 写入字符串内容 */
  set: (key: string, value: string) => void
  /** 移除指定键 */
  remove: (key: string) => void
}

/**
 * 缓存存储位置
 * - `'memory'`：内存（默认），刷新页面失效
 * - `'session'`：sessionStorage，关闭标签页失效
 * - `'local'`：localStorage，长期保留
 * - 自定义适配器：自行实现读写
 */
export type RequestCacheStorage = 'memory' | 'session' | 'local' | RequestCacheAdapter

/**
 * 请求缓存配置
 * @template P 请求参数类型
 */
export type DataRequestCacheOptions<P extends CacheParams = CacheParams> = {
  /** 缓存命名空间，必填；相同 key 的组件共享缓存，建议带上用户 / 租户维度 */
  key: string
  /** 条目存活时间（毫秒），默认 5 分钟；传 -1 表示永不过期 */
  cacheTime?: number
  /** 新鲜期（毫秒），期内命中缓存不再发起请求，默认 60000；传 -1 表示永远新鲜 */
  staleTime?: number
  /** 缓存过期策略，默认 `'swr'`（先返回旧数据再后台校验）；`'network-first'` 则等待请求返回 */
  mode?: 'swr' | 'network-first'
  /** 存储位置，默认 `'memory'` */
  storage?: RequestCacheStorage
  /** 单个命名空间最多缓存的参数组合数，默认 50 */
  max?: number
  /** 不参与缓存 key 计算的参数名，如时间戳、nonce 等易变参数 */
  exclude?: (keyof P & string)[]
  /** 自定义缓存 key 生成函数，默认对参数做稳定序列化后哈希 */
  hash?: (params: P) => string
}

/**
 * 缓存条目
 * @template P 请求参数类型
 * @template D 响应数据类型
 */
export type RequestCacheEntry<P extends CacheParams = CacheParams, D = unknown> = {
  /** 缓存的响应数据 */
  data: D
  /** 产生该数据的请求参数 */
  params: P
  /** 写入时间戳（毫秒） */
  time: number
  /**
   * 最近一次读取时间戳（毫秒），用于持久化淘汰时按 LRU 排序
   * 仅持久化模式维护，内存模式依靠 Map 的插入顺序
   */
  access?: number
}

/**
 * 缓存变更事件
 * 用于通知同一命名空间下的其它请求实例同步或重新拉取数据
 * @template P 请求参数类型
 * @template D 响应数据类型
 */
export type RequestCacheEvent<P extends CacheParams = CacheParams, D = unknown>
  = | { type: 'write', source: number, params: P, data: D }
    | { type: 'remove', source: number, params: P }
    | { type: 'clear', source: number }

/**
 * 请求缓存实例
 * @template P 请求参数类型
 * @template D 响应数据类型
 */
export type RequestCache<P extends CacheParams = CacheParams, D = unknown> = {
  /** 实例标识，用于在事件中区分来源，避免实例处理自己的变更 */
  id: number
  /** 带缓存的请求函数，可直接交给 useRequest */
  service: (...args: P[]) => Promise<D>
  /** 根据请求参数计算缓存键 */
  entryKey: (params: P) => string
  /** 写入缓存条目；数据会先转为原始对象再存储 */
  write: (params: P, data: D) => void
  /** 移除指定参数的缓存 */
  remove: (params: P) => void
  /** 移除当前命名空间下的全部缓存 */
  removeAll: () => void
  /** 立即写出待持久化的数据（页面隐藏、测试断言等场景） */
  flush: () => void
  /** 订阅缓存变更，返回取消订阅函数 */
  subscribe: (listener: (event: RequestCacheEvent<P, D>) => void) => () => void
}

/**
 * 创建请求缓存的运行时配置
 * 在公开配置基础上补充请求函数与内部回调
 * @template P 请求参数类型
 * @template D 响应数据类型
 */
export type RequestCacheFactoryOptions<P extends CacheParams = CacheParams, D = unknown> = DataRequestCacheOptions<P> & {
  /** 实际发起请求的函数 */
  api: (...args: P[]) => Promise<D>
  /** 命中缓存回调，用于同步「当前数据来自缓存」状态 */
  onCacheHit?: (hit: boolean) => void
  /** SWR 后台校验拿到新数据后的回调 */
  onRevalidate?: (data: D, params: P[]) => void
}

/**
 * 创建请求缓存实例
 *
 * 缓存键由命名空间与请求参数共同决定，因此分页、搜索、筛选天然分桶；
 * 新鲜期内直接复用缓存，超过新鲜期但未过期时按 `mode` 决定是否先返回旧数据。
 * @template P 请求参数类型
 * @template D 响应数据类型
 * @param options 缓存配置与请求函数
 * @returns 带缓存的请求函数与缓存操作方法
 * @example
 * ```ts
 * const cache = createRequestCache({
 *   key: 'user-list',
 *   api: fetchUsers,
 *   staleTime: 30_000,
 *   storage: 'session',
 * })
 *
 * const data = await cache.service({ page: 1, pageSize: 10 })
 * ```
 *
 * **Returns** 带缓存的请求函数与缓存操作方法
 */
export function createRequestCache<P extends CacheParams, D>(options: RequestCacheFactoryOptions<P, D>): RequestCache<P, D> {
  const {
    key: namespace,
    cacheTime = DEFAULT_CACHE_TIME,
    staleTime = DEFAULT_STALE_TIME,
    mode = 'swr',
    storage = 'memory',
    max = DEFAULT_MAX,
    exclude,
    hash,
    api,
    onCacheHit,
    onRevalidate,
  } = options

  const adapter = resolveStorage(storage)
  const storageKey = `${STORAGE_PREFIX}${namespace}`
  const id = cacheInstanceSeed++
  let persisted: Record<string, RequestCacheEntry<P, D>> | undefined
  let persistTimer: ReturnType<typeof setTimeout> | undefined

  if (adapter) {
    // 自定义适配器不在 window.localStorage / sessionStorage 的清理范围内，登记重置函数保证被一起清空
    persistResetters.add(() => {
      persisted = undefined
      if (persistTimer !== undefined) {
        clearTimeout(persistTimer)
        persistTimer = undefined
      }
      try {
        adapter.remove(storageKey)
      }
      catch {
        // 存储不可用时忽略
      }
    })
  }

  function emit(event: RequestCacheEvent<P, D>) {
    for (const listener of [...namespaceListeners.get(namespace) ?? []])
      listener(event)
  }

  function isExpired(entry: RequestCacheEntry<P, D>): boolean {
    return cacheTime !== -1 && Date.now() - entry.time > cacheTime
  }

  function isFresh(entry: RequestCacheEntry<P, D>): boolean {
    return staleTime === -1 || Date.now() - entry.time <= staleTime
  }

  function loadPersisted(): Record<string, RequestCacheEntry<P, D>> {
    if (persisted)
      return persisted
    persisted = {}
    if (!adapter)
      return persisted
    try {
      const raw = adapter.get(storageKey)
      if (raw) {
        const parsed = JSON.parse(raw) as { v?: number, entries?: Record<string, RequestCacheEntry<P, D>> }
        if (parsed?.v === CACHE_VERSION && parsed.entries)
          persisted = parsed.entries
      }
    }
    catch {
      persisted = {}
    }
    return persisted
  }

  /** 按最近访问时间淘汰，读过的热点分页不会因为写入早而先被清掉 */
  function prunePersisted() {
    if (!persisted)
      return
    const alive = Object.entries(persisted).filter(([, entry]) => !isExpired(entry))
    const kept = alive.length > max
      ? alive
          .sort((a, b) => (a[1].access ?? a[1].time) - (b[1].access ?? b[1].time))
          .slice(alive.length - max)
      : alive
    persisted = Object.fromEntries(kept)
  }

  function savePersisted() {
    if (!adapter || !persisted)
      return
    prunePersisted()
    try {
      adapter.set(storageKey, JSON.stringify({ v: CACHE_VERSION, entries: persisted }))
    }
    catch {
      console.warn(`[useDataRequest] 请求缓存写入失败，可能是存储配额不足：${namespace}`)
    }
  }

  /** 合并窗口内的多次变更，避免每次写入都序列化整个命名空间 */
  function schedulePersist() {
    if (!adapter)
      return
    persistFlushers.add(flush)
    bindPageHideFlush()
    if (persistTimer !== undefined)
      return
    persistTimer = setTimeout(() => {
      persistTimer = undefined
      savePersisted()
    }, PERSIST_DEBOUNCE)
  }

  function flush() {
    if (persistTimer !== undefined) {
      clearTimeout(persistTimer)
      persistTimer = undefined
    }
    savePersisted()
  }

  function getMemoryStore(): Map<string, RequestCacheEntry<any, any>> {
    let store = memoryStores.get(namespace)
    if (!store) {
      store = new Map()
      memoryStores.set(namespace, store)
    }
    return store
  }

  /** 只淘汰当前命名空间的条目，Map 插入序即 LRU 序 */
  function trimMemory(store: Map<string, RequestCacheEntry<any, any>>) {
    if (store.size <= max)
      return
    let overflow = store.size - max
    for (const key of store.keys()) {
      if (overflow-- <= 0)
        break
      store.delete(key)
    }
  }

  function readEntry(key: string): RequestCacheEntry<P, D> | undefined {
    if (adapter) {
      const entries = loadPersisted()
      const entry = entries[key]
      if (!entry)
        return undefined
      if (isExpired(entry)) {
        // 读路径只标记脏，交给合并窗口统一落盘
        delete entries[key]
        schedulePersist()
        return undefined
      }
      entry.access = Date.now()
      schedulePersist()
      return entry
    }
    const store = getMemoryStore()
    const entry = store.get(key) as RequestCacheEntry<P, D> | undefined
    if (!entry)
      return undefined
    if (isExpired(entry)) {
      store.delete(key)
      return undefined
    }
    // LRU：命中的条目移动到末尾，淘汰时优先清理最久未使用
    store.delete(key)
    store.set(key, entry)
    return entry
  }

  function writeEntry(key: string, entry: RequestCacheEntry<P, D>) {
    if (adapter) {
      const entries = loadPersisted()
      // 先量体积再写入，避免超限条目被后续任意一次落盘带出去
      if (exceedsPersistSize(JSON.stringify(entry))) {
        console.warn(`[useDataRequest] 单条缓存体积超过上限，已跳过持久化：${key}`)
        delete entries[key]
        return
      }
      entries[key] = entry
      schedulePersist()
      return
    }
    const store = getMemoryStore()
    store.set(key, entry)
    trimMemory(store)
  }

  function removeEntry(key: string) {
    if (adapter) {
      const entries = loadPersisted()
      if (!(key in entries))
        return
      delete entries[key]
      schedulePersist()
      return
    }
    getMemoryStore().delete(key)
  }

  function entryKey(params: P): string {
    let target: CacheParams = params ?? {}
    if (exclude?.length) {
      target = { ...target }
      for (const name of exclude)
        delete target[name]
    }
    const suffix = hash ? hash(target as P) : createHash(stableStringify(target))
    return `${namespace}:${suffix}`
  }

  function write(params: P, data: D) {
    const now = Date.now()
    const entry: RequestCacheEntry<P, D> = {
      data: toRaw(data),
      params: toRaw({ ...(params ?? {}) }) as P,
      time: now,
      access: now,
    }
    writeEntry(entryKey(params), entry)
    emit({ type: 'write', source: id, params: entry.params, data: entry.data })
  }

  function fetchData(params: P, key: string, args: P[]): Promise<D> {
    const running = inflightRequests.get(key) as Promise<D> | undefined
    if (running)
      return running
    const promise = api(...args)
      .then((data) => {
        write(params, data)
        return data
      })
      .finally(() => {
        inflightRequests.delete(key)
      })
    inflightRequests.set(key, promise)
    return promise
  }

  function service(...args: P[]): Promise<D> {
    const params = (args[0] ?? {}) as P
    const key = entryKey(params)
    const entry = readEntry(key)
    if (entry && isFresh(entry)) {
      onCacheHit?.(true)
      return Promise.resolve(entry.data)
    }
    if (entry && mode === 'swr') {
      onCacheHit?.(true)
      // 后台校验失败不影响已返回的旧数据
      void fetchData(params, key, args)
        .then(data => onRevalidate?.(data, args))
        .catch(() => {})
      return Promise.resolve(entry.data)
    }
    onCacheHit?.(false)
    return fetchData(params, key, args)
  }

  function remove(params: P) {
    removeEntry(entryKey(params))
    emit({ type: 'remove', source: id, params })
  }

  function removeAll() {
    if (adapter) {
      persisted = {}
      try {
        adapter.remove(storageKey)
      }
      catch {
        // 存储不可用时忽略，下次读取会重新初始化
      }
    }
    else {
      memoryStores.delete(namespace)
    }
    emit({ type: 'clear', source: id })
  }

  function subscribe(listener: (event: RequestCacheEvent<P, D>) => void): () => void {
    const listeners = namespaceListeners.get(namespace) ?? new Set()
    listeners.add(listener)
    namespaceListeners.set(namespace, listeners)
    return () => {
      listeners.delete(listener)
      if (!listeners.size)
        namespaceListeners.delete(namespace)
    }
  }

  return {
    id,
    service,
    entryKey,
    write,
    remove,
    removeAll,
    flush,
    subscribe,
  }
}

/**
 * 清空全部请求缓存（内存与持久化存储）
 * 适用于登录、登出等需要整体丢弃缓存的场景；会向所有命名空间的订阅者广播失效事件
 * @example
 * ```ts
 * clearRequestCache()
 * ```
 *
 * **Returns** 无
 */
export function clearRequestCache(): void {
  inflightRequests.clear()
  memoryStores.clear()
  for (const reset of [...persistResetters])
    reset()
  for (const listeners of [...namespaceListeners.values()]) {
    for (const listener of [...listeners])
      listener({ type: 'clear', source: CLEAR_SOURCE })
  }
  if (typeof window === 'undefined')
    return
  try {
    for (const storage of [window.localStorage, window.sessionStorage]) {
      const keys: string[] = []
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i)
        if (key?.startsWith(STORAGE_PREFIX))
          keys.push(key)
      }
      for (const key of keys)
        storage.removeItem(key)
    }
  }
  catch {
    // 存储不可访问时忽略
  }
}

/** 绑定一次页面隐藏刷盘，避免合并窗口内的数据丢失 */
function bindPageHideFlush() {
  if (pageHideBound || typeof window === 'undefined')
    return
  pageHideBound = true
  const flushAll = () => {
    for (const flush of [...persistFlushers])
      flush()
  }
  window.addEventListener('beforeunload', flushAll)
  window.addEventListener('pagehide', flushAll)
}

/**
 * 判断序列化后的条目是否超过持久化上限
 * 先用长度上界快速判断，只有落在区间内才真正编码统计字节数
 */
function exceedsPersistSize(serialized: string): boolean {
  if (serialized.length > MAX_PERSIST_SIZE)
    return true
  // UTF-8 每个 UTF-16 码元最多 3 字节，乘以 3 仍不超限即可提前返回
  if (serialized.length * 3 <= MAX_PERSIST_SIZE)
    return false
  if (typeof TextEncoder === 'undefined')
    return serialized.length * 2 > MAX_PERSIST_SIZE
  return new TextEncoder().encode(serialized).length > MAX_PERSIST_SIZE
}

function resolveStorage(storage: RequestCacheStorage): RequestCacheAdapter | undefined {
  if (typeof storage === 'object')
    return storage
  if (storage === 'memory' || typeof window === 'undefined')
    return undefined
  try {
    const target = storage === 'session' ? window.sessionStorage : window.localStorage
    return {
      get: key => target.getItem(key),
      set: (key, value) => target.setItem(key, value),
      remove: key => target.removeItem(key),
    }
  }
  catch {
    return undefined
  }
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object')
    return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value))
    return `[${value.map(item => stableStringify(item)).join(',')}]`
  const entries = Object.keys(value as CacheParams)
    .sort()
    .filter(key => (value as CacheParams)[key] !== undefined)
    .map(key => `${JSON.stringify(key)}:${stableStringify((value as CacheParams)[key])}`)
  return `{${entries.join(',')}}`
}

function createHash(input: string): string {
  let hash = 0x811C9DC5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(36)
}
