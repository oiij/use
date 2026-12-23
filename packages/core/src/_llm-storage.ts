import type { Ref } from 'vue'
import { tryOnScopeDispose, useEventListener, useTimeoutFn } from '@vueuse/core'
import { ref } from 'vue'

/**
 * 会话持久化实现说明（为何不直接用 `useStorage` / `useStorageAsync`）
 *
 * 1. **写入合并**：会话内容随流式输出持续变化，直接 `useStorage` 会在每个 token 触发一次序列化 + 写入。
 *    这里用防抖（`delay`，默认 300ms）+ `maxWait`（默认 1000ms）上限：高频改动被合并，长回复期间也能定期落盘。
 * 2. **离页兜底**：仅防抖会在页面隐藏/关闭时丢最后一次写入，因此额外监听 `visibilitychange` / `pagehide` 与作用域销毁，强制 `flush()`。
 * 3. **恢复期保护**：异步 `getItem` 未完成前，`ready` 为 false，期间的改动只置脏标记、不写入，避免把空状态覆盖到已有数据上。
 * 4. **异步介质容错**：`setItem` 返回的 Promise 拒绝被吞掉（存储额度等异常不应中断会话），`useStorage` 没有这层开关。
 *
 * 若将来只需「单个 ref 与 localStorage 双向同步、无需节流与离页兜底」，直接用 `useStorage` 即可，无需本文件。
 */

/**
 * 持久化适配器
 * 描述自定义存储介质需要实现的最小接口，读取与写入都允许返回 Promise
 * @example
 * const adapter: StorageAdapter = {
 *   getItem: key => localStorage.getItem(key),
 *   setItem: (key, value) => localStorage.setItem(key, value),
 * }
 */
export type StorageAdapter = {
  /** 读取存储内容，无默认值（必填） */
  getItem: (key: string) => string | null | Promise<string | null>
  /** 写入存储内容，无默认值（必填） */
  setItem: (key: string, value: string) => void | Promise<void>
  /** 移除存储内容，默认为 undefined */
  removeItem?: (key: string) => void | Promise<void>
}

/**
 * 存储来源
 * - `'localStorage'` / `'sessionStorage'`：使用浏览器存储
 * - `StorageAdapter`：自定义存储介质
 * - `false`：关闭持久化
 */
export type StorageSource = 'localStorage' | 'sessionStorage' | StorageAdapter | false

/**
 * 判断目标是否为 Promise 或 thenable
 * @param value 待判断的值
 * @returns 是否为 Promise 形态
 * @example
 * isPromise(Promise.resolve()) // true
 * isPromise('text') // false
 */
export function isPromise<T>(value: unknown): value is Promise<T> {
  return !!value && typeof (value as Promise<T>).then === 'function'
}

/**
 * 把存储来源解析为可用的适配器
 * 服务端渲染或浏览器拒绝访问存储时返回 null
 * @param storage 存储来源
 * @returns 存储适配器或 null
 * @example
 * const storage = resolveStorage('localStorage')
 */
export function resolveStorage(storage: StorageSource | undefined): StorageAdapter | null {
  if (storage === false) {
    return null
  }
  if (storage && typeof storage === 'object') {
    return storage
  }
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return storage === 'sessionStorage' ? window.sessionStorage : window.localStorage
  }
  catch {
    return null
  }
}

/**
 * 持久化控制器
 */
export type Persistence = {
  /** 是否已完成恢复，异步适配器下为 false，用于阻止恢复前的写入 */
  ready: Ref<boolean>
  /** 标记恢复完成，若期间已产生改动会立即补一次写入 */
  markReady: () => void
  /** 标记状态已变化，按防抖与最大等待安排写入 */
  schedule: () => void
  /** 立即写入待写入内容并清除定时器 */
  flush: () => void
}

/**
 * 持久化配置
 */
export type PersistenceOptions = {
  /** 存储适配器，null 表示关闭持久化 */
  storage: StorageAdapter | null
  /** 存储键名 */
  storageKey: string
  /** 序列化当前状态，返回 null 表示跳过本次写入 */
  serialize: () => string | null
  /** 防抖间隔（毫秒），默认 300 */
  delay?: number
  /** 连续改动时的最大等待时间（毫秒），默认 1000，保证流式输出期间也能定期落盘 */
  maxWait?: number
}

/**
 * 创建防抖持久化控制器
 * 只在状态显式变化时写入，避免深度监听整棵响应式数据；
 * 页面隐藏、卸载与作用域销毁时会强制落盘，降低关闭页面丢失流式内容的概率
 * @param options 持久化配置
 * @returns 持久化控制器
 * @example
 * const persistence = createPersistence({
 *   storage: resolveStorage('localStorage'),
 *   storageKey: '__USE_LLM__',
 *   serialize: () => JSON.stringify({ messages: messages.value }),
 * })
 *
 * persistence.schedule()
 * persistence.markReady()
 */
export function createPersistence(options: PersistenceOptions): Persistence {
  const { storage, storageKey, serialize, delay = 300, maxWait = 1_000 } = options
  const ready = ref(false)

  let firstScheduledAt = 0
  let dirty = false

  // 等待时长随「首次 schedule 时间 + maxWait」变化，用 ref 承载
  const wait = ref(delay)

  function write() {
    firstScheduledAt = 0
    if (!storage || !ready.value || !dirty) {
      return
    }
    dirty = false
    let value: string | null
    try {
      value = serialize()
    }
    catch {
      return
    }
    if (value == null) {
      return
    }
    try {
      const result = storage.setItem(storageKey, value)
      if (isPromise(result)) {
        result.catch(() => {})
      }
    }
    catch {}
  }

  const { start: startTimer, stop: stopTimer } = useTimeoutFn(write, wait, { immediate: false })

  function schedule() {
    if (!storage) {
      return
    }
    dirty = true
    if (!ready.value) {
      return
    }
    const now = Date.now()
    if (!firstScheduledAt) {
      firstScheduledAt = now
    }
    stopTimer()
    wait.value = Math.max(0, Math.min(delay, firstScheduledAt + maxWait - now))
    startTimer()
  }

  function flush() {
    stopTimer()
    if (!dirty) {
      return
    }
    write()
  }

  function markReady() {
    ready.value = true
    if (dirty) {
      schedule()
    }
  }

  useEventListener(typeof document === 'undefined' ? undefined : document, 'visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flush()
    }
  })
  useEventListener(typeof window === 'undefined' ? undefined : window, 'pagehide', () => {
    flush()
  })
  tryOnScopeDispose(() => {
    flush()
  })

  return { ready, markReady, schedule, flush }
}
