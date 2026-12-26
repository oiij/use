import type { H3 } from 'h3'
import type { LiveSource } from '../../src/types'
import type { LiveServerOptions } from '../core/types'
import { createRtcServer } from '@oiij/web-rtc/server'
import { defineEventHandler, getRouterParam, readBody } from 'h3'
import { LiveHub } from '../core/live-hub'

/** 解析 JSON 请求体，非法 JSON 与空体都按 undefined 处理 */
async function safeBody(event: Parameters<typeof readBody>[0]): Promise<Record<string, unknown> | undefined> {
  try {
    const body = await readBody(event)
    return body && typeof body === 'object' ? body as Record<string, unknown> : undefined
  }
  catch {
    return undefined
  }
}

/** 把请求体里的 source 归一化，非法值返回 undefined */
function parseSource(value: unknown): LiveSource | undefined {
  return value === 'screen' || value === 'camera' ? value : undefined
}

/**
 * 创建直播服务
 *
 * 信令（WebSocket）直接复用 `@oiij/web-rtc`，这里只在其上挂房间目录的 HTTP 路由，
 * 因此媒体与信令协议完全没有分叉，前端也只依赖一个信令地址。
 * @param options 服务配置
 * @returns h3 应用、房间表与信令中心
 * @example
 * import { createLiveServer } from '@oiij/use-live/server'
 * import { toNodeHandler } from 'h3/node'
 * import { listen } from 'listhen'
 *
 * const { app, rtc } = createLiveServer({ path: '/ws' })
 * await listen(toNodeHandler(app), { port: 4200 })
 */
export function createLiveServer(options: LiveServerOptions = {}): { app: H3, live: LiveHub, rtc: ReturnType<typeof createRtcServer>['hub'] } {
  const { path = '/ws', cors = '*', idleTimeout, onConnect } = options

  const { app, hub } = createRtcServer({ path, cors, ...(onConnect ? { onConnect } : {}) })
  const live = new LiveHub({ idleTimeout })

  /**
   * 目录接口同样需要跨域头：文档站（5173）与直播服务（4200）不同源，
   * 缺一个 `access-control-allow-origin` 浏览器就只会报「请求失败」
   */
  function corsHeaders(extra: Record<string, string> = {}): Record<string, string> {
    return {
      'access-control-allow-origin': cors,
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'content-type',
      ...extra,
    }
  }

  function json(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
      status,
      headers: corsHeaders({ 'content-type': 'application/json; charset=utf-8' }),
    })
  }

  const routes = [
    '/live',
    '/live/:room',
    '/live/:room/start',
    '/live/:room/heartbeat',
    '/live/:room/stop',
  ]

  for (const route of routes) {
    app.options(route, defineEventHandler(() => new Response(null, { status: 204, headers: corsHeaders() })))
  }

  app.get('/live', defineEventHandler(() => json(live.list())))

  app.get('/live/:room', defineEventHandler((event) => {
    const room = getRouterParam(event, 'room') ?? ''
    const info = live.get(room)
    return info ? json(info) : json({ message: `房间 ${room} 未开播` }, 404)
  }))

  app.post('/live/:room/start', defineEventHandler(async (event) => {
    const room = getRouterParam(event, 'room') ?? ''
    const body = await safeBody(event)
    const host = typeof body?.host === 'string' ? body.host : ''
    const source = parseSource(body?.source)
    if (!host || !source) {
      return json({ message: 'host 与 source（screen|camera）必填' }, 400)
    }
    const result = live.start(room, {
      host,
      source,
      title: typeof body?.title === 'string' && body.title ? body.title : undefined,
    })
    if (!result.ok) {
      return result.reason === 'occupied'
        ? json({ message: `房间 ${room} 已被其他主播占用` }, 409)
        : json({ message: `房间号非法：${room}` }, 400)
    }
    return json(result.room, 201)
  }))

  app.post('/live/:room/heartbeat', defineEventHandler(async (event) => {
    const room = getRouterParam(event, 'room') ?? ''
    const body = await safeBody(event)
    const host = typeof body?.host === 'string' ? body.host : ''
    const viewers = typeof body?.viewers === 'number' ? body.viewers : 0
    if (!host) {
      return json({ message: 'host 必填' }, 400)
    }
    const result = live.heartbeat(room, host, viewers)
    if (result.ok) {
      return new Response(null, { status: 204, headers: corsHeaders() })
    }
    return result.reason === 'not-found'
      ? json({ message: `房间 ${room} 未开播或已超时` }, 410)
      : json({ message: '只有主播可以续期该房间' }, 403)
  }))

  app.post('/live/:room/stop', defineEventHandler(async (event) => {
    const room = getRouterParam(event, 'room') ?? ''
    const body = await safeBody(event)
    const host = typeof body?.host === 'string' ? body.host : ''
    if (!host) {
      return json({ message: 'host 必填' }, 400)
    }
    const result = live.stop(room, host)
    if (result.ok) {
      return new Response(null, { status: 204, headers: corsHeaders() })
    }
    return result.reason === 'not-found'
      ? json({ message: `房间 ${room} 未开播` }, 404)
      : json({ message: '只有主播可以结束该房间' }, 403)
  }))

  return { app, live, rtc: hub }
}
