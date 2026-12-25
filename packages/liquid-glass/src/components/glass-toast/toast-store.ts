import type { GlassToastData, GlassToastFn, GlassToastItem } from './types'
import { reactive } from 'vue'

/** 默认多久自动关（ms）。 */
const DEFAULT_DURATION = 5_000
/** 默认同时最多摆几条，多出来的从最旧的开始请走。 */
const DEFAULT_MAX = 3
/** 离场兜底：没人接手（组件没挂）时，标了 `leaving` 的也会自己消失，不留在队列里。 */
const LEAVE_FALLBACK = 600

/** `createToaster()` 的选项。 */
export type GlassToasterOptions = {
  /** 默认自动关闭的毫秒数，默认 5000；`0` 表示不自动关。 */
  duration?: number
  /** 同时最多显示几条，默认 3。 */
  max?: number
}

/**
 * 一个队列：`GlassToaster` 拿它渲染，`toast()` 往它里推。
 */
export type GlassToasterStore = {
  /** 正在显示的提示，新的在前（`[0]` 是最新的一条）。 */
  items: GlassToastItem[]
  /** 推一条进去，返回它的 id。 */
  push: (data: Omit<GlassToastData, 'id'> & { id?: string }) => string
  /** 就地改一条的内容或类型（加载中 → 结果就靠它）。 */
  update: (id: string, patch: Partial<Omit<GlassToastData, 'id'>>) => void
  /** 让一条（传 id）或全部（不传）开始离开。 */
  dismiss: (id?: string) => void
  /** 立刻移除（离场动画播完后调用）。 */
  remove: (id: string) => void
  /** 悬停或聚焦时把停表按住，离开再放开。 */
  hold: (id: string, held: boolean) => void
  /** 有新条目到来时通知（用来做「同一个位置只留一个队列」）。 */
  subscribe: (fn: () => void) => () => void
  /** 清空并停掉所有表，卸载时调用。 */
  dispose: () => void
}

let seq = 0

/**
 * 建一个队列。一般用现成的 `toast()`；需要第二个互不干扰的队列（比如另一处 `GlassToaster`）时才自己建。
 *
 * @example
 * ```ts
 * const second = createToaster({ duration: 8000, max: 5 })
 * // <GlassToaster :toaster="second" />
 * second.push({ title: '另一处的事' })
 * ```
 */
