import type { MaybeRefOrGetter } from 'vue'
import type { LiveRoomInfo, LiveSource } from '../types'
import { toValue } from 'vue'

/** 目录请求超时（毫秒） */
const CATALOG_TIMEOUT = 8_000

/**
 * 目录接口错误
 * 带上 HTTP 状态码，便于区分 404（房间不存在）与 409（房间已被占用）
 * @example
 * if (error instanceof LiveCatalogError && error.status === 409) { … }
 */
export class LiveCatalogError extends Error {
  /** HTTP 状态码 */
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'LiveCatalogError'
    this.status = status
  }
}

/** 直播目录客户端 */
export type LiveCatalogClient = {
  /** 拉取在播房间列表 */
  list: () => Promise<LiveRoomInfo[]>
  /** 读取单个房间，未开播时抛 404 */
  get: (room: string) => Promise<LiveRoomInfo>
  /** 主播登记开播，房间已被占用时抛 409 */
  start: (input: { room: string, host: string, source: LiveSource, title?: string }) => Promise<LiveRoomInfo>
  /** 主播上报在线人数并续期，主播已下线时抛 410 */
  heartbeat: (input: { room: string, host: string, viewers: number }) => Promise<void>
  /** 主播下播 */
  stop: (input: { room: string, host: string }) => Promise<void>
}

/** 由信令地址推导目录地址：ws://host:4200/ws → http://host:4200/live */
export function deriveCatalogUrl(signalingUrl: string | URL): string {
  const url = new URL(String(signalingUrl))
  url.protocol = url.protocol === 'wss:' ? 'https:' : 'http:'
  return `${url.origin}/live`
}

/**
 * 创建直播目录客户端
 * 只做 HTTP 层封装：超时、JSON 解析与错误码映射，不含业务状态
 * @param baseUrl 目录接口地址，支持响应式引用
 * @returns 目录客户端
 * @example
 * const catalog = createCatalogClient('http://localhost:4200/live')
 * const rooms = await catalog.list()
 */
export function createCatalogClient(baseUrl: MaybeRefOrGetter<string>): LiveCatalogClient {
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const target = `${String(toValue(baseUrl)).replace(/\/$/, '')}${path}`
    let response: Response
    try {
      response = await fetch(target, {
        ...init,
        headers: init?.body ? { 'content-type': 'application/json' } : undefined,
        signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(CATALOG_TIMEOUT) : undefined,
      })
    }
    catch (error) {
      throw new LiveCatalogError(
        `目录服务不可达：${error instanceof Error ? error.message : String(error)}，请先启动 live-server`,
        0,
      )
    }
    if (!response.ok) {
      // 错误响应即使没有 JSON 体也要给出可读信息
      const message = await response.text().catch(() => '')
      throw new LiveCatalogError(message || `目录接口返回 ${response.status}`, response.status)
    }
    if (response.status === 204) {
      return undefined as T
    }
    return (await response.json()) as T
  }

  return {
    list: () => request<LiveRoomInfo[]>(''),
    get: room => request<LiveRoomInfo>(`/${encodeURIComponent(room)}`),
    start: input => request<LiveRoomInfo>(`/${encodeURIComponent(input.room)}/start`, {
      method: 'POST',
      body: JSON.stringify({ host: input.host, source: input.source, title: input.title }),
    }),
    heartbeat: async (input) => {
      await request<void>(`/${encodeURIComponent(input.room)}/heartbeat`, {
        method: 'POST',
        body: JSON.stringify({ host: input.host, viewers: input.viewers }),
      })
    },
    stop: async (input) => {
      await request<void>(`/${encodeURIComponent(input.room)}/stop`, {
        method: 'POST',
        body: JSON.stringify({ host: input.host }),
      })
    },
  }
}
