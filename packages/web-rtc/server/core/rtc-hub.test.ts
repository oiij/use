import type { Peer } from 'crossws'
import { describe, expect, it } from 'vitest'
import { RtcHub } from './rtc-hub'

/** 构造一个只记录下发内容的假连接，避免依赖真实 WebSocket */
function createPeer() {
  const sent: Record<string, unknown>[] = []
  const peer = {
    send(raw: string) {
      sent.push(JSON.parse(raw) as Record<string, unknown>)
    },
  }
  return { peer: peer as unknown as Peer, sent }
}

function lastType(sent: Record<string, unknown>[]): unknown {
  return sent.at(-1)?.type
}

describe('rtc hub', () => {
  it('register 沿用客户端期望的空闲标识并回发 register', () => {
    const hub = new RtcHub()
    const { peer, sent } = createPeer()
    const key = hub.register(peer, 'alice')
    expect(key).toBe('alice')
    expect(hub.keys()).toEqual(['alice'])
    expect(sent[0]).toEqual({ type: 'register', payload: { key: 'alice' } })
  })

  it('标识冲突时重新分配，不覆盖已有连接', () => {
    const hub = new RtcHub()
    const first = createPeer()
    const second = createPeer()
    hub.register(first.peer, 'alice')
    const key = hub.register(second.peer, 'alice')
    expect(key).not.toBe('alice')
    expect(hub.size).toBe(2)
  })

  it('同一连接重复注册会释放旧标识，不残留僵尸条目', () => {
    const hub = new RtcHub()
    const { peer } = createPeer()
    hub.register(peer, 'alice')
    hub.register(peer)
    expect(hub.keys()).not.toContain('alice')
    expect(hub.size).toBe(1)
  })

  it('dispatch 注入 from 并转发给目标连接', () => {
    const hub = new RtcHub()
    const alice = createPeer()
    const bob = createPeer()
    hub.register(alice.peer, 'alice')
    hub.register(bob.peer, 'bob')
    hub.dispatch(alice.peer, JSON.stringify({ type: 'offer', payload: { key: 'bob', sdp: 'x' } }))
    expect(bob.sent.at(-1)).toEqual({ type: 'offer', payload: { key: 'bob', sdp: 'x', from: 'alice' } })
  })

  it('目标不存在时回错误而不是抛异常', () => {
    const hub = new RtcHub()
    const alice = createPeer()
    hub.register(alice.peer, 'alice')
    hub.dispatch(alice.peer, JSON.stringify({ type: 'offer', payload: { key: 'nobody' } }))
    expect(lastType(alice.sent)).toBe('error')
    expect(alice.sent.at(-1)?.payload).toEqual({ message: 'target peer not found' })
  })

  it('负载上限按字节计算，中文不会被低估', () => {
    const hub = new RtcHub({ maxPayloadSize: 40 })
    const alice = createPeer()
    const bob = createPeer()
    hub.register(alice.peer, 'alice')
    hub.register(bob.peer, 'bob')
    // 中文 12 字 = 36 字节，字符数只有 12，按字符比较会漏判
    hub.dispatch(alice.peer, JSON.stringify({ type: 'offer', payload: { key: 'bob', t: '壹贰叁肆伍陆柒捌玖拾壹贰' } }))
    expect(lastType(alice.sent)).toBe('error')
    expect(alice.sent.at(-1)?.payload).toEqual({ message: 'payload too large' })
  })

  it('超过每秒信令上限时拒绝并保留正常配额', () => {
    const hub = new RtcHub({ maxMessagesPerSecond: 2 })
    const alice = createPeer()
    const bob = createPeer()
    hub.register(alice.peer, 'alice')
    hub.register(bob.peer, 'bob')
    const raw = JSON.stringify({ type: 'ice-candidate', payload: { key: 'bob' } })
    hub.dispatch(alice.peer, raw)
    hub.dispatch(alice.peer, raw)
    hub.dispatch(alice.peer, raw)
    expect(alice.sent.at(-1)?.payload).toEqual({ message: 'rate limit exceeded' })
    expect(lastType(bob.sent)).toBe('ice-candidate')
  })

  it('未配置 onConnect 时放行，返回 false 时拒绝', async () => {
    const openHub = new RtcHub()
    expect(await openHub.authenticate(new Request('http://localhost/ws'))).toBe(true)

    const closedHub = new RtcHub({ onConnect: () => false })
    expect(await closedHub.authenticate(new Request('http://localhost/ws'))).toBe(false)

    const asyncHub = new RtcHub({ onConnect: async () => true })
    expect(await asyncHub.authenticate(new Request('http://localhost/ws'))).toBe(true)
  })

  it('unregister 向其他在线连接广播 bye', () => {
    const hub = new RtcHub()
    const alice = createPeer()
    const bob = createPeer()
    hub.register(alice.peer, 'alice')
    hub.register(bob.peer, 'bob')
    hub.unregister(alice.peer)
    expect(hub.keys()).toEqual(['bob'])
    expect(bob.sent.at(-1)).toEqual({ type: 'bye', payload: { key: 'alice', from: 'alice' } })
  })
})
