import type { RtcSignaling } from './types'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useWebRTC } from './use-web-rtc'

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
  senders: { track: unknown, stream: unknown }[] = []
  onnegotiationneeded?: () => void
  onicecandidate?: (event: unknown) => void
  ontrack?: (event: unknown) => void
  ondatachannel?: (event: unknown) => void
  onconnectionstatechange?: () => void

  constructor(public config: RTCConfiguration) {
    FakePeerConnection.instances.push(this)
  }

  addTrack(track: unknown, stream: unknown): void {
    this.senders.push({ track, stream })
  }

  getSenders(): { track: unknown }[] {
    return this.senders
  }

  removeTrack(sender: { track: unknown }): void {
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
