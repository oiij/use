import type { Listener } from 'listhen'
import { toNodeHandler } from 'h3/node'
import { listen } from 'listhen'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createChatServer, createWsHooks, MemoryStorage } from '../server/index'
import { useChat } from './use-chat'

/** 轮询等待条件成立，避免依赖固定延时 */
async function waitFor<T>(probe: () => T | undefined | false, timeout = 5_000): Promise<T> {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const value = probe()
    if (value) {
      return value
    }
    await new Promise(resolve => setTimeout(resolve, 25))
  }
  throw new Error('等待条件超时')
}

describe('use chat 上线与断开', () => {
  let listener: Listener
  let baseUrl: string

  beforeAll(async () => {
    const { app, bus } = createChatServer({ storage: new MemoryStorage() })
    listener = await listen(toNodeHandler(app), {
      port: 4176,
      hostname: '127.0.0.1',
      ws: { hooks: createWsHooks(bus) },
      showURL: false,
    })
    baseUrl = `http://127.0.0.1:${listener.address?.port ?? 4176}`
  })

  afterAll(async () => {
    await listener.close()
  })

  function createClient(userId: string) {
    return useChat({
      baseUrl,
      userId,
      channels: [{ id: 'lobby', name: '大厅' }],
    })
  }

  it('断开后重新上线，对端能再次看到该用户', async () => {
    const alice = createClient('alice')
    const bob = createClient('bob')
    try {
      await waitFor(() => alice.activeRoom.value?.members.length === 2)
      await waitFor(() => bob.activeRoom.value?.members.length === 2)

      alice.disconnect()
      expect(alice.connected.value).toBe(false)
      // 断开后服务端广播 presence，对端列表里不再有 alice
      await waitFor(() => bob.activeRoom.value?.members.length === 1)
      expect(bob.activeRoom.value?.members.map(user => user.id)).toEqual(['bob'])

      // 重新上线：重连后自动重新订阅并上报在线状态
      alice.connect()
      await waitFor(() => alice.connected.value)
      await waitFor(() => bob.activeRoom.value?.members.length === 2)
      expect(bob.activeRoom.value?.members.map(user => user.id).sort()).toEqual(['alice', 'bob'])
    }
    finally {
      alice.disconnect()
      bob.disconnect()
    }
  })

  it('已连接时重复调用 connect 不会建立第二条连接', async () => {
    const alice = createClient('alice-dup')
    const bob = createClient('bob-dup')
    try {
      await waitFor(() => bob.activeRoom.value?.members.length === 2)
      alice.connect()
      alice.connect()
      await new Promise(resolve => setTimeout(resolve, 200))
      expect(alice.connected.value).toBe(true)
      expect(bob.activeRoom.value?.members.map(user => user.id).sort()).toEqual(['alice-dup', 'bob-dup'])
    }
    finally {
      alice.disconnect()
      bob.disconnect()
    }
  })

  it('断开后本地在线列表立即清空，重新上线再由 presence 填充', async () => {
    const alice = createClient('alice-clear')
    const bob = createClient('bob-clear')
    try {
      await waitFor(() => alice.activeRoom.value?.members.length === 2)

      alice.disconnect()
      expect(alice.connected.value).toBe(false)
      // 断开瞬间就要清空，不能继续显示「已离线但仍在线」
      expect(alice.activeRoom.value?.members).toEqual([])

      alice.connect()
      await waitFor(() => alice.activeRoom.value?.members.length === 2)
    }
    finally {
      alice.disconnect()
      bob.disconnect()
    }
  })

  it('离线时改可用状态，上线后对端能看到最新状态', async () => {
    const alice = createClient('alice-busy')
    const bob = createClient('bob-busy')
    try {
      await waitFor(() => bob.activeRoom.value?.members.length === 2)

      alice.disconnect()
      await waitFor(() => bob.activeRoom.value?.members.length === 1)
      alice.setAvailability('busy', '会议中')
      alice.connect()

      const member = await waitFor(() => bob.activeRoom.value?.members.find(user => user.id === 'alice-busy' && user.availability === 'busy'))
      expect(member.statusText).toBe('会议中')
    }
    finally {
      alice.disconnect()
      bob.disconnect()
    }
  })
})
