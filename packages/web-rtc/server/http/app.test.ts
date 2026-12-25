import type { Listener } from 'listhen'
import { toNodeHandler } from 'h3/node'
import { listen } from 'listhen'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createRtcServer } from './app'
import { createWsHooks } from './ws'

type Received = { type: string, payload: Record<string, unknown> }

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

describe('rtc 信令服务端到端', () => {
  let listener: Listener
  let httpBase: string
  let wsUrl: string
  const sockets: WebSocket[] = []

  beforeAll(async () => {
    const { app, hub } = createRtcServer({ path: '/ws' })
    listener = await listen(toNodeHandler(app), {
      port: 4173,
      hostname: '127.0.0.1',
      ws: { hooks: createWsHooks(hub) },
      showURL: false,
    })
    httpBase = `http://127.0.0.1:${listener.address?.port ?? 4173}`
    wsUrl = `${httpBase.replace('http', 'ws')}/ws`
  })

  afterAll(async () => {
    for (const socket of sockets) {
      socket.close()
    }
    await listener.close()
  })

  /** 建立一条连接并记录收到的全部信令 */
  async function connect(key: string): Promise<{ messages: Received[], socket: WebSocket }> {
    const socket = new WebSocket(`${wsUrl}?key=${key}`)
    const messages: Received[] = []
    socket.onmessage = (event) => {
      messages.push(JSON.parse(String(event.data)) as Received)
    }
    sockets.push(socket)
    await new Promise<void>((resolve, reject) => {
      socket.onopen = () => resolve()
      socket.onerror = () => reject(new Error('信令连接失败'))
    })
    await waitFor(() => messages.find(message => message.type === 'register'))
    return { messages, socket }
  }

  it('注册后出现在 /peers 与 /health 中', async () => {
    const alice = await connect('alice')
    expect(alice.messages[0]).toEqual({ type: 'register', payload: { key: 'alice' } })

    const peers = await (await fetch(`${httpBase}/peers`)).json() as string[]
    expect(peers).toContain('alice')
    const health = await (await fetch(`${httpBase}/health`)).json() as { ok: boolean, peers: number }
    expect(health.ok).toBe(true)
    expect(health.peers).toBe(peers.length)
  })

  it('offer 转发给目标并注入 from', async () => {
    const alice = await connect('alice-offer')
    const bob = await connect('bob-offer')

    alice.socket.send(JSON.stringify({ type: 'offer', payload: { key: 'bob-offer', desc: { type: 'offer', sdp: 'sdp' } } }))
    const forwarded = await waitFor(() => bob.messages.find(message => message.type === 'offer'))
    expect(forwarded.payload.from).toBe('alice-offer')
    expect(payloadKeys(forwarded)).toEqual(['desc', 'from', 'key'])

    alice.socket.send(JSON.stringify({ type: 'offer', payload: { key: 'nobody', desc: { type: 'offer', sdp: 'sdp' } } }))
    const error = await waitFor(() => alice.messages.find(message => message.type === 'error'))
    expect(error.payload.message).toBe('target peer not found')
  })

  it('查询接口返回跨域头，示例页才能直接 fetch', async () => {
    const origin = 'http://localhost:5173'
    for (const endpoint of ['/peers', '/health', '/']) {
      const response = await fetch(`${httpBase}${endpoint}`, { headers: { origin } })
      expect(response.status).toBe(200)
      expect(response.headers.get('access-control-allow-origin')).toBe('*')
    }

    const preflight = await fetch(`${httpBase}/peers`, {
      method: 'OPTIONS',
      headers: { origin, 'access-control-request-method': 'GET' },
    })
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('access-control-allow-origin')).toBe('*')
  })

  it('连接断开时向其他客户端广播 bye', async () => {
    const watcher = await connect('watcher')
    const leaving = await connect('leaving')

    leaving.socket.close()
    const bye = await waitFor(() => watcher.messages.find(message => message.type === 'bye'))
    expect(bye.payload.key).toBe('leaving')

    const peers = await (await fetch(`${httpBase}/peers`)).json() as string[]
    expect(peers).not.toContain('leaving')
  })
})

/** 取出转发消息负载中的字段名，用于断言没有混入多余字段 */
function payloadKeys(message: Received): string[] {
  return Object.keys(message.payload).sort()
}
