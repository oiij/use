import { describe, expect, it, vi } from 'vitest'
import { decodeHandshake, encodeHandshake, sendHandshake, whenChannelOpen } from './join-handshake'
import { createFakeChannel } from './test-doubles'

describe('握手消息编解码', () => {
  it('join / ping / pong 往返一致', () => {
    expect(decodeHandshake(encodeHandshake({ t: 'join' }))).toEqual({ t: 'join' })
    expect(decodeHandshake(encodeHandshake({ t: 'ping' }))).toEqual({ t: 'ping' })
    expect(decodeHandshake(encodeHandshake({ t: 'pong' }))).toEqual({ t: 'pong' })
  })

  it('ready 与 end 保留字段', () => {
    expect(decodeHandshake(encodeHandshake({ t: 'ready', room: 'ab12cd', source: 'screen' })))
      .toEqual({ t: 'ready', room: 'ab12cd', source: 'screen' })
    expect(decodeHandshake(encodeHandshake({ t: 'end', reason: 'kicked' })))
      .toEqual({ t: 'end', reason: 'kicked' })
  })

  it('非法输入一律丢弃', () => {
    expect(decodeHandshake(undefined)).toBeUndefined()
    expect(decodeHandshake('')).toBeUndefined()
    expect(decodeHandshake('not-json')).toBeUndefined()
    expect(decodeHandshake(JSON.stringify({ t: 'unknown' }))).toBeUndefined()
    expect(decodeHandshake(JSON.stringify({ t: 'ready', room: 'a', source: 'mic' }))).toBeUndefined()
    expect(decodeHandshake(JSON.stringify({ t: 'ready', source: 'screen' }))).toBeUndefined()
    expect(decodeHandshake(JSON.stringify({ t: 'end', reason: 'whatever' }))).toBeUndefined()
    expect(decodeHandshake(new ArrayBuffer(8))).toBeUndefined()
  })

  it('超过 512 字节的消息丢弃', () => {
    const huge = JSON.stringify({ t: 'ready', room: 'a'.repeat(600), source: 'screen' })
    expect(huge.length).toBeGreaterThan(512)
    expect(decodeHandshake(huge)).toBeUndefined()
  })
})

describe('在数据通道上发送握手', () => {
  it('通道未 open 时返回 false 且不写出', () => {
    const channel = createFakeChannel() as unknown as RTCDataChannel & { sent: string[] }
    expect(sendHandshake(channel, { t: 'join' })).toBe(false)
    expect(channel.sent).toEqual([])
  })

  it('通道缺失时返回 false', () => {
    expect(sendHandshake(undefined, { t: 'join' })).toBe(false)
  })

  it('open 后写出 JSON', () => {
    const fake = createFakeChannel()
    fake.open()
    expect(sendHandshake(fake as unknown as RTCDataChannel, { t: 'ready', room: 'ab12cd', source: 'camera' })).toBe(true)
    expect(JSON.parse(fake.sent[0]!)).toEqual({ t: 'ready', room: 'ab12cd', source: 'camera' })
  })

  it('底层 send 抛错时吞掉并返回 false', () => {
    const fake = createFakeChannel()
    fake.open()
    fake.send = () => {
      throw new Error('通道已损坏')
    }
    expect(sendHandshake(fake as unknown as RTCDataChannel, { t: 'join' })).toBe(false)
  })
})

describe('等待数据通道就绪', () => {
  it('已 open 立即通过', async () => {
    const fake = createFakeChannel()
    fake.open()
    await expect(whenChannelOpen(fake as unknown as RTCDataChannel)).resolves.toBeUndefined()
  })

  it('open 事件触发后通过', async () => {
    const fake = createFakeChannel()
    const pending = whenChannelOpen(fake as unknown as RTCDataChannel, 200)
    fake.open()
    await expect(pending).resolves.toBeUndefined()
  })

  it('提前关闭则 reject', async () => {
    const fake = createFakeChannel()
    const pending = whenChannelOpen(fake as unknown as RTCDataChannel, 200)
    fake.close()
    await expect(pending).rejects.toThrow('关闭')
  })

  it('超时 reject，且不残留监听', async () => {
    vi.useFakeTimers()
    try {
      const fake = createFakeChannel()
      const pending = whenChannelOpen(fake as unknown as RTCDataChannel, 50)
      const assertion = expect(pending).rejects.toThrow('超时')
      await vi.advanceTimersByTimeAsync(60)
      await assertion
      expect(fake.listenerCount('open')).toBe(0)
      expect(fake.listenerCount('close')).toBe(0)
    }
    finally {
      vi.useRealTimers()
    }
  })
})
