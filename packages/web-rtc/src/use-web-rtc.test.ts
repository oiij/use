import type { RtcSignaling } from './types'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useWebRTC } from './use-web-rtc'

/** 单路编码参数，供码率/降采样/帧率用例断言 */
type FakeEncoding = { maxBitrate?: number, scaleResolutionDownBy?: number, maxFramerate?: number }

/**
 * 极简 `RTCRtpSender` 替身
 * 记录当前轨与编码参数，供原地换轨、码率与编码约束下发的用例断言
 */
class FakeSender {
  track: { kind: string, id?: string } | null
  encodings: FakeEncoding[]

  constructor(track: { kind: string, id?: string } | null, public stream: unknown) {
    this.track = track
    this.encodings = [{ maxBitrate: undefined }]
  }

  async replaceTrack(track: { kind: string, id?: string } | null): Promise<void> {
    this.track = track
  }

  getParameters(): { encodings: FakeEncoding[] } {
    return { encodings: this.encodings }
  }

  async setParameters(parameters: { encodings: FakeEncoding[] }): Promise<void> {
    this.encodings = parameters.encodings
  }
}

/**
 * 极简 `RTCPeerConnection` 替身
 * 只实现组合式函数真正触达的接口，用于在 Node 里验证媒体流的挂载与等待逻辑
 */
class FakePeerConnection {
  static instances: FakePeerConnection[] = []
  signalingState: RTCSignalingState = 'stable'
  connectionState: RTCPeerConnectionState = 'new'
  localDescription: { type: string, sdp: string, toJSON: () => unknown } | undefined
  remoteDescription: RTCSessionDescriptionInit | undefined
  senders: FakeSender[] = []
  onnegotiationneeded?: () => void
  onicecandidate?: (event: unknown) => void
  ontrack?: (event: unknown) => void
  ondatachannel?: (event: unknown) => void
  onconnectionstatechange?: () => void
  onsignalingstatechange?: () => void
  /** 假统计：用例直接改这些累计量，验证码率换算与聚合 */
  stats: {
    bytesSent: number
    bytesReceived: number
    packetsLost: number
    jitter: number
    rtt: number
    framesPerSecond: number | undefined
    framesEncoded: number
    framesDecoded: number
    packetsSent: number
    remotePacketsLost: number
    frameWidth: number
    frameHeight: number
  } = {
    bytesSent: 0,
    bytesReceived: 0,
    packetsLost: 0,
    jitter: 0.004,
    rtt: 0.032,
    framesPerSecond: 24,
    framesEncoded: 0,
    framesDecoded: 0,
    packetsSent: 0,
    remotePacketsLost: 0,
    frameWidth: 1280,
    frameHeight: 720,
  }

  constructor(public config: RTCConfiguration) {
    FakePeerConnection.instances.push(this)
  }

  getStats(): Promise<{ forEach: (callback: (stat: Record<string, unknown>) => void) => void }> {
    const values = this.stats
    const entries: Record<string, unknown>[] = [
      { id: 'transport-1', type: 'transport', selectedCandidatePairId: 'pair-1' },
      { id: 'pair-1', type: 'candidate-pair', state: 'succeeded', currentRoundTripTime: values.rtt },
      {
        id: 'out-1',
        type: 'outbound-rtp',
        kind: 'video',
        bytesSent: values.bytesSent,
        framesEncoded: values.framesEncoded,
        packetsSent: values.packetsSent,
        // 下行（纯收流）场景没有这个字段，用例把它置空验证增量折算
        ...(values.framesPerSecond === undefined ? {} : { framesPerSecond: values.framesPerSecond }),
      },
      { id: 'remote-in-1', type: 'remote-inbound-rtp', kind: 'video', packetsLost: values.remotePacketsLost },
      { id: 'in-1', type: 'inbound-rtp', kind: 'video', bytesReceived: values.bytesReceived, packetsLost: values.packetsLost, jitter: values.jitter, framesDecoded: values.framesDecoded, frameWidth: values.frameWidth, frameHeight: values.frameHeight },
    ]
    return Promise.resolve({
      forEach: (callback: (stat: Record<string, unknown>) => void) => entries.forEach(callback),
    })
  }

