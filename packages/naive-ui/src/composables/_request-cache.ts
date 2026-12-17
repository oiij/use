import { toRaw } from 'vue'

/**
 * 请求缓存内核
 * 为 useDataRequest 提供按参数分桶的缓存读写、TTL、LRU、并发去重与失效能力
 * 组件侧不直接使用本文件，统一通过 useDataRequest 的 cache 选项开启
 */

/** 缓存参数对象类型 */
type CacheParams = Record<string, any>

/** 持久化数据的版本号，结构变更时递增 */
const CACHE_VERSION = 1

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

/** 模块级内存缓存，跨组件卸载保留，key 已包含命名空间 */
const memoryStore = new Map<string, RequestCacheEntry<any, any>>()

/** 缓存实例自增标识 */
let cacheInstanceSeed = 0

/** 按命名空间维护的缓存变更监听表，用于跨实例同步 */
const namespaceListeners = new Map<string, Set<(event: RequestCacheEvent<any, any>) => void>>()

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
  const prefix = `${namespace}:`
  const pending = new Map<string, Promise<D>>()
  const id = cacheInstanceSeed++
  let persisted: Record<string, RequestCacheEntry<P, D>> | undefined

  function emit(event: RequestCacheEvent<P, D>) {
    for (const listener of namespaceListeners.get(namespace) ?? [])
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

  function prunePersisted() {
    if (!persisted)
      return
    const alive = Object.entries(persisted).filter(([, entry]) => !isExpired(entry))
    const kept = alive.length > max ? alive.slice(alive.length - max) : alive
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

  function trimMemory() {
    const keys = [...memoryStore.keys()].filter(key => key.startsWith(prefix))
    if (keys.length <= max)
      return
    for (const key of keys.slice(0, keys.length - max))
      memoryStore.delete(key)
  }

  function readEntry(key: string): RequestCacheEntry<P, D> | undefined {
    if (adapter) {
      const entries = loadPersisted()
      const entry = entries[key]
      if (!entry)
        return undefined
      if (isExpired(entry)) {
        delete entries[key]
        savePersisted()
        return undefined
      }
      return entry
    }
    const entry = memoryStore.get(key) as RequestCacheEntry<P, D> | undefined
    if (!entry)
      return undefined
    if (isExpired(entry)) {
      memoryStore.delete(key)
      return undefined
    }
    // LRU：命中的条目移动到末尾，淘汰时优先清理最久未使用
    memoryStore.delete(key)
    memoryStore.set(key, entry)
    return entry
  }

  function writeEntry(key: string, entry: RequestCacheEntry<P, D>) {
    if (adapter) {
      loadPersisted()[key] = entry
      const size = JSON.stringify(entry).length
      if (size > MAX_PERSIST_SIZE) {
        console.warn(`[useDataRequest] 单条缓存体积超过上限，已跳过持久化：${key}`)
        return
      }
      savePersisted()
      return
    }
    memoryStore.set(key, entry)
    trimMemory()
  }

  function removeEntry(key: string) {
    if (adapter) {
      const entries = loadPersisted()
      if (!(key in entries))
        return
      delete entries[key]
      savePersisted()
      return
    }
    memoryStore.delete(key)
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
    const entry: RequestCacheEntry<P, D> = {
      data: toRaw(data),
      params: toRaw({ ...(params ?? {}) }) as P,
      time: Date.now(),
    }
    writeEntry(entryKey(params), entry)
    emit({ type: 'write', source: id, params: entry.params, data: entry.data })
  }

  function fetchData(params: P, key: string, args: P[]): Promise<D> {
    const running = pending.get(key)
    if (running)
      return running
    const promise = api(...args)
      .then((data) => {
        write(params, data)
        return data
      })
      .finally(() => {
        pending.delete(key)
      })
    pending.set(key, promise)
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
      for (const key of [...memoryStore.keys()]) {
        if (key.startsWith(prefix))
          memoryStore.delete(key)
      }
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
    subscribe,
  }
}

/**
 * 清空全部请求缓存（内存与持久化存储）
 * 适用于登录、登出等需要整体丢弃缓存的场景
 * @example
 * ```ts
 * clearRequestCache()
 * ```
 *
 * **Returns** 无
 */
export function clearRequestCache(): void {
  memoryStore.clear()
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
