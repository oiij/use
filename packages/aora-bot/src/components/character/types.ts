import type { CharacterState, EmotionId, FaceStyle, NoseId } from '@aora-bot/engine'
import type { BadgeProps } from '../badge/types'
import type { AgentLike, CharacterSize } from './identity'

/**
 * `Character` 的 props
 *
 * 按优先级在自定义图片、群组堆叠和角色动画之间选择一种表现方式。
 *
 * @example
 * ```vue
 * <Character :agent="{ id: 'a-1', preset: 'mochi' }" size="lg" halo />
 * ```
 */
export type CharacterProps = {
  /** 角色描述 */
  agent: AgentLike
  /**
   * 尺寸档位
   * @default 'md'
   */
  size?: CharacterSize
  /** 精确像素尺寸，优先于 `size` */
  sizePx?: number
  /**
   * 角色在圆形内部的尺寸
   *
   * 小于圆形会留出边距，大于圆形会被裁切；默认为撑满圆形。
   */
  fillPx?: number
  /** 脸型，优先于角色身份解析出的脸型 */
  face?: FaceStyle
  /** 鼻子，优先于角色身份；`null` 表示不绘制 */
  nose?: NoseId | null
  /** 线条权重倍数；不属于角色身份，因此始终显式传入 */
  lineWeight?: number
  /** 动画状态 */
  state?: CharacterState
  /** 情绪协议 id；存在 `state` 时忽略 */
  emotionId?: EmotionId
  /**
   * 形状正在角色下方切换
   *
   * 在稳定窗口内保留上一次稳定状态，让一次形变只触发一次切换。
   * @default false
   */
  isMorphingShape?: boolean
  /**
   * 绘制静态图而不是动画
   * @default false
   */
  still?: boolean
  /**
   * 在角色背后绘制柔和的色晕
   * @default false
   */
  halo?: boolean
  /**
   * 右上角角标
   *
   * 传入后自动渲染 `Badge`，不需要业务再写定位容器；不传则不显示。
   *
   * @example
   * ```vue
   * <Character :agent="agent" :badge="{ value: 12 }" />
   * <Character :agent="agent" :badge="{ tone: 'working', processing: true }" />
   * ```
   */
  badge?: BadgeProps
  /**
   * 可访问名称
   *
   * 单角色默认取 `agent.name`，群组默认拼成「名字，N 位成员」；都没有时角色
   * 会被当作纯装饰隐藏，传入本字段即可让它重新被朗读。
   */
  label?: string
}

/**
 * `CharacterGroup` 的 props
 *
 * @example
 * ```vue
 * <CharacterGroup :members="[{ id: 'a' }, { id: 'b' }, { id: 'c' }]" :size-px="32" />
 * ```
 */
export type CharacterGroupProps = {
  /** 群组成员 */
  members: AgentLike[]
  /**
   * 可访问名称
   *
   * 默认为「N 位成员」，有成员被折叠成 `+N` 时补充「另有 M 位未显示」。
   */
  label?: string
  /**
   * 单张圆盘的像素尺寸
   * @default 32
   */
  sizePx?: number
  /** 每张圆盘遮住前一张的比例；默认为最近尺寸档位的比例 */
  overlap?: number
  /**
   * 成员超过可绘制数量时显示 “+N”
   * @default true
   */
  showOverflow?: boolean
  /** “+N” 之前最多绘制几张脸；默认为最近尺寸档位的数量 */
  maxVisible?: number
  /** 覆盖所有成员脸型 */
  face?: FaceStyle
  /** 覆盖所有成员鼻子；`null` 表示不绘制 */
  nose?: NoseId | null
  /** 覆盖所有成员的线条权重倍数 */
  lineWeight?: number
  /**
   * 群组右上角角标
   *
   * 传入后自动渲染 `Badge`；不传则不显示。
   */
  badge?: BadgeProps
}
