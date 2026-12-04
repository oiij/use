import type { CastId, CharacterState, ColorId, FaceStyle, NoseId, ShapeId } from '@aora-bot/engine'
import {
  autoColorForKey,
  autoNoseForKey,
  autoShapeForKey,
  castMember,
  DEFAULT_FACE,
  stateForTool,
  TOOL_STATES,
} from '@aora-bot/engine'

/**
 * 应用需要告诉角色组件的最小信息
 *
 * 除 `id` 外的字段都可以省略：形状与颜色会依次从 `preset`、`id` 推导，
 * 因此同一个 `id` 在不同会话、不同端上都会得到同一个角色。
 *
 * @example
 * ```ts
 * const agent: AgentLike = { id: 'agent-1', name: '研究员', preset: 'mochi' }
 * ```
 */
export type AgentLike = {
  id: string
  name?: string
  /** 显式形状；缺省时先取 `preset`，再按 `id` 派生 */
  shape?: ShapeId
  /** 显式颜色；缺省时先取 `preset`，再按 `id` 派生 */
  color?: ColorId
  /** 脸型；缺省时取 `preset`，再回落到默认脸型 */
  face?: FaceStyle
  /** 线稿脸的鼻子；缺省时先取 `preset`，再按 `id` 派生 */
  nose?: NoseId | null
  /** 角色预置，可同时提供形状与颜色 */
  preset?: CastId
  /** 用户上传的图片，优先级高于角色 */
  pictureUrl?: string
  /** 群组成员；存在成员时该角色按群组绘制 */
  members?: AgentLike[]
}

/**
 * 应用已经掌握的运行事实，会被映射为角色状态
 *
 * @example
 * ```ts
 * const activity: AgentActivity = { running: true, activity: 'search' }
 * ```
 */
export type AgentActivity = {
  /** 是否正在运行 */
  running?: boolean
  /** 是否正在输入 */
  composing?: boolean
  /** 是否在等待用户 */
  awaitingUser?: boolean
  /** 自由文本动作，会按引擎的工具动作表匹配 */
  activity?: string
}

/**
 * 角色的预设头像尺寸
 *
 * 键是尺寸档位，值是对应像素。
 *
 * @example
 * ```ts
 * CHARACTER_SIZES.md // 32
 * ```
 */
export const CHARACTER_SIZES = { xs: 16, sm: 24, md: 32, lg: 40, xl: 80 } as const

/**
 * 角色头像尺寸档位
 */
export type CharacterSize = keyof typeof CHARACTER_SIZES

/**
 * 解析角色的身体形状
 *
 * 优先级为显式字段、`preset`、`id` 哈希。哈希回退是确定性的，因此不需要
 * 持久化任何头像状态，服务端渲染与客户端也会得到一致结果。
 *
 * @param agent - 角色描述
 * @returns 角色的身体形状 id
 *
 * @example
 * ```ts
 * agentShape({ id: 'agent-1' }) // 稳定的形状 id
 * ```
 *
 * **Returns** 角色的身体形状 id
 */
export function agentShape(agent: AgentLike): ShapeId {
  return agent.shape ?? castMember(agent.preset)?.shape ?? autoShapeForKey(agent.id)
}

/**
 * 解析角色的调色板颜色
 *
 * @param agent - 角色描述
 * @returns 角色的调色板颜色 id
 *
 * @example
 * ```ts
 * agentColor({ id: 'agent-1', preset: 'mochi' })
 * ```
 *
 * **Returns** 角色的调色板颜色 id
 */
export function agentColor(agent: AgentLike): ColorId {
  return agent.color ?? castMember(agent.preset)?.color ?? autoColorForKey(agent.id)
}

/**
 * 解析角色的脸型
 *
 * @param agent - 角色描述
 * @returns 角色的脸型
 *
 * @example
 * ```ts
 * agentFace({ id: 'agent-1' }) // 默认 cute
 * ```
 *
 * **Returns** 角色的脸型
 */
export function agentFace(agent: AgentLike): FaceStyle {
  return agent.face ?? castMember(agent.preset)?.face ?? DEFAULT_FACE
}

/**
 * 解析角色的鼻子
 *
 * 只有线稿脸会绘制鼻子，其他脸型一律返回 `null`。
 *
 * @param agent - 角色描述
 * @returns 鼻子 id；非线稿脸或明确不绘制时为 `null`
 *
 * @example
 * ```ts
 * agentNose({ id: 'agent-1', face: 'line' }) // 稳定的鼻子 id
 * ```
 *
 * **Returns** 鼻子 id，或 `null`
 */
export function agentNose(agent: AgentLike): NoseId | null {
  if (agentFace(agent) !== 'line')
    return null
  if (agent.nose !== undefined)
    return agent.nose
  return castMember(agent.preset)?.nose ?? autoNoseForKey(agent.id)
}

/**
 * 判断角色是否提供了自定义图片
 *
 * @param agent - 角色描述
 * @returns 是否存在 `pictureUrl`
 *
 * @example
 * ```ts
 * hasPicture({ id: 'agent-1', pictureUrl: 'https://example.com/a.png' }) // true
 * ```
 *
 * **Returns** 是否存在自定义图片
 */
export function hasPicture(agent: AgentLike): boolean {
  return Boolean(agent.pictureUrl)
}

/**
 * 判断角色是否代表一个群组
 *
 * @param agent - 角色描述
 * @returns 是否含有至少一个成员
 *
 * @example
 * ```ts
 * isGroup({ id: 'group-1', members: [{ id: 'a' }] }) // true
 * ```
 *
 * **Returns** 是否代表群组
 */
export function isGroup(agent: AgentLike): boolean {
  return (agent.members?.length ?? 0) > 0
}

function isKnownActivity(activity: string | null | undefined): boolean {
  return activity != null && activity !== '' && Object.hasOwn(TOOL_STATES, activity)
}

/**
 * 把应用掌握的运行事实解析为角色状态
 *
 * `awaitingUser` 优先级最高：角色被用户阻塞时，无论其他事实如何都处于等待。
 * 其次才是可识别的动作，它比布尔值更具体；未识别的动作会被忽略，而不是
 * 当作通用工作处理，这样使用自定义词汇的应用仍能得到布尔值对应的状态。
 *
 * @param activity - 运行事实，默认为空对象
 * @returns 角色应该呈现的动画状态
 *
 * @example
 * ```ts
 * characterStateForAgent({ running: true, activity: 'search' }) // searching
 * characterStateForAgent({ awaitingUser: true }) // waiting
 * ```
 *
 * **Returns** 角色应该呈现的动画状态
 */
export function characterStateForAgent(activity: AgentActivity = {}): CharacterState {
  if (activity.awaitingUser)
    return 'waiting'
  if (isKnownActivity(activity.activity))
    return stateForTool(activity.activity)
  if (activity.composing)
    return 'writing'
  if (activity.running)
    return 'working'
  return 'idle'
}
