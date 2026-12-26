import type { Listener } from 'listhen'
import type { LiveRoomInfo } from '../../src/types'
import { createWsHooks } from '@oiij/web-rtc/server'
import { toNodeHandler } from 'h3/node'
import { listen } from 'listhen'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createLiveServer } from './app'

/** 轮询等待条件成立，避免依赖固定延时 */
async function waitFor<T>(probe: () => T | undefined | false, timeout = 3_000): Promise<T> {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const value = probe()
    if (value) {
      return value
    }
    await new Promise(resolve => setTimeout(resolve, 20))
  }
  throw new Error('等待条件超时')
}

describe('直播目录服务端到端', () => {
  let listener: Listener
  let httpBase: string
  let wsUrl: string
  const sockets: WebSocket[] = []

  beforeAll(async () => {
    const { app, rtc, live } = createLiveServer({ path: '/ws' })
    expect(live.size).toBe(0)
    listener = await listen(toNodeHandler(app), {
      port: 4174,
      hostname: '127.0.0.1',
      ws: { hooks: createWsHooks(rtc) },
      showURL: false,
    })
    httpBase = `http://127.0.0.1:${listener.address?.port ?? 4174}`
    wsUrl = `${httpBase.replace('http', 'ws')}/ws`
  })

  afterAll(async () => {
    for (const socket of sockets) {
      socket.close()
    }
    await listener.close()
  })

  /** 发一个 JSON 请求并返回状态码与解析后的响应体 */
  async function call(
    path: string,
    init?: { method?: string, body?: unknown },
  ): Promise<{ status: number, body: unknown, headers: Headers }> {
    const response = await fetch(`${httpBase}${path}`, {
      method: init?.method ?? 'GET',
      headers: init?.body ? { 'content-type': 'application/json' } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
    })
    const text = await response.text()
    return {
      status: response.status,
      body: text ? JSON.parse(text) : undefined,
      headers: response.headers,
    }
  }

  it('无人开播时返回空数组', async () => {
    const result = await call('/live')
    expect(result.status).toBe(200)
    expect(result.body).toEqual([])
  })

  it('开播 → 列表可见 → 心跳同步人数 → 下播后消失', async () => {
    const started = await call('/live/room-a/start', {
      method: 'POST',
      body: { host: 'h1', source: 'screen', title: '设计评审' },
    })
    expect(started.status).toBe(201)
    expect(started.body).toMatchObject({ room: 'room-a', host: 'h1', source: 'screen', viewers: 0 })

    const listed = await call('/live')
    expect((listed.body as LiveRoomInfo[]).map(room => room.room)).toEqual(['room-a'])

    const single = await call('/live/room-a')
    expect(single.status).toBe(200)
    expect(single.body).toMatchObject({ host: 'h1', title: '设计评审' })

    expect((await call('/live/room-a/heartbeat', { method: 'POST', body: { host: 'h1', viewers: 2 } })).status).toBe(204)
    expect((await call('/live/room-a')).body).toMatchObject({ viewers: 2 })

    expect((await call('/live/room-a/stop', { method: 'POST', body: { host: 'h1' } })).status).toBe(204)
    expect((await call('/live')).body).toEqual([])
    expect((await call('/live/room-a')).status).toBe(404)
  })

  it('房间被占用返回 409，非法房间号与缺字段返回 400', async () => {
    await call('/live/room-b/start', { method: 'POST', body: { host: 'h1', source: 'camera' } })
    const occupied = await call('/live/room-b/start', { method: 'POST', body: { host: 'h2', source: 'camera' } })
    expect(occupied.status).toBe(409)
    expect(String((occupied.body as { message: string }).message)).toContain('占用')

    expect((await call('/live/room b/start', { method: 'POST', body: { host: 'h1', source: 'camera' } })).status).toBe(400)
    expect((await call('/live/room-c/start', { method: 'POST', body: { host: 'h1' } })).status).toBe(400)
    expect((await call('/live/room-c/start', { method: 'POST', body: { source: 'screen' } })).status).toBe(400)
    expect((await call('/live/room-b/start', { method: 'POST', body: { host: 'h1', source: 'mic' } })).status).toBe(400)

    await call('/live/room-b/stop', { method: 'POST', body: { host: 'h1' } })
  })

  it('非主播续期或下播返回 403，房间不存在返回 410 / 404', async () => {
    await call('/live/room-c/start', { method: 'POST', body: { host: 'h1', source: 'screen' } })
    expect((await call('/live/room-c/heartbeat', { method: 'POST', body: { host: 'h2' } })).status).toBe(403)
    expect((await call('/live/room-c/stop', { method: 'POST', body: { host: 'h2' } })).status).toBe(403)
    expect((await call('/live/room-c/heartbeat', { method: 'POST', body: { host: 'h1' } })).status).toBe(204)

    expect((await call('/live/ghost/heartbeat', { method: 'POST', body: { host: 'h1' } })).status).toBe(410)
    expect((await call('/live/ghost/stop', { method: 'POST', body: { host: 'h1' } })).status).toBe(404)
    expect((await call('/live/room-c/heartbeat', { method: 'POST', body: {} })).status).toBe(400)

    await call('/live/room-c/stop', { method: 'POST', body: { host: 'h1' } })
  })

  it('目录接口带跨域头并支持 OPTIONS 预检', async () => {
    const simple = await call('/live')
    expect(simple.headers.get('access-control-allow-origin')).toBe('*')
    expect(simple.headers.get('access-control-allow-methods')).toContain('POST')

    const preflight = await fetch(`${httpBase}/live/room-d/start`, {
      method: 'OPTIONS',
      headers: {
        'origin': 'http://localhost:5173',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      },
    })
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('access-control-allow-origin')).toBe('*')
    expect(preflight.headers.get('access-control-allow-headers')).toContain('content-type')
  })

  it('信令仍然复用 web-rtc：客户端连上后收到 register', async () => {
    const socket = new WebSocket(`${wsUrl}?key=host-1`)
    sockets.push(socket)
    const messages: { type: string, payload: Record<string, unknown> }[] = []
    socket.onmessage = (event) => {
      messages.push(JSON.parse(String(event.data)) as { type: string, payload: Record<string, unknown> })
    }
    await new Promise<void>((resolve, reject) => {
      socket.onopen = () => resolve()
      socket.onerror = () => reject(new Error('信令连接失败'))
    })
    const registered = await waitFor(() => messages.find(message => message.type === 'register'))
    expect(registered.payload).toEqual({ key: 'host-1' })
  })
})