  addTrack(track: unknown, stream: unknown): FakeSender {
    const sender = new FakeSender(track as { kind: string, id?: string }, stream)
    this.senders.push(sender)
    return sender
  }

  getSenders(): FakeSender[] {
    return this.senders
  }

  removeTrack(sender: FakeSender): void {
    this.senders = this.senders.filter(item => item !== sender)
  }

  createDataChannel(label: string): { label: string, readyState: string, close: () => void, send: () => void } {
    return { label, readyState: 'connecting', close: () => {}, send: () => {} }
  }

  createOffer(): Promise<{ type: string, sdp: string }> {
    return Promise.resolve({ type: 'offer', sdp: 'fake-offer' })
  }

  createAnswer(): Promise<{ type: string, sdp: string }> {
    return Promise.resolve({ type: 'answer', sdp: 'fake-answer' })
  }

  setLocalDescription(desc: RTCSessionDescriptionInit): Promise<void> {
    this.localDescription = { ...desc, toJSON: () => desc } as FakePeerConnection['localDescription']
    this.signalingState = desc.type === 'offer' ? 'have-local-offer' : 'stable'
    return Promise.resolve()
  }

  setRemoteDescription(desc: RTCSessionDescriptionInit): Promise<void> {
    this.remoteDescription = desc
    this.signalingState = 'stable'
    return Promise.resolve()
  }

  addIceCandidate(): Promise<void> {
    return Promise.resolve()
  }

  restartIce(): void {}

  close(): void {
    this.connectionState = 'closed'
  }
}

/** 构造一条只含指定类型轨的假媒体流 */
function fakeStream(...kinds: ('audio' | 'video')[]): MediaStream {
  const tracks = kinds.map(kind => ({ kind, id: `${kind}-${Math.random()}`, stop: () => {} }))
  return { id: `stream-${Math.random()}`, getTracks: () => tracks } as unknown as MediaStream
}

/** 假信令通道：只记录发送内容，不建立网络连接 */
function fakeTransport(): RtcSignaling {
  return {
    send: () => {},
    onMessage: () => () => {},
    close: () => {},
  }
}

