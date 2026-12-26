import type { RtcServerOptions } from '../core/types'
import { defineEventHandler, defineWebSocketHandler, H3 } from 'h3'
import { RtcHub } from '../core/rtc-hub'
import { createWsHooks } from './ws'

/**
 * 创建 WebRTC 信令服务 h3 应用
 * 组装健康检查、在线列表与 WebSocket 信令路由，返回可独立运行或嵌入其他服务的 h3 实例
 * @param options 服务配置
 * @returns h3 应用与信令中心实例
 * @example
 * import { createRtcServer } from '@oiij/web-rtc/server'
 * import { toNodeHandler } from 'h3/node'
 * import { listen } from 'listhen'
 *
 * const { app, hub } = createRtcServer({ path: '/ws' })
 * await listen(toNodeHandler(app), { port: 4100 })
 */
export function createRtcServer(options: RtcServerOptions = {}): { app: H3, hub: RtcHub } {
  const { path = '/ws', cors = '*' } = options
  const hub = new RtcHub(options)
  const app = new H3()

  /**
   * 查询接口统一带跨域头
   * 文档站与示例页通常和信令服务不同源（如 5173 访问 4100），
   * 少一个 `Access-Control-Allow-Origin` 浏览器就只会报「请求失败」
   */
  function corsHeaders(extra: Record<string, string> = {}): Record<string, string> {
    return {
      'access-control-allow-origin': cors,
      'access-control-allow-methods': 'GET, OPTIONS',
      'access-control-allow-headers': 'content-type',
      ...extra,
    }
  }

  function json(body: unknown): Response {
    return new Response(JSON.stringify(body), {
      headers: corsHeaders({ 'content-type': 'application/json; charset=utf-8' }),
    })
  }

  const queryPaths = ['/', '/health', '/peers']
  for (const queryPath of queryPaths) {
    app.options(queryPath, defineEventHandler(() => new Response(null, { status: 204, headers: corsHeaders() })))
  }

  app.get('/', defineEventHandler(() => json({
    name: '@oiij/web-rtc',
    path,
    peers: hub.size,
  })))

  app.get('/health', defineEventHandler(() => json({ ok: true, peers: hub.size })))

  app.get('/peers', defineEventHandler(() => json(hub.keys())))

  app.all(path, defineWebSocketHandler(createWsHooks(hub)))

  return { app, hub }
}
