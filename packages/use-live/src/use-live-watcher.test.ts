import type { FakeRtc } from './_internal/test-doubles'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeRtc, flush, stubCatalog } from './_internal/test-doubles'
import { useLiveWatcher } from './use-live-watcher'

/** 被 mock 的信令层实例，由每个用例注入 */
const mocks = vi.hoisted(() => ({ rtc: undefined as unknown as FakeRtc }))

vi.mock('@oiij/web-rtc', () => ({
  useWebRTC: () => mocks.rtc,
}))

/** 一条在播房间的样例数据 */
const roomInfo = {
  room: 'room-a',
  host: 'host-1',
  source: 'screen' as const,
  title: '设计评审',
  viewers: 1,
  startedAt: 1,
}

describe('观众侧 useLiveWatcher', () => {
  let rtc: FakeRtc
  let originFetch: typeof fetch

  beforeEach(() => {
    rtc = createFakeRtc()
    mocks.rtc = rtc
    originFetch = globalThis.fetch
    stubCatalog({
      '/live': [roomInfo],
      '/live/room-a': roomInfo,
    })
  })

  afterEach(() => {
    globalThis.fetch = originFetch
    vi.useRealTimers()
  })

  /** 建一个观众实例，使用短超时便于验证失败分支 */
  function createWatcher(options: { joinTimeout?: number } = {}) {
    const live = useLiveWatcher({
      url: 'ws://127.0.0.1:4211/ws',
      joinTimeout: options.joinTimeout ?? 200,
    })
    // 信令注册完成后才会建通道，真实环境里这一步先于用户点「进入」
    rtc.emitReady('viewer-1')
    return live
  }

  it('refresh 拉取房间目录', async () => {
    const live = createWatcher()
    await expect(live.refresh()).resolves.toEqual([roomInfo])
    expect(live.rooms.value).toEqual([roomInfo])
    expect(live.state.value).toBe('idle')
  })

  it('refresh 失败时记录错误但不清空已有列表', async () => {
    const live = createWatcher()
    await live.refresh()
    globalThis.fetch = (async () => {
      throw new TypeError('Failed to fetch')
    }) as typeof fetch
    await expect(live.refresh()).resolves.toEqual([roomInfo])
    expect(live.error.value).toContain('目录服务不可达')
  })

  it('信令未就绪时先等注册完成，再建通道', async () => {
    // 不预先 emitReady：注册前建通道会让 offer 丢掉 from，通道一直等到超时
    const live = useLiveWatcher({ url: 'ws://127.0.0.1:4211/ws', joinTimeout: 200 })
    const pending = live.watch('room-a')
    await flush(5)
    expect(rtc.channels.size).toBe(0)

    rtc.emitReady('viewer-1')
    await flush()
    const channel = rtc.channels.get('host-1')!
    channel.open()
    await flush(5)
    expect(channel.sent.map(item => JSON.parse(item))).toEqual([{ t: 'join' }])
    const stream = rtc.emitTrack('host-1')
    await expect(pending).resolves.toBe(stream)
  })

  it('watch：建通道 → 发 join → 收到画面后进入 watching', async () => {
    const live = createWatcher()
    const pending = live.watch('room-a')
    await flush()
    expect(live.state.value).toBe('joining')

    const channel = rtc.channels.get('host-1')!
    channel.open()
    await flush(5)
    expect(channel.sent.map(item => JSON.parse(item))).toEqual([{ t: 'join' }])

    const stream = rtc.emitTrack('host-1')
    await expect(pending).resolves.toBe(stream)
    expect(live.state.value).toBe('watching')
    expect(live.room.value).toBe('room-a')
    expect(live.host.value).toBe('host-1')
    expect(live.source.value).toBe('screen')
    expect(live.title.value).toBe('设计评审')
    expect(live.stream.value).toBe(stream)
  })

  it('watch 幂等：同一房间再次调用直接返回已有画面', async () => {
    const live = createWatcher()
    const pending = live.watch('room-a')
    await flush()
    rtc.channels.get('host-1')!.open()
    await flush(5)
    const stream = rtc.emitTrack('host-1')
    await pending

    await expect(live.watch('room-a')).resolves.toBe(stream)
  })

  it('收到 end 消息后进入 ended 并带原因', async () => {
    const live = createWatcher()
    const reasons: string[] = []
    live.onEnded(({ reason }) => reasons.push(reason))

    const pending = live.watch('room-a')
    await flush()
    const channel = rtc.channels.get('host-1')!
    channel.open()
    await flush(5)
    rtc.emitTrack('host-1')
    await pending

    channel.emit(JSON.stringify({ t: 'end', reason: 'kicked' }))
    expect(live.state.value).toBe('ended')
    expect(live.stream.value).toBeUndefined()
    expect(reasons).toEqual(['kicked'])
  })

  it('通道上的 ping 会被回 pong，未知消息忽略', async () => {
    const live = createWatcher()
    const pending = live.watch('room-a')
    await flush()
    const channel = rtc.channels.get('host-1')!
    channel.open()
    await flush(5)
    rtc.emitTrack('host-1')
    await pending

    channel.emit(JSON.stringify({ t: 'ping' }))
    channel.emit('乱码')
    channel.emit(JSON.stringify({ t: 'whatever' }))
    expect(channel.sent.map(item => JSON.parse(item))).toEqual([{ t: 'join' }, { t: 'pong' }])
  })

  it('房间不存在时报错并回到 error', async () => {
    globalThis.fetch = (async () => new Response('房间 ghost 未开播', { status: 404 })) as typeof fetch
    const live = createWatcher()
    await expect(live.watch('ghost')).rejects.toThrow('未开播')
    expect(live.state.value).toBe('error')
    expect(live.error.value).toContain('未开播')
  })

  it('等不到画面时超时失败', async () => {
    vi.useFakeTimers()
    const live = createWatcher({ joinTimeout: 100 })
    const pending = live.watch('room-a')
    const assertion = expect(pending).rejects.toThrow('超时')

    await vi.advanceTimersByTimeAsync(20)
    rtc.channels.get('host-1')!.open()
    await vi.advanceTimersByTimeAsync(150)
    await assertion
    expect(live.state.value).toBe('error')
    expect(rtc.closed).toContain('host-1')
  })

  it('leave 释放连接并回到 idle', async () => {
    const live = createWatcher()
    const pending = live.watch('room-a')
    await flush()
    rtc.channels.get('host-1')!.open()
    await flush(5)
    rtc.emitTrack('host-1')
    await pending

    live.leave()
    expect(live.state.value).toBe('idle')
    expect(live.stream.value).toBeUndefined()
    expect(live.room.value).toBeUndefined()
    expect(live.host.value).toBeUndefined()
    expect(rtc.closed).toContain('host-1')
  })

  it('主播掉线后自动重连并拿到新画面', async () => {
    vi.useFakeTimers()
    const live = createWatcher()
    const pending = live.watch('room-a')
    await vi.advanceTimersByTimeAsync(20)
    rtc.channels.get('host-1')!.open()
    await vi.advanceTimersByTimeAsync(20)
    rtc.emitTrack('host-1')
    await pending
    expect(live.state.value).toBe('watching')

    rtc.emitState('host-1', 'closed')
    await vi.advanceTimersByTimeAsync(600)
    const rejoinChannel = rtc.channels.get('host-1')!
    expect(rejoinChannel.closed).toBe(false)
    rejoinChannel.open()
    await vi.advanceTimersByTimeAsync(20)
    expect(rejoinChannel.sent.map(item => JSON.parse(item))).toEqual([{ t: 'join' }])

    const next = rtc.emitTrack('host-1')
    await vi.advanceTimersByTimeAsync(20)
    expect(live.state.value).toBe('watching')
    expect(live.stream.value).toBe(next)
  })

  it('被踢时断开信号先到，也不会在等待重连期间又连回去', async () => {
    vi.useFakeTimers()
    const live = createWatcher()
    const reasons: string[] = []
    live.onEnded(({ reason }) => reasons.push(reason))

    const pending = live.watch('room-a')
    await vi.advanceTimersByTimeAsync(20)
    const channel = rtc.channels.get('host-1')!
    channel.open()
    await vi.advanceTimersByTimeAsync(20)
    rtc.emitTrack('host-1')
    await pending

    // 断开信号（bye）先到，进入 500ms 的退避等待
    rtc.emitState('host-1', 'closed')
    // 退避期间收到主播的 end kicked
    channel.emit(JSON.stringify({ t: 'end', reason: 'kicked' }))
    expect(live.state.value).toBe('ended')

    await vi.advanceTimersByTimeAsync(1_000)
    expect(live.state.value).toBe('ended')
    expect(reasons).toEqual(['kicked'])
    // 没有再新建通道去重新 join
    expect(rtc.channels.size).toBe(0)
  })

  it('一次断开会收到通道关闭与连接关闭两个事件，只排一次重连', async () => {
    vi.useFakeTimers()
    const live = createWatcher()
    const pending = live.watch('room-a')
    await vi.advanceTimersByTimeAsync(20)
    rtc.channels.get('host-1')!.open()
    await vi.advanceTimersByTimeAsync(20)
    rtc.emitTrack('host-1')
    await pending

    // 真实环境里 close + bye 会先后触发 closed 与 failed，退避只能算一次
    rtc.emitState('host-1', 'closed')
    rtc.emitState('host-1', 'failed')
    await vi.advanceTimersByTimeAsync(600)
    const rejoinChannel = rtc.channels.get('host-1')!
    expect(rejoinChannel.sent).toEqual([])
    rejoinChannel.open()
    await vi.advanceTimersByTimeAsync(20)
    expect(rejoinChannel.sent.map(item => JSON.parse(item))).toEqual([{ t: 'join' }])

    const next = rtc.emitTrack('host-1')
    await vi.advanceTimersByTimeAsync(20)
    expect(live.state.value).toBe('watching')
    expect(live.stream.value).toBe(next)
  })

  it('还没等到画面就被拒绝（满员）时立刻失败，不等画面超时', async () => {
    const live = createWatcher({ joinTimeout: 5_000 })
    const reasons: string[] = []
    live.onEnded(({ reason }) => reasons.push(reason))

    const pending = live.watch('room-a')
    const assertion = expect(pending).rejects.toThrow('房间已满')
    await flush()
    const channel = rtc.channels.get('host-1')!
    channel.open()
    await flush(5)
    channel.emit(JSON.stringify({ t: 'end', reason: 'full' }))

    await assertion
    expect(live.state.value).toBe('ended')
    expect(reasons).toEqual(['full'])
    expect(live.error.value).toBeUndefined()
  })

  it('等待画面时主动离开会立刻结束等待', async () => {
    const live = createWatcher({ joinTimeout: 5_000 })
    const pending = live.watch('room-a')
    const assertion = expect(pending).rejects.toThrow('已离开房间')
    await flush()
    rtc.channels.get('host-1')!.open()
    await flush(5)

    live.leave()
    await assertion
    expect(live.state.value).toBe('idle')
    expect(live.error.value).toBeUndefined()
  })

  it('主播掉线且房间已结束时不重连，直接 ended', async () => {
    vi.useFakeTimers()
    const live = createWatcher()
    const reasons: string[] = []
    live.onEnded(({ reason }) => reasons.push(reason))

    const pending = live.watch('room-a')
    await vi.advanceTimersByTimeAsync(20)
    rtc.channels.get('host-1')!.open()
    await vi.advanceTimersByTimeAsync(20)
    rtc.emitTrack('host-1')
    await pending

    globalThis.fetch = (async () => new Response('房间未开播', { status: 404 })) as typeof fetch
    rtc.emitState('host-1', 'closed')
    await vi.advanceTimersByTimeAsync(600)

    expect(live.state.value).toBe('ended')
    expect(reasons).toEqual(['host-stop'])
  })
})