describe('use web rtc 媒体流', () => {
  let origin: unknown

  beforeEach(() => {
    origin = (globalThis as Record<string, unknown>).RTCPeerConnection
    ;(globalThis as Record<string, unknown>).RTCPeerConnection = FakePeerConnection
    FakePeerConnection.instances = []
  })

  afterEach(() => {
    ;(globalThis as Record<string, unknown>).RTCPeerConnection = origin
  })

  it('挂上本地轨道并等待远端流', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    const local = fakeStream('audio', 'video')

    const pending = rtc.connectStream('bob', local)
    const peer = FakePeerConnection.instances.at(-1)
    expect(peer?.senders).toHaveLength(2)

    const remote = fakeStream('audio', 'video')
    peer?.ontrack?.({ streams: [remote] })
    await expect(pending).resolves.toBe(remote)
    rtc.destroy()
  })

  it('接听时补挂本地流并立即返回已有远端流', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    const callerStream = fakeStream('audio', 'video')

    const pending = rtc.connectStream('bob', callerStream)
    const peer = FakePeerConnection.instances.at(-1)
    const remote = fakeStream('audio', 'video')
    peer?.ontrack?.({ streams: [remote] })
    await pending

    const calleeStream = fakeStream('audio')
    await expect(rtc.connectStream('bob', calleeStream)).resolves.toBe(remote)
    expect(peer?.senders).toHaveLength(3)
    rtc.destroy()
  })

  it('同一轨道重复挂载不会重复 addTrack', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    const local = fakeStream('audio', 'video')

    void rtc.connectStream('bob', local)
    const peer = FakePeerConnection.instances.at(-1)
    peer?.ontrack?.({ streams: [fakeStream('audio')] })

    await expect(rtc.connectStream('bob', local)).resolves.toBeDefined()
    expect(peer?.senders).toHaveLength(2)
    rtc.destroy()
  })

  it('关闭对端会 reject 未决的等待', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })

    const pending = rtc.connectStream('bob', fakeStream('audio'))
    rtc.close('bob')
    await expect(pending).rejects.toThrow('在收到媒体流前已关闭')
  })

  it('关闭对端前先发 bye，让对端立即知道连接已断', async () => {
    const sent: unknown[] = []
    const rtc = useWebRTC('ws://localhost:4100/ws', {
      transport: { send: message => sent.push(message), onMessage: () => () => {}, close: () => {} },
    })

    rtc.connect('bob', { label: 'chat' })
    rtc.close('bob')
    expect(sent.some(message => (message as { type?: string }).type === 'bye')).toBe(true)
    expect((sent.find(message => (message as { type?: string }).type === 'bye') as { payload?: { key?: string } }).payload?.key)
      .toBe('bob')
    rtc.destroy()
  })

  it('等待超时后 reject', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })

    const pending = rtc.connectStream('bob', fakeStream('audio'), { timeout: 10 })
    await expect(pending).rejects.toThrow('超时')
    rtc.destroy()
  })

  it('一对多：同一条本地流挂到多条连接，各自返回远端流', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    const local = fakeStream('audio', 'video')

    const pending = rtc.connectStreamAll(['bob', 'bob', '', 'carol'], local)
    const [bobPeer, carolPeer] = FakePeerConnection.instances.slice(-2)
    expect(bobPeer?.senders).toHaveLength(2)
    expect(carolPeer?.senders).toHaveLength(2)

    const bobRemote = fakeStream('audio', 'video')
    const carolRemote = fakeStream('audio', 'video')
    bobPeer?.ontrack?.({ streams: [bobRemote] })
    carolPeer?.ontrack?.({ streams: [carolRemote] })

    const { streams, failed } = await pending
    expect([...streams.keys()]).toEqual(['bob', 'carol'])
    expect(streams.get('bob')).toBe(bobRemote)
    expect(streams.get('carol')).toBe(carolRemote)
    expect(failed).toHaveLength(0)
    expect(rtc.remoteStreams.value.get('bob')).toBe(bobRemote)
    rtc.destroy()
  })

  it('一对多：单路超时只进 failed 并触发 onError，不影响其它路', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    const errors: (string | undefined)[] = []
    rtc.onError(({ key }) => errors.push(key))

    const bobRemote = fakeStream('audio')
    const pending = rtc.connectStreamAll(['bob', 'ghost'], fakeStream('audio'), { timeout: 20 })
    const [bobPeer] = FakePeerConnection.instances.slice(-2)
    bobPeer?.ontrack?.({ streams: [bobRemote] })

    const { streams, failed } = await pending
    expect(streams.get('bob')).toBe(bobRemote)
    expect(failed.map(item => item.key)).toEqual(['ghost'])
    expect(errors).toEqual(['ghost'])
    expect(rtc.remoteStreams.value.has('ghost')).toBe(false)
    rtc.destroy()
  })

  it('closeAll 关闭全部对端并清空远端流', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    const local = fakeStream('audio')

    const pending = rtc.connectStreamAll(['bob', 'carol'], local)
    const [bobPeer, carolPeer] = FakePeerConnection.instances.slice(-2)
    bobPeer?.ontrack?.({ streams: [fakeStream('audio')] })
    carolPeer?.ontrack?.({ streams: [fakeStream('audio')] })
    await pending
    expect(rtc.remoteStreams.value.size).toBe(2)

    rtc.closeAll()
    expect(rtc.peers.value).toHaveLength(0)
    expect(rtc.remoteStreams.value.size).toBe(0)
    expect(rtc.status.value).toBe('pending')
    rtc.destroy()
  })

  it('connectAll 为每个对端建数据通道', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })

    const channels = rtc.connectAll(['bob', 'carol'], { label: 'chat' })
    expect([...channels.keys()]).toEqual(['bob', 'carol'])
    expect(rtc.peers.value).toHaveLength(2)
    rtc.closeAll(['bob'])
    expect(rtc.peers.value.map(peer => peer.key)).toEqual(['carol'])
    rtc.destroy()
  })
})

