import type { GlassOptics, GlassSurface } from '../glass-layer/glass-layer-core'
import type { GlassToasterStore } from './toast-store'

/**
 * 提示条（toast）的类型。
 *
 * - `default`：没有图标
 * - `success` / `info` / `warning` / `error`：对应形状的图标
 * - `loading`：转圈，更新成别的类型时换成对应的脸
 */
export type GlassToastType = 'default' | 'success' | 'info' | 'warning' | 'error' | 'loading'

/**
 * 提示条上的一个动作按钮（例如「撤销」）。
 */
export type GlassToastAction = {
  /** 按钮上的字 */
  label: string
  /** 给了就当链接用 */
  href?: string
  /**
   * 按下时执行；返回 Promise 时按钮保持 pending，提示条不超时。
   *
   * @example
   * ```ts
   * toast('已归档', { action: { label: '撤销', onClick: restore } })
   * ```
   */
  onClick?: () => void | Promise<void>
}

/**
 * 关闭按钮（文字形态，与动作并排）。
 */
export type GlassToastCancel = {
  /** 按钮上的字，如「知道了」 */
  label: string
  /** 按下时执行，返回 Promise 则等它结束再关 */
  onClick?: () => void | Promise<void>
}

/**
 * 一条提示的内容。
 *
 * @example
 * ```ts
 * const data: GlassToastData = {
 *   id: 'saved',
 *   type: 'success',
 *   title: '已保存',
 *   description: '周五 10:00',
 *   duration: 4000,
 * }
 * ```
 */
export type GlassToastData = {
  /** 唯一标识，队列按它去重与更新 */
  id: string
  /** 类型，决定图标，默认 `default` */
  type?: GlassToastType
  /** 主文字 */
  title?: string
  /** 次文字，标题下面一行 */
  description?: string
  /** 动作按钮 */
  action?: GlassToastAction
  /** 文字形态的关闭按钮 */
  cancel?: GlassToastCancel
  /**
   * 自动关掉的毫秒数；`0` 表示不自动关。
   * 不传时用队列的默认值（`createToaster({ duration })`，再缺省 5000）。
   */
  duration?: number
}

/**
 * 一条正在显示的提示：数据 + 队列给的运行时状态。
 */
export type GlassToastItem = GlassToastData & {
  /** 类型与内容都补齐后的值 */
  type: GlassToastType
  /** 自己正在离开（离场动画还在放，放完移除） */
  leaving: boolean
}

/**
 * `GlassToast` 的 prop。
 */
export type GlassToastProps = {
  /** 要显示的那条提示 */
  item: GlassToastItem
  /** 在队列里的序号，0 是最新的 */
  index?: number
  /** 往下挪多少 px */
  shift?: number
  /** 缩放 */
  scale?: number
  /** 等页面倾身的那段（ms） */
  wait?: number
  /** 玻璃底色覆盖程度，默认 0.6 */
  tint?: number
  /** 玻璃磨砂程度（px），默认 10.25 */
  blur?: number
  /** 用哪套玻璃：`frosted` / `hybrid` / `clear`，不写就是清透玻璃（`liquid`） */
  surface?: GlassSurface | 'clear'
  /** 微调玻璃 */
  optics?: GlassOptics
}

/**
 * `GlassToaster` 的 prop。
 */
export type GlassToasterProps = {
  /** 用哪个队列，默认页面共享的那个 */
  toaster?: GlassToasterStore
  /** 靠哪条边，默认 `top` */
  side?: 'top' | 'bottom'
  /** 靠哪一头，默认 `end`（右上角） */
  align?: 'start' | 'center' | 'end'
  /** 离屏幕边多远（px），默认 16 */
  offset?: number
  /** 同时最多摆几条，默认 3 */
  maxVisible?: number
  /** 一直保持展开成列表 */
  expanded?: boolean
  /** 展开后列表头左侧的名字 */
  title?: string
  /** 列表头两个按钮的字，默认「收起」「全部清除」 */
  labels?: { less?: string, clear?: string }
  /** 提示条玻璃的底色覆盖程度，默认 0.6 */
  tint?: number
  /** 提示条玻璃的磨砂程度（px），默认 10.25 */
  blur?: number
  /** 提示条用哪套玻璃：`frosted` / `hybrid` / `clear`，不写就是清透玻璃 */
  surface?: GlassSurface | 'clear'
  /** 微调提示条的玻璃 */
  optics?: GlassOptics
  /** 到场时页面朝它倾身、松开时荡开一圈（默认 `true`） */
  gather?: boolean
  /** 区域的附加类名 */
  class?: string
}

/**
 * `toast()` 的快捷入口：`toast(title)`、`toast.success(title, options)` 等。
 *
 * @example
 * ```ts
 * toast('事件已创建')
 * toast.success('已保存', { description: '周五 10:00' })
 * toast('已归档', { action: { label: '撤销', onClick: restore } })
 * ```
 */
export type GlassToastFn = {
  (title: string, options?: Omit<GlassToastData, 'id' | 'title'>): string
  /** 成功态 */
  success: (title: string, options?: Omit<GlassToastData, 'id' | 'title' | 'type'>) => string
  /** 提示态 */
  info: (title: string, options?: Omit<GlassToastData, 'id' | 'title' | 'type'>) => string
  /** 警告态 */
  warning: (title: string, options?: Omit<GlassToastData, 'id' | 'title' | 'type'>) => string
  /** 错误态 */
  error: (title: string, options?: Omit<GlassToastData, 'id' | 'title' | 'type'>) => string
  /** 加载态，通常随后用 `update()` 换成结果 */
  loading: (title: string, options?: Omit<GlassToastData, 'id' | 'title' | 'type'>) => string
  /** 关掉一条（传 id）或全部（不传） */
  dismiss: (id?: string) => void
  /** 就地更新一条的内容与类型 */
  update: (id: string, patch: Partial<Omit<GlassToastData, 'id'>>) => void
  /**
   * 跟一个 Promise 走：加载中 → 成功 / 失败，三种文案都可给函数。
   *
   * @example
   * ```ts
   * toast.promise(save(), { loading: '保存中…', success: '已保存', error: '保存失败' })
   * ```
   */
  promise: <T>(
    work: Promise<T>,
    words: {
      loading: string
      success: string | ((value: T) => string)
      error: string | ((error: unknown) => string)
    },
  ) => Promise<T>
}
