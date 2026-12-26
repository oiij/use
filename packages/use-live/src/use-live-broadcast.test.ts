import type { FakeRtc } from './_internal/test-doubles'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeChannel, createFakeRtc, fakeStream, flush, stubCatalog } from './_internal/test-doubles'
import { useLiveBroadcast } from './use-live-broadcast'

/** 被 mock 的信令层实例，由每个用例注入 */
const mocks = vi.hoisted(() => ({ rtc: undefined as unknown as FakeRtc }))

vi.mock('@oiij/web-rtc', () => ({
  useWebRTC: () => mocks.rtc,
}))

/** 采集到的一条假媒体流，轨道的 stop 被替换成可断言的方法 */
function capturedStream(...kinds: ('audio' | 'video')[]) {
  const stream = fakeStream(...kinds)
  const stops: ReturnType<typeof vi.fn>[] = []
  for (const track of stream.getTracks()) {
    const stop = vi.fn()
    stops.push(stop)
    Object.defineProperty(track, 'stop', { value: stop, configurable: true })
  }
  return { stream, stops }
}

describe('主播侧 useLiveBroadcast', () => {
  let rtc: FakeRtc
  let screen: ReturnType<typeof capturedStream>
  let camera: ReturnType<typeof capturedStream>
  let originFetch: typeof fetch
  let originNavigator: PropertyDescriptor | undefined

  beforeEach(() => {
    rtc = createFakeRtc()
    mocks.rtc = rtc
    screen = capturedStream('audio', 'video')
    camera = capturedStream('audio', 'video')

    originFetch = globalThis.fetch
    originNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
    stubCatalog({
      '/live/room-a/start': { room: 'room-a', host: 'host-1', source: 'screen', viewers: 0, startedAt: 1 },
      '/live/room-a/heartbeat': [204, undefined],
      '/live/room-a/stop': [204, undefined],
    })
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        mediaDevices: {
          getDisplayMedia: vi.fn(() => Promise.resolve(screen.stream)),
          getUserMedia: vi.fn(() => Promise.resolve(camera.stream)),
        },
      },
    })
  })

  afterEach(() => {
    globalThis.fetch = originFetch
    if (originNavigator) {
      Object.defineProperty(globalThis, 'navigator', originNavigator)
    }
  })

  /** 起播并等到 state 变为 live */
  async function startLive(type: 'screen' | 'camera' = 'screen') {
    const live = useLiveBroadcast({
      url: 'ws://127.0.0.1:4211/ws',
      room: 'room-a',
      title: '设计评审',
      heartbeatInterval: 0,
    })
    rtc.emitReady('host-1')
    await live.start(type)
    return live
  }

  it('开播登记房间并进入 live', async () => {
    const calls: { url: string, method: string, body?: any }[] = []
    const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        method: init?.method ?? 'GET',
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      })
      return new Response(null, { status: init?.method === 'POST' ? 204 : 200 })
    })
    globalThis.fetch = fetchSpy as unknown as typeof fetch

    const live = await startLive('screen')
    expect(live.state.value).toBe('live')
    expect(live.source.value).toBe('screen')
    expect(live.room.value).toBe('room-a')
    expect(live.host.value).toBe('host-1')
    expect(calls[0]).toMatchObject({
      url: 'http://127.0.0.1:4211/live/room-a/start',
      method: 'POST',
      body: { host: 'host-1', source: 'screen', title: '设计评审' },
    })
    await live.stop()
  })

  it('等待信令注册完成后再登记', async () => {
    const live = useLiveBroadcast({ url: 'ws://127.0.0.1:4211/ws', room: 'room-a', heartbeatInterval: 0 })
    const pending = live.start('camera')
    await flush()
    expect(live.state.value).toBe('preparing')
    rtc.emitReady('host-9')
    await pending
    expect(live.host.value).toBe('host-9')
    expect(live.state.value).toBe('live')
    await live.stop()
  })

  it('环境不支持屏幕共享时降级为摄像头，并以实际来源登记', async () => {
    const fetchSpy = vi.fn(async () => new Response(null, { status: 204 }))
    globalThis.fetch = fetchSpy as unknown as typeof fetch
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { mediaDevices: { getUserMedia: vi.fn(() => Promise.resolve(camera.stream)) } },
    })

    const live = await startLive('screen')
    expect(live.source.value).toBe('camera')
    expect(JSON.parse(String((fetchSpy.mock.calls[0] as any)[1].body)).source).toBe('camera')
    await live.stop()
  })

  it('观众 join 后推流并收到 ready，人数同步', async () => {
    const live = await startLive()
    const joined: string[] = []
    live.onViewerJoin(({ key }) => joined.push(key))

    const channel = createFakeChannel()
    rtc.emitChannel('v1', channel)
    channel.open()
    channel.emit(JSON.stringify({ t: 'join' }))
    await flush()

    // 单向推流：主播用 connect(key, { stream }) 挂流，不等观众回传媒体
    expect(rtc.pushed.get('v1')).toEqual([screen.stream])
    expect(JSON.parse(channel.sent[0]!)).toEqual({ t: 'ready', room: 'room-a', source: 'screen' })
    expect(live.viewers.value.map(viewer => viewer.key)).toEqual(['v1'])
    expect(joined).toEqual(['v1'])
    await live.stop()
  })

  it('观众上限生效：超出后回 end full 并断开', async () => {
    const live = useLiveBroadcast({
      url: 'ws://127.0.0.1:4211/ws',
      room: 'room-a',
      maxViewers: 1,
      heartbeatInterval: 0,
    })
    rtc.emitReady('host-1')
    await live.start('camera')

    const first = createFakeChannel()
    rtc.emitChannel('v1', first)
    first.open()
    first.emit(JSON.stringify({ t: 'join' }))
    await flush()

    const second = createFakeChannel()
    rtc.emitChannel('v2', second)
    second.open()
    second.emit(JSON.stringify({ t: 'join' }))
    await flush()

    expect(JSON.parse(second.sent.at(-1)!)).toEqual({ t: 'end', reason: 'full' })
    expect(rtc.closed).toContain('v2')
    expect(live.viewers.value.map(viewer => viewer.key)).toEqual(['v1'])
    expect(live.error.value).toContain('上限')
    await live.stop()
  })

  it('踢人：观众收到 end kicked，人数回落', async () => {
    const live = await startLive()
    const channel = createFakeChannel()
    rtc.emitChannel('v1', channel)
    channel.open()
    channel.emit(JSON.stringify({ t: 'join' }))
    await flush()

    live.kick('v1')
    expect(JSON.parse(channel.sent.at(-1)!)).toEqual({ t: 'end', reason: 'kicked' })
    expect(rtc.closed).toContain('v1')
    expect(live.viewers.value).toEqual([])
    await live.stop()
  })

  it('握手只走观众自己建的通道，主播推流新建的通道不参与', async () => {
    const live = await startLive()
    const joinChannel = createFakeChannel()
    rtc.emitChannel('v1', joinChannel)
    joinChannel.open()
    joinChannel.emit(JSON.stringify({ t: 'join' }))
    await flush()

    // 主播推流时会再建一条通道，web-rtc 也会把它报进来；握手不能跟着它走
    const pushChannel = createFakeChannel()
    rtc.emitChannel('v1', pushChannel)
    await flush()

    live.kick('v1')
    expect(JSON.parse(joinChannel.sent.at(-1)!)).toEqual({ t: 'end', reason: 'kicked' })
    expect(pushChannel.sent).toEqual([])
    await live.stop()
  })

  it('下播：通知观众、停止采集、注销房间', async () => {
    const calls: { url: string, method: string }[] = []
    const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), method: init?.method ?? 'GET' })
      return new Response(null, { status: 204 })
    })
    globalThis.fetch = fetchSpy as unknown as typeof fetch

    const live = await startLive()
    const channel = createFakeChannel()
    rtc.emitChannel('v1', channel)
    channel.open()
    channel.emit(JSON.stringify({ t: 'join' }))
    await flush()

    await live.stop()
    expect(JSON.parse(channel.sent.at(-1)!)).toEqual({ t: 'end', reason: 'host-stop' })
    expect(calls.at(-1)).toMatchObject({ url: 'http://127.0.0.1:4211/live/room-a/stop', method: 'POST' })
    expect(live.state.value).toBe('idle')
    expect(live.viewers.value).toEqual([])
    expect(live.source.value).toBeUndefined()
    expect(screen.stops.every(stop => stop.mock.calls.length === 1)).toBe(true)
  })

  it('重复开播与未开播下播都不会重复动作', async () => {
    const live = await startLive()
    await live.start('camera')
    expect(live.state.value).toBe('live')
    await live.stop()
    await live.stop()
    expect(live.state.value).toBe('idle')
  })

  it('采集失败进入 error 并抛出，不残留状态', async () => {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {},
    })
    const live = useLiveBroadcast({ url: 'ws://127.0.0.1:4211/ws', room: 'room-a', heartbeatInterval: 0 })
    rtc.emitReady('host-1')
    await expect(live.start('screen')).rejects.toThrow('不支持媒体采集')
    expect(live.state.value).toBe('error')
    expect(live.error.value).toContain('不支持媒体采集')
  })

  it('房间被占用时开播失败', async () => {
    globalThis.fetch = (async () => new Response('房间已被其他主播占用', { status: 409 })) as typeof fetch
    const live = useLiveBroadcast({ url: 'ws://127.0.0.1:4211/ws', room: 'room-a', heartbeatInterval: 0 })
    rtc.emitReady('host-1')
    await expect(live.start('screen')).rejects.toThrow('占用')
    expect(live.state.value).toBe('error')
  })

  it('切换来源：断开旧连接，观众重连后收到新画面', async () => {
    const live = await startLive('screen')
    const channel = createFakeChannel()
    rtc.emitChannel('v1', channel)
    channel.open()
    channel.emit(JSON.stringify({ t: 'join' }))
    await flush()
    expect(rtc.pushed.get('v1')).toEqual([screen.stream])

    await live.switchSource('camera')

    expect(live.source.value).toBe('camera')
    expect(rtc.closed).toContain('v1')
    expect(screen.stops.every(stop => stop.mock.calls.length === 1)).toBe(true)

    // 观众侧自动重连：重新建通道再发 join，主播按新画面重新推流
    const rejoin = createFakeChannel()
    rtc.emitChannel('v1', rejoin)
    rejoin.open()
    rejoin.emit(JSON.stringify({ t: 'join' }))
    await flush()

    expect(rtc.pushed.get('v1')).toEqual([screen.stream, camera.stream])
    expect(JSON.parse(rejoin.sent.at(-1)!)).toEqual({ t: 'ready', room: 'room-a', source: 'camera' })
    expect(live.viewers.value.map(viewer => viewer.key)).toEqual(['v1'])
    await live.stop()
  })

  it('环境不支持 WebRTC 时受理观众会报错且不占位', async () => {
    const live = await startLive()
    const connect = vi.spyOn(rtc, 'connect').mockReturnValue(undefined)
    const channel = createFakeChannel()
    rtc.emitChannel('v1', channel)
    channel.open()
    channel.emit(JSON.stringify({ t: 'join' }))
    await flush()

    expect(live.error.value).toContain('不支持 WebRTC')
    expect(live.viewers.value).toEqual([])
    connect.mockRestore()
    await live.stop()
  })

  it('画质预设决定采集参数', async () => {
    const live = useLiveBroadcast({
      url: 'ws://127.0.0.1:4211/ws',
      room: 'room-a',
      quality: 'low',
      heartbeatInterval: 0,
    })
    rtc.emitReady('host-1')
    await live.start('camera')
    const options = (navigator.mediaDevices.getUserMedia as ReturnType<typeof vi.fn>).mock.calls[0]![0]
    expect(options.video).toEqual({ width: { max: 640 }, height: { max: 360 }, frameRate: { max: 15 } })
    await live.stop()
  })
})