describe('use web rtc 原地换轨与码率', () => {
  let origin: unknown

  beforeEach(() => {
    origin = (globalThis as Record<string, unknown>).RTCPeerConnection
    ;(globalThis as Record<string, unknown>).RTCPeerConnection = FakePeerConnection
    FakePeerConnection.instances = []
  })

  afterEach(() => {
    ;(globalThis as Record<string, unknown>).RTCPeerConnection = origin
  })

  it('换轨复用已有 sender，sender 数量不变', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    const original = fakeStream('audio', 'video')

    rtc.connectStream('bob', original).catch(() => {})
    const peer = FakePeerConnection.instances.at(-1)
    expect(peer?.senders).toHaveLength(2)

    const next = fakeStream('audio', 'video')
    await rtc.replaceStream('bob', next)

    expect(peer?.senders).toHaveLength(2)
    // 每个 sender 都换成了新流里的同 kind 轨，且没有重建连接
    const nextIds = next.getTracks().map(track => track.id).sort()
    expect(peer?.senders.map(sender => sender.track?.id).sort()).toEqual(nextIds)
    rtc.destroy()
  })

  it('新流缺少某个 kind 时把对应 sender 停推', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })

    rtc.connectStream('bob', fakeStream('audio', 'video')).catch(() => {})
    const peer = FakePeerConnection.instances.at(-1)

    await rtc.replaceStream('bob', fakeStream('video'))

    const audioSender = peer?.senders.find(sender => sender.stream && (sender.stream as MediaStream).getTracks().some(track => track.kind === 'audio'))
    expect(audioSender?.track).toBeNull()
    rtc.destroy()
  })

  it('新流多出原本没有的 kind 时会补挂 sender', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })

    rtc.connectStream('bob', fakeStream('audio')).catch(() => {})
    const peer = FakePeerConnection.instances.at(-1)
    expect(peer?.senders).toHaveLength(1)

    await rtc.replaceStream('bob', fakeStream('audio', 'video'))
    expect(peer?.senders).toHaveLength(2)
    rtc.destroy()
  })

  it('换轨到不存在的连接会抛错，批量换轨只把失败项收集起来', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    const errors: (string | undefined)[] = []
    rtc.onError(({ key }) => errors.push(key))

    await expect(rtc.replaceStream('ghost', fakeStream('video'))).rejects.toThrow('无法换轨')

    rtc.connectStreamAll(['bob'], fakeStream('video')).catch(() => {})
    const { failed } = await rtc.replaceStreamAll(['bob', 'ghost'], fakeStream('video'))
    expect(failed.map(item => item.key)).toEqual(['ghost'])
    expect(errors).toEqual(['ghost'])
    rtc.destroy()
  })

  it('maxBitrate 选项在会话创建时就写进 sender', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport(), maxBitrate: 800_000 })

    rtc.connectStream('bob', fakeStream('video')).catch(() => {})
    const peer = FakePeerConnection.instances.at(-1)
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(peer?.senders[0]?.encodings[0]?.maxBitrate).toBe(800_000)
    // 码率是 sender 参数，不能泄漏给 RTCPeerConnection 的配置
    expect((peer?.config as Record<string, unknown>).maxBitrate).toBeUndefined()
    rtc.destroy()
  })

  it('setMaxBitrate 可以只对指定对端下发', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })

    rtc.connectStreamAll(['bob', 'carol'], fakeStream('video')).catch(() => {})
    const [bobPeer, carolPeer] = FakePeerConnection.instances.slice(-2)

    await rtc.setMaxBitrate(300_000, ['bob'])

    expect(bobPeer?.senders[0]?.encodings[0]?.maxBitrate).toBe(300_000)
    expect(carolPeer?.senders[0]?.encodings[0]?.maxBitrate).toBeUndefined()
    rtc.destroy()
  })

  it('setEncodingConstraints 同时下发码率、降采样与帧率，音频 sender 不写分辨率相关字段', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })

    rtc.connectStream('bob', fakeStream('video', 'audio')).catch(() => {})
    const peer = FakePeerConnection.instances.at(-1)

    await rtc.setEncodingConstraints({ maxBitrate: 300_000, scaleResolutionDownBy: 2, maxFramerate: 15 }, ['bob'])

    const [videoSender, audioSender] = peer?.senders ?? []
    expect(videoSender?.encodings[0]).toMatchObject({ maxBitrate: 300_000, scaleResolutionDownBy: 2, maxFramerate: 15 })
    // 音频 speaker 写了 scaleResolutionDownBy 会被浏览器整次拒绝
    expect(audioSender?.encodings[0]?.maxBitrate).toBe(300_000)
    expect(audioSender?.encodings[0]?.scaleResolutionDownBy).toBeUndefined()
    expect(audioSender?.encodings[0]?.maxFramerate).toBeUndefined()
    rtc.destroy()
  })

  it('只改码率时保留上一次的降采样与帧率，非法值不落地', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })

    rtc.connectStream('bob', fakeStream('video')).catch(() => {})
    const peer = FakePeerConnection.instances.at(-1)

    await rtc.setEncodingConstraints({ maxBitrate: 1_200_000, scaleResolutionDownBy: 2, maxFramerate: 24 })
    await rtc.setEncodingConstraints({ maxBitrate: 600_000 })

    expect(peer?.senders[0]?.encodings[0]).toMatchObject({ maxBitrate: 600_000, scaleResolutionDownBy: 2, maxFramerate: 24 })

    await rtc.setEncodingConstraints({ scaleResolutionDownBy: 0.5 })
    expect(peer?.senders[0]?.encodings[0]?.scaleResolutionDownBy).toBe(2)
    rtc.destroy()
  })
})

