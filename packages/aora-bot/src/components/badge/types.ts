/**
 * 徽标数字的默认上限
 *
 * 超过该值时显示 `99+`，避免失控的数字撑坏布局。
 */
export const BADGE_MAX = 99

/**
 * 徽标要表达的含义
 *
 * 前四个是在线状态，后四个是活动状态。计数徽标与状态圆点共用一套色调。
 */
export type StatusTone = 'online' | 'busy' | 'away' | 'offline' | 'working' | 'attention' | 'error' | 'info'

/**
 * `Badge` 的 props
 *
 * 合并了未读计数与状态圆点：传入 `value` 显示数字，传入 `tone` 或 `dot`
 * 显示圆点。未显示任何内容时不渲染。
 *
 * @example
 * ```vue
 * <Badge :value="12" />
 * <Badge :value="120" :max="99" />
 * <Badge tone="working" />
 * <Badge dot color="#22c55e" />
 * ```
 */
export type BadgeProps = {
  /**
   * 计数值
   *
   * 数字小于等于 0、或空字符串时不显示数字；`dot` 模式会忽略它。
   */
  value?: string | number | null
  /**
   * 数字上限，超过时显示 `${max}+`
   * @default 99
   */
  max?: number
  /**
   * 只显示圆点，不显示数字
   * @default false
   */
  dot?: boolean
  /**
   * 是否显示
   * @default true
   */
  show?: boolean
  /**
   * 状态色调
   *
   * 未提供 `value` 且未设置 `dot` 时，单独设置 `tone` 会进入状态圆点模式；
   * 有 `value` 时会为计数徽标着色。
   */
  tone?: StatusTone
  /** 自定义颜色，覆盖 `tone` 对应的颜色 */
  color?: string
  /**
   * 缓慢脉冲，表示“有事情正在发生”
   * @default false
   */
  processing?: boolean
  /** 圆点外的扩散光环；`working` 与 `attention` 默认开启 */
  ring?: boolean
  /** 相对默认位置的偏移，数字按像素处理 */
  offset?: [string | number, string | number]
  /** 可访问名称；计数模式默认为 `${value} 条未读消息` */
  label?: string
}