export function createToaster(options: GlassToasterOptions = {}): GlassToasterStore {
  const items = reactive<GlassToastItem[]>([])
  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const rests = new Map<string, ReturnType<typeof setTimeout>>()
  const fallbacks = new Map<string, ReturnType<typeof setTimeout>>()
  const listeners = new Set<() => void>()
  const duration = options.duration ?? DEFAULT_DURATION
  const max = Math.max(1, options.max ?? DEFAULT_MAX)

  const clear = (map: Map<string, ReturnType<typeof setTimeout>>, id: string) => {
    const timer = map.get(id)
    if (timer) {
      clearTimeout(timer)
      map.delete(id)
    }
  }

  const remove = (id: string) => {
    clear(timers, id)
    clear(rests, id)
    clear(fallbacks, id)
    const at = items.findIndex(item => item.id === id)
    if (at >= 0)
      items.splice(at, 1)
  }

  const dismiss = (id?: string) => {
    const targets = id ? items.filter(item => item.id === id) : [...items]
    for (const item of targets) {
      if (item.leaving)
        continue
      item.leaving = true
      clear(timers, item.id)
      clear(rests, item.id)
      clear(fallbacks, item.id)
      // 组件通常在离场结束后调 `remove`；没人管的话这里兜一下。
      fallbacks.set(item.id, setTimeout(remove, LEAVE_FALLBACK, item.id))
    }
  }

  const start = (id: string) => {
    const item = items.find(entry => entry.id === id)
    if (!item || item.leaving)
      return
    const ms = item.duration ?? duration
    if (ms <= 0)
      return
    clear(timers, id)
    timers.set(id, setTimeout(dismiss, ms, id))
  }

  const push: GlassToasterStore['push'] = (data) => {
    const id = data.id ?? `lg-toast-${++seq}`
    // 同一个 id 再推就当成更新，不叠两条。
    const existing = items.find(item => item.id === id)
    if (existing) {
      Object.assign(existing, data, { id, leaving: false })
    }
    else {
      items.unshift({ ...data, id, type: data.type ?? 'default', leaving: false })
      // 超额的从最旧的开始请走：走完离场动画才移除，不是瞬删（上游 maxVisible 只限显示条数）。
      while (items.filter(entry => !entry.leaving).length > max) {
        const oldest = [...items].reverse().find(entry => !entry.leaving)
        if (!oldest)
          break
        dismiss(oldest.id)
      }
    }
    start(id)
    for (const fn of listeners) fn()
    return id
  }

  const update: GlassToasterStore['update'] = (id, patch) => {
    const item = items.find(entry => entry.id === id)
    if (!item)
      return
    const { duration: next, ...rest } = patch
    Object.assign(item, rest)
    if (next !== undefined)
      item.duration = next
    // 内容换了就重新起表：加载中 → 结果要给足阅读时间。
    if (!item.leaving)
      start(id)
  }

  const hold: GlassToasterStore['hold'] = (id, held) => {
    clear(rests, id)
    if (held) {
      clear(timers, id)
      return
    }
    const item = items.find(entry => entry.id === id)
    if (!item || item.leaving)
      return
    const ms = item.duration ?? duration
    // 接着给一整段，不做剩余时间记账：简单且不会把只剩 100ms 的表放过。
    if (ms > 0)
      rests.set(id, setTimeout(dismiss, ms, id))
  }

  const subscribe: GlassToasterStore['subscribe'] = (fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }

  const dispose = () => {
    for (const id of [...timers.keys()]) clear(timers, id)
    for (const id of [...rests.keys()]) clear(rests, id)
    for (const id of [...fallbacks.keys()]) clear(fallbacks, id)
    items.splice(0, items.length)
    listeners.clear()
  }

  return { items, push, update, dismiss, remove, hold, subscribe, dispose }
}

/** 页面默认的那个队列：`toast()` 与不带 `toaster` 的 `<GlassToaster />` 都用它。 */
export const toastStore: GlassToasterStore = createToaster()

function fire(type: GlassToastData['type']) {
  return (title: string, options: Omit<GlassToastData, 'id' | 'title' | 'type'> = {}) =>
    toastStore.push({ ...options, title, type })
}

/**
 * 从任何地方弹一条提示。
 *
 * @example
 * ```ts
 * toast('事件已创建')
 * toast.success('已保存', { description: '周五 10:00' })
 * toast.error('保存失败', { action: { label: '重试', onClick: save } })
 * ```
 */
export const toast = ((title: string, options: Omit<GlassToastData, 'id' | 'title'> = {}) =>
  toastStore.push({ ...options, title })) as GlassToastFn

toast.success = fire('success')
toast.info = fire('info')
toast.warning = fire('warning')
toast.error = fire('error')
toast.loading = fire('loading')
toast.dismiss = id => toastStore.dismiss(id)
toast.update = (id, patch) => toastStore.update(id, patch)
toast.promise = (work, words) => {
  const id = toastStore.push({ title: words.loading, type: 'loading', duration: 0 })
  return work.then(
    (value) => {
      toastStore.update(id, {
        title: typeof words.success === 'function' ? words.success(value) : words.success,
        type: 'success',
        duration: DEFAULT_DURATION,
      })
      return value
    },
    (error) => {
      toastStore.update(id, {
        title: typeof words.error === 'function' ? words.error(error) : words.error,
        type: 'error',
        duration: DEFAULT_DURATION,
      })
      throw error
    },
  )
}