describe('use web rtc 运行统计', () => {
  let origin: unknown

  beforeEach(() => {
    origin = (globalThis as Record<string, unknown>).RTCPeerConnection
    ;(globalThis as Record<string, unknown>).RTCPeerConnection = FakePeerConnection
    FakePeerConnection.instances = []
  })

  afterEach(() => {
    ;(globalThis as Record<string, unknown>).RTCPeerConnection = origin
  })

  it('首次采样给出累计量但没有码率，第二次采样按字节差算码率', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    rtc.connectStream('bob', fakeStream('video')).catch(() => {})
    const peer = FakePeerConnection.instances.at(-1)
    if (peer) {
      peer.stats.bytesSent = 100_000
    }

    const first = await rtc.stats('bob')
    expect(first.bytesSent).toBe(100_000)
    expect(first.outboundBitrate).toBeUndefined()
    expect(first.packetsLost).toBe(0)
    expect(first.rtt).toBeCloseTo(0.032)

    if (peer) {
      peer.stats.bytesSent = 160_000
    }
    await new Promise(resolve => setTimeout(resolve, 60))
    const second = await rtc.stats('bob')
    // 60ms 内又发了 60kB，折算下来必然是一个正数 bps
    expect(second.outboundBitrate).toBeGreaterThan(0)
    expect(second.bytesSent).toBe(160_000)
    rtc.destroy()
  })

  it('省略 key 时聚合全部会话，不存在的连接返回空对象', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    rtc.connectStreamAll(['bob', 'carol'], fakeStream('video')).catch(() => {})
    const [bobPeer, carolPeer] = FakePeerConnection.instances.slice(-2)
    if (bobPeer) {
      bobPeer.stats.bytesSent = 1_000
      bobPeer.stats.packetsLost = 2
    }
    if (carolPeer) {
      carolPeer.stats.bytesSent = 2_000
      carolPeer.stats.packetsLost = 3
    }

    const total = await rtc.stats()
    expect(total.bytesSent).toBe(3_000)
    expect(total.packetsLost).toBe(5)
    // 抖动与 RTT 取最差的一路
    expect(total.rtt).toBeCloseTo(0.032)

    await expect(rtc.stats('ghost')).resolves.toEqual({})
    rtc.destroy()
  })

  it('连接关闭后不再返回统计，避免读到已释放的 peer', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    rtc.connectStream('bob', fakeStream('video')).catch(() => {})
    rtc.close('bob')

    await expect(rtc.stats('bob')).resolves.toEqual({})
    await expect(rtc.stats()).resolves.toEqual({})
    rtc.destroy()
  })

  it('聚合时 0 是有效样本，RTT 与抖动写成 0 不能被当成缺失', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    rtc.connectStream('dave', fakeStream('video')).catch(() => {})
    const dave = FakePeerConnection.instances.at(-1)
    if (dave) {
      // 本机回环：RTT 与抖动都可能是 0
      dave.stats.rtt = 0
      dave.stats.jitter = 0
    }

    const total = await rtc.stats()
    expect(total.rtt).toBe(0)
    expect(total.jitter).toBe(0)
    rtc.destroy()
  })

  it('纯收流（下行）没有 framesPerSecond 时用 framesDecoded 增量折算帧率', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    rtc.connectStream('viewer', fakeStream('video')).catch(() => {})
    const peer = FakePeerConnection.instances.at(-1)
    if (peer) {
      // 观众侧只有下行：浏览器不给 framesPerSecond，也没有 framesEncoded
      peer.stats.framesPerSecond = undefined
      peer.stats.framesDecoded = 0
    }

    const first = await rtc.stats('viewer')
    expect(first.framesPerSecond).toBeUndefined()

    if (peer) {
      peer.stats.framesDecoded = 30
    }
    await new Promise(resolve => setTimeout(resolve, 100))
    const second = await rtc.stats('viewer')
    // 100ms 内解出 30 帧，折算约 300fps；只要求是正数，说明增量链路通了
    expect(second.framesPerSecond).toBeGreaterThan(0)
    // 分辨率仍从 inbound-rtp 读到
    expect(second.frameWidth).toBe(1280)
    rtc.destroy()
  })

  it('上行有 framesPerSecond 时优先用浏览器给的值', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    rtc.connectStream('bob', fakeStream('video')).catch(() => {})
    const peer = FakePeerConnection.instances.at(-1)
    if (peer) {
      peer.stats.framesPerSecond = 24
      peer.stats.framesEncoded = 0
    }

    const first = await rtc.stats('bob')
    expect(first.framesPerSecond).toBe(24)

    if (peer) {
      peer.stats.framesEncoded = 99
    }
    await new Promise(resolve => setTimeout(resolve, 60))
    const second = await rtc.stats('bob')
    expect(second.framesPerSecond).toBe(24)
    rtc.destroy()
  })

  it('上行发出包数与对端回报的丢包会累加，供外部算上行丢包率', async () => {
    const rtc = useWebRTC('ws://localhost:4100/ws', { transport: fakeTransport() })
    rtc.connectStreamAll(['bob', 'carol'], fakeStream('video')).catch(() => {})
    const [bobPeer, carolPeer] = FakePeerConnection.instances.slice(-2)
    if (bobPeer) {
      bobPeer.stats.packetsSent = 1_000
      bobPeer.stats.remotePacketsLost = 20
    }
    if (carolPeer) {
      carolPeer.stats.packetsSent = 500
      carolPeer.stats.remotePacketsLost = 5
    }

    const one = await rtc.stats('bob')
    expect(one.packetsSent).toBe(1_000)
    expect(one.remotePacketsLost).toBe(20)

    const total = await rtc.stats()
    expect(total.packetsSent).toBe(1_500)
    expect(total.remotePacketsLost).toBe(25)
    rtc.destroy()
  })
})
