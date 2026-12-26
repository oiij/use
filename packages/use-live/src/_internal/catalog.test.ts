import type { LiveRoomInfo } from '../types'
import { afterEach, describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { createCatalogClient, deriveCatalogUrl, LiveCatalogError } from './catalog'

/** 一条在播房间的样例数据 */
const roomInfo: LiveRoomInfo = {
  room: 'ab12cd',
  host: 'k3n8x1',
  source: 'screen',
  title: '设计评审',
  viewers: 2,
  startedAt: 1_735_632_000_000,
}

/** 用固定响应替换 fetch，并记录请求 */
function stubFetch(response: () => Response | Promise<Response>): { calls: { url: string, init?: RequestInit }[] } {
  const calls: { url: string, init?: RequestInit }[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init })
    return response()
  }) as typeof fetch
  return { calls }
}

describe('目录地址推导', () => {
  it('ws → http，wss → https', () => {
    expect(deriveCatalogUrl('ws://localhost:4200/ws')).toBe('http://localhost:4200/live')
    expect(deriveCatalogUrl('wss://live.example.com/ws')).toBe('https://live.example.com/live')
    expect(deriveCatalogUrl(new URL('ws://127.0.0.1:4300/signal'))).toBe('http://127.0.0.1:4300/live')
  })
})

describe('目录客户端', () => {
  const origin = globalThis.fetch

  afterEach(() => {
    globalThis.fetch = origin
  })

  it('list 拉取房间数组', async () => {
    const { calls } = stubFetch(() => new Response(JSON.stringify([roomInfo]), { status: 200 }))
    const catalog = createCatalogClient('http://localhost:4200/live')
    await expect(catalog.list()).resolves.toEqual([roomInfo])
    expect(calls[0]?.url).toBe('http://localhost:4200/live')
  })

  it('get 拼接房间号并做 URL 编码', async () => {
    const { calls } = stubFetch(() => new Response(JSON.stringify(roomInfo), { status: 200 }))
    const catalog = createCatalogClient('http://localhost:4200/live/')
    await expect(catalog.get('a b/c')).resolves.toEqual(roomInfo)
    expect(calls[0]?.url).toBe('http://localhost:4200/live/a%20b%2Fc')
  })

  it('start 带 JSON 体与 content-type', async () => {
    const { calls } = stubFetch(() => new Response(JSON.stringify(roomInfo), { status: 201 }))
    const catalog = createCatalogClient('http://localhost:4200/live')
    await catalog.start({ room: 'ab12cd', host: 'k3n8x1', source: 'screen', title: '设计评审' })
    expect(calls[0]?.init?.method).toBe('POST')
    expect((calls[0]?.init?.headers as Record<string, string>)['content-type']).toBe('application/json')
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({
      host: 'k3n8x1',
      source: 'screen',
      title: '设计评审',
    })
  })

  it('heartbeat 与 stop 接受 204 空响应', async () => {
    const { calls } = stubFetch(() => new Response(null, { status: 204 }))
    const catalog = createCatalogClient('http://localhost:4200/live')
    await expect(catalog.heartbeat({ room: 'ab12cd', host: 'k3n8x1', viewers: 3 })).resolves.toBeUndefined()
    await expect(catalog.stop({ room: 'ab12cd', host: 'k3n8x1' })).resolves.toBeUndefined()
    expect(calls.map(call => call.url)).toEqual([
      'http://localhost:4200/live/ab12cd/heartbeat',
      'http://localhost:4200/live/ab12cd/stop',
    ])
  })

  it('非 2xx 抛带状态码与响应文案的错误', async () => {
    stubFetch(() => new Response('房间已被其他主播占用', { status: 409 }))
    const catalog = createCatalogClient('http://localhost:4200/live')
    const error = await catalog.start({ room: 'ab12cd', host: 'k3n8x1', source: 'camera' })
      .catch((error_: unknown) => error_)
    expect(error).toBeInstanceOf(LiveCatalogError)
    expect((error as LiveCatalogError).status).toBe(409)
    expect((error as LiveCatalogError).message).toBe('房间已被其他主播占用')
  })

  it('错误体为空时回退到状态码文案', async () => {
    stubFetch(() => new Response('', { status: 404 }))
    const catalog = createCatalogClient('http://localhost:4200/live')
    const error = await catalog.get('nope').catch((error_: unknown) => error_)
    expect((error as LiveCatalogError).status).toBe(404)
    expect((error as LiveCatalogError).message).toContain('404')
  })

  it('网络不可达时映射为状态码 0 并提示启动服务', async () => {
    globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
    const catalog = createCatalogClient('http://localhost:4200/live')
    const error = await catalog.list().catch((error_: unknown) => error_)
    expect(error).toBeInstanceOf(LiveCatalogError)
    expect((error as LiveCatalogError).status).toBe(0)
    expect((error as LiveCatalogError).message).toContain('live-server')
  })

  it('响应式地址：取值变化后请求打到新地址', async () => {
    const { calls } = stubFetch(() => new Response(JSON.stringify([]), { status: 200 }))
    const base = ref('http://localhost:4200/live')
    const catalog = createCatalogClient(base)
    await catalog.list()
    base.value = 'http://127.0.0.1:4300/live'
    await catalog.list()
    expect(calls.map(call => call.url)).toEqual([
      'http://localhost:4200/live',
      'http://127.0.0.1:4300/live',
    ])
  })
})
