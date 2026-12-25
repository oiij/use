import type { LiveRoomInfo, LiveSource } from '../../src/types'

/** 房间号允许的字符集与 web-rtc 的标识保持一致 */
const ROOM_PATTERN = /^[\w-]{1,64}$/
/** 默认心跳超时（毫秒） */
const DEFAULT_IDLE_TIMEOUT = 45_000

/** 服务端内部的房间状态 */
type LiveRoomState = {
  room: string
  host: string
  source: LiveSource
  title?: string
  startedAt: number
  viewers: number
  touchedAt: number
}

/** 开播登记入参 */
export type LiveStartInput = {
  /** 主播在信令服务里的标识 */
  host: string
  /** 画面来源 */
  source: LiveSource
  /** 房间标题 */
  title?: string
}

/** 开播结果：房间被占用与房间号非法需要区分状态码 */
export type LiveStartResult
  = | { ok: true, room: LiveRoomInfo }
    | { ok: false, reason: 'occupied' | 'invalid' }

/** 心跳与下播统一用这个结果 */
export type LiveMutationResult
  = | { ok: true }
    | { ok: false, reason: 'not-found' | 'forbidden' }

/**
 * 直播房间表
 * 只维护「谁在播、播什么、多少人看、最后一次心跳」，媒体链路不经过服务端
 * @example
 * const hub = new LiveHub({ idleTimeout: 30_000 })
 * hub.start('ab12cd', { host: 'k3n8x1', source: 'screen' })
 */
export class LiveHub {
  private readonly idleTimeout: number
  private readonly rooms = new Map<string, LiveRoomState>()

  constructor(options: { idleTimeout?: number } = {}) {
    this.idleTimeout = options.idleTimeout ?? DEFAULT_IDLE_TIMEOUT
  }

  /** 在播房间数量 */
  get size(): number {
    this.prune()
    return this.rooms.size
  }

  /** 清理心跳超时的房间，主播进程被强杀时靠这里兜底 */
  prune(): void {
    const deadline = Date.now() - this.idleTimeout
    for (const [room, state] of this.rooms) {
      if (state.touchedAt < deadline) {
        this.rooms.delete(room)
      }
    }
  }

  /**
   * 在播房间列表
   * @returns 房间信息数组，按开播时间倒序
   * @example
   * hub.list()
   */
  list(): LiveRoomInfo[] {
    this.prune()
    return [...this.rooms.values()]
      .map(state => this.toInfo(state))
      .sort((left, right) => right.startedAt - left.startedAt)
  }

  /**
   * 读取单个房间
   * @param room 房间号
   * @returns 房间信息，未开播时为 undefined
   * @example
   * hub.get('ab12cd')
   */
  get(room: string): LiveRoomInfo | undefined {
    this.prune()
    const state = this.rooms.get(room)
    return state ? this.toInfo(state) : undefined
  }

  /**
   * 登记开播
   * @param room 房间号
   * @param input 主播标识、来源与标题
   * @returns 成功时的房间信息，或失败原因
   * @example
   * const result = hub.start('ab12cd', { host: 'k3n8x1', source: 'camera' })
   */
  start(room: string, input: LiveStartInput): LiveStartResult {
    if (!ROOM_PATTERN.test(room)) {
      return { ok: false, reason: 'invalid' }
    }
    this.prune()
    const existing = this.rooms.get(room)
    // 同一主播重复登记视为续播，不回 409，避免刷新页面就开不了播
    if (existing && existing.host !== input.host) {
      return { ok: false, reason: 'occupied' }
    }
    const state: LiveRoomState = {
      room,
      host: input.host,
      source: input.source,
      title: input.title,
      startedAt: existing?.startedAt ?? Date.now(),
      viewers: 0,
      touchedAt: Date.now(),
    }
    this.rooms.set(room, state)
    return { ok: true, room: this.toInfo(state) }
  }

  /**
   * 主播心跳：续期并同步观看人数
   * @param room 房间号
   * @param host 主播标识，用于校验权限
   * @param viewers 当前观看人数
   * @returns 是否受理
   * @example
   * hub.heartbeat('ab12cd', 'k3n8x1', 3)
   */
  heartbeat(room: string, host: string, viewers: number): LiveMutationResult {
    this.prune()
    const state = this.rooms.get(room)
    if (!state) {
      return { ok: false, reason: 'not-found' }
    }
    if (state.host !== host) {
      return { ok: false, reason: 'forbidden' }
    }
    state.touchedAt = Date.now()
    state.viewers = Math.max(0, Math.trunc(viewers) || 0)
    return { ok: true }
  }

  /**
   * 下播注销
   * @param room 房间号
   * @param host 主播标识，用于校验权限
   * @returns 是否受理
   * @example
   * hub.stop('ab12cd', 'k3n8x1')
   */
  stop(room: string, host: string): LiveMutationResult {
    const state = this.rooms.get(room)
    if (!state) {
      return { ok: false, reason: 'not-found' }
    }
    if (state.host !== host) {
      return { ok: false, reason: 'forbidden' }
    }
    this.rooms.delete(room)
    return { ok: true }
  }

  private toInfo(state: LiveRoomState): LiveRoomInfo {
    return {
      room: state.room,
      host: state.host,
      source: state.source,
      title: state.title,
      viewers: state.viewers,
      startedAt: state.startedAt,
    }
  }
}
