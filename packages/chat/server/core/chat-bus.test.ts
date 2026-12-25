import type { Peer } from 'crossws'
import type { ChatMessage, ServerWireMessage } from '../../src/types'
import { describe, expect, it } from 'vitest'
import { ChatBus } from './chat-bus'

/** 构造只记录下发消息的假连接 */
function createPeer(userId: string) {
  const sent: ServerWireMessage[] = []
  const peer = {
    context: { userId },
    send(raw: string) {
      sent.push(JSON.parse(raw) as ServerWireMessage)
    },
    subscribe() {},
    unsubscribe() {},
    close() {},
  }
  return { peer: peer as unknown as Peer, sent }
}

function statusesOf(sent: ServerWireMessage[], id: string): string[] {
  return sent
    .filter((item): item is Extract<ServerWireMessage, { type: 'status' }> => item.type === 'status' && item.id === id)
    .map(item => item.status)
}

function errorsOf(sent: ServerWireMessage[]): string[] {
  return sent
    .filter((item): item is Extract<ServerWireMessage, { type: 'error' }> => item.type === 'error')
    .map(item => item.message)
}

describe('chat bus 发送状态机', () => {
  it('有其他在线订阅者时先 sent 再 delivered', async () => {
    const bus = new ChatBus()
    const alice = createPeer('alice')
    const bob = createPeer('bob')
    await bus.handleMessage(alice.peer, { type: 'subscribe', channelId: 'lobby' })
    await bus.handleMessage(bob.peer, { type: 'subscribe', channelId: 'lobby' })

    await bus.handleMessage(alice.peer, { type: 'send', id: 'm1', channelId: 'lobby', content: '你好' })

    expect(statusesOf(alice.sent, 'm1')).toEqual(['sent', 'delivered'])
    const delivered = bob.sent.find((item): item is Extract<ServerWireMessage, { type: 'message' }> => item.type === 'message')
    expect((delivered?.message as ChatMessage).content).toBe('你好')
  })

  it('只有自己在频道时停留在 sent', async () => {
    const bus = new ChatBus()
    const alice = createPeer('alice')
    await bus.handleMessage(alice.peer, { type: 'subscribe', channelId: 'lobby' })
    await bus.handleMessage(alice.peer, { type: 'send', id: 'm1', channelId: 'lobby', content: 'hi' })
    expect(statusesOf(alice.sent, 'm1')).toEqual(['sent'])
  })

  it('正文超长时回带 refId 的 error', async () => {
    const bus = new ChatBus()
    const alice = createPeer('alice')
    await bus.handleMessage(alice.peer, {
      type: 'send',
      id: 'm1',
      channelId: 'lobby',
      content: 'a'.repeat(8001),
    })
    const error = alice.sent.at(-1)
    expect(error?.type).toBe('error')
    expect((error as Extract<ServerWireMessage, { type: 'error' }>).refId).toBe('m1')
  })

  it('附件数量超过上限时拒绝', async () => {
    const bus = new ChatBus()
    const alice = createPeer('alice')
    const attachments = Array.from({ length: 11 }, (_, index) => ({
      id: `a${index}`,
      url: `https://example.com/${index}.png`,
      mimeType: 'image/png',
      size: 1,
    }))
    await bus.handleMessage(alice.peer, { type: 'send', id: 'm1', channelId: 'lobby', content: '', attachments })
    expect(errorsOf(alice.sent).at(-1)).toContain('too many attachments')
  })

  it('写操作超过每秒上限时回 error 并丢弃', async () => {
    const bus = new ChatBus()
    const alice = createPeer('alice')
    for (let index = 0; index < 20; index++) {
      await bus.handleMessage(alice.peer, { type: 'send', id: `m${index}`, channelId: 'lobby', content: `${index}` })
    }
    expect(errorsOf(alice.sent)).toHaveLength(0)

    await bus.handleMessage(alice.peer, { type: 'send', id: 'm20', channelId: 'lobby', content: '21' })
    expect(errorsOf(alice.sent)).toEqual(['rate limit exceeded'])
  })
})

describe('chat bus 授权', () => {
  it('onAuthorize 拒绝时不能订阅', async () => {
    const bus = new ChatBus({ onAuthorize: ({ action }) => action !== 'subscribe' })
    const alice = createPeer('alice')
    await bus.handleMessage(alice.peer, { type: 'subscribe', channelId: 'lobby' })
    expect(errorsOf(alice.sent)).toEqual(['subscribe forbidden'])
  })

  it('非发送者不能撤回他人消息', async () => {
    const bus = new ChatBus()
    const alice = createPeer('alice')
    const bob = createPeer('bob')
    await bus.handleMessage(alice.peer, { type: 'subscribe', channelId: 'lobby' })
    await bus.handleMessage(bob.peer, { type: 'subscribe', channelId: 'lobby' })
    await bus.handleMessage(alice.peer, { type: 'send', id: 'm1', channelId: 'lobby', content: '删除我' })

    await bus.handleMessage(bob.peer, { type: 'recall', id: 'm1', channelId: 'lobby' })
    expect(errorsOf(bob.sent)).toContain('only the sender can recall a message')
  })

  it('onAuthorize 显式返回 true 时允许代他人撤回', async () => {
    const bus = new ChatBus({ onAuthorize: ({ action }) => (action === 'recall' ? true : undefined) })
    const alice = createPeer('alice')
    const bob = createPeer('bob')
    await bus.handleMessage(alice.peer, { type: 'subscribe', channelId: 'lobby' })
    await bus.handleMessage(bob.peer, { type: 'subscribe', channelId: 'lobby' })
    await bus.handleMessage(alice.peer, { type: 'send', id: 'm1', channelId: 'lobby', content: '撤回我' })

    await bus.handleMessage(bob.peer, { type: 'recall', id: 'm1', channelId: 'lobby' })
    expect(alice.sent.some(item => item.type === 'message-updated' && item.message.recalled)).toBe(true)
  })
})

describe('chat bus 已读', () => {
  it('批量标记已读只广播一次并带上全部消息标识', async () => {
    const bus = new ChatBus()
    const alice = createPeer('alice')
    const bob = createPeer('bob')
    await bus.handleMessage(alice.peer, { type: 'subscribe', channelId: 'lobby' })
    await bus.handleMessage(bob.peer, { type: 'subscribe', channelId: 'lobby' })
    await bus.handleMessage(alice.peer, { type: 'send', id: 'm1', channelId: 'lobby', content: 'a' })
    await bus.handleMessage(alice.peer, { type: 'send', id: 'm2', channelId: 'lobby', content: 'b' })

    bob.sent.length = 0
    await bus.handleMessage(bob.peer, { type: 'read', channelId: 'lobby', messageId: 'm1' })
    await bus.handleMessage(bob.peer, { type: 'read', channelId: 'lobby', messageId: 'm2' })

    const readEvents = bob.sent.filter(item => item.type === 'read')
    expect(readEvents).toHaveLength(0)
    const aliceRead = alice.sent.filter((item): item is Extract<ServerWireMessage, { type: 'read' }> => item.type === 'read')
    // 每次 read 合并成一条广播，携带本次全部消息标识
    expect(aliceRead.flatMap(item => item.messageIds)).toEqual(['m1', 'm2'])
  })
})
