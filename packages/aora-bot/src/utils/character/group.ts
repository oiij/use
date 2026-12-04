import type { AgentLike, CharacterSize } from './identity'
import { CHARACTER_SIZES } from './identity'

/**
 * 一个群组最多直接绘制几张脸
 */
export const GROUP_MAX_VISIBLE = 3

/**
 * 默认重叠比例，以单张圆盘的尺寸为 1
 */
export const STACK_OVERLAP = 0.36

/**
 * 群组堆叠布局选项
 */
export type StackLayoutOptions = {
  /** 每张圆盘遮住前一张的比例 */
  overlap?: number
  /** 在末尾为 “+N” 徽标预留一个位置 */
  withOverflow?: boolean
}

/**
 * 群组堆叠布局结果
 */
export type StackLayout = {
  /** 每张圆盘的左侧偏移（像素），按绘制顺序排列 */
  offsets: number[]
  /** 实际使用的重叠比例，便于调用方推导遮罩偏移 */
  overlap: number
  /** 整个群组的宽度，包含预留的溢出位 */
  width: number
}

/**
 * 群组堆叠的比例参数
 */
export type StackMetrics = {
  /** 单张圆盘的像素尺寸 */
  sizePx: number
  /** 重叠比例 */
  overlap: number
  /** 最多绘制数量 */
  maxVisible: number
}

/**
 * 群组成员拆分结果
 */
export type Participants = {
  /** 要绘制的成员 */
  visible: AgentLike[]
  /** 没能放下的成员数量 */
  hidden: number
}

const STACK_METRICS: Record<CharacterSize, { overlap: number, maxVisible: number }> = {
  xs: { overlap: 0.48, maxVisible: 2 },
  sm: { overlap: 0.42, maxVisible: 3 },
  md: { overlap: STACK_OVERLAP, maxVisible: 3 },
  lg: { overlap: 0.32, maxVisible: 3 },
  xl: { overlap: 0.26, maxVisible: 4 },
}

const CHARACTER_SIZE_IDS = Object.keys(STACK_METRICS) as CharacterSize[]

/**
 * 计算群组中每张圆盘的位置
 *
 * 独立于组件导出，因为需要这些数字的地方不一定在渲染群组：对齐第三张脸的
 * 浮层、需要提前知道宽度的行、以及不必依赖 DOM 的测试。
 *
 * @param count - 圆盘数量
 * @param sizePx - 单张圆盘的像素尺寸
 * @param opts - 重叠比例与溢出位选项
 * @returns 每张圆盘的偏移、实际重叠比例与整体宽度
 *
 * @example
 * ```ts
 * layoutCharacterGroup(3, 32) // { offsets: [0, 20.48, 40.96], overlap: 0.36, width: 72.96 }
 * ```
 *
 * **Returns** 群组堆叠布局
 */
export function layoutCharacterGroup(count: number, sizePx: number, opts: StackLayoutOptions = {}): StackLayout {
  const overlap = opts.overlap ?? STACK_OVERLAP
  const step = sizePx * (1 - overlap)
  const slots = Math.max(0, count)
  const offsets = Array.from({ length: slots }, (_, index) => step * index)
  const total = slots + (opts.withOverflow ? 1 : 0)
  return {
    offsets,
    overlap,
    // 最后一张圆盘贡献完整宽度；此前的圆盘只贡献未被下一张遮挡的部分。
    width: total > 0 ? step * (total - 1) + sizePx : 0,
  }
}

/**
 * 读取某个尺寸档位的群组比例
 *
 * 小尺寸重叠更狠、显示更少的脸：16px 下三张圆盘会糊成一片，两张更紧的
 * 圆盘仍能读出“这是一个群组”。
 *
 * @param size - 尺寸档位
 * @returns 该档位的堆叠比例
 *
 * @example
 * ```ts
 * groupMetrics('xs') // { sizePx: 16, overlap: 0.48, maxVisible: 2 }
 * ```
 *
 * **Returns** 该尺寸档位的群组比例
 */
export function groupMetrics(size: CharacterSize): StackMetrics {
  return {
    sizePx: CHARACTER_SIZES[size],
    ...STACK_METRICS[size],
  }
}

/**
 * 按任意像素尺寸选择最接近的尺寸档位比例
 *
 * 组件接收像素而不是档位名称，因此需要用数字反查比例。这里取最近档位，
 * 而不是向下取整，否则 34px 会像 28px 一样重叠。
 *
 * @param sizePx - 圆盘像素尺寸
 * @returns 最接近档位的堆叠比例
 *
 * @example
 * ```ts
 * groupMetricsForPx(34) // 与 md 档位一致
 * ```
 *
 * **Returns** 最接近档位的群组比例
 */
export function groupMetricsForPx(sizePx: number): StackMetrics {
  const nearest = CHARACTER_SIZE_IDS.reduce((best, size) =>
    Math.abs(CHARACTER_SIZES[size] - sizePx) < Math.abs(CHARACTER_SIZES[best] - sizePx) ? size : best,
  )
  return groupMetrics(nearest)
}

/**
 * 把成员列表拆成要绘制的脸和剩余数量
 *
 * @param members - 成员列表
 * @param max - 最多绘制的数量，默认 `GROUP_MAX_VISIBLE`
 * @returns 可见成员与隐藏数量
 *
 * @example
 * ```ts
 * participantsFromMembers([{ id: 'a' }, { id: 'b' }], 1)
 * // { visible: [{ id: 'a' }], hidden: 1 }
 * ```
 *
 * **Returns** 可见成员与隐藏数量
 */
export function participantsFromMembers(members: AgentLike[], max: number = GROUP_MAX_VISIBLE): Participants {
  const limit = Math.max(0, max)
  const visible = members.slice(0, limit)
  return { visible, hidden: Math.max(0, members.length - visible.length) }
}
