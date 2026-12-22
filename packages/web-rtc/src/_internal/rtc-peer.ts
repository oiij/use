import type { RtcPeerStatus, RtcSignalMessage } from '../types'
import { useTimeoutFn } from '@vueuse/core'

export type PeerSessionOptions = {
  key: string
  polite: boolean
  config: RTCConfiguration
  getSelfKey: () => string | undefined
  sendSignal: (message: RtcSignalMessage) => void
  onStatus: (status: RtcPeerStatus) => void
  onChannel: (channel: RTCDataChannel) => void
  onTrack: (stream: MediaStream) => void
  onError: (error: unknown) => void
}

type PeerSession = {
  peer: RTCPeerConnection
  readonly channel: RTCDataChannel | undefined
  readonly stream: MediaStream | undefined
  createChannel: (label: string) => RTCDataChannel
  addStream: (stream: MediaStream) => void
  acceptOffer: (desc: RTCSessionDescriptionInit) => Promise<void>
  acceptAnswer: (desc: RTCSessionDescriptionInit) => Promise<void>
  addCandidate: (candidate: RTCIceCandidateInit) => Promise<void>
  close: () => void
}

const STATUS_MAP: Record<RTCPeerConnectionState, RtcPeerStatus> = {
  new: 'new',
  connecting: 'connecting',
  connected: 'connected',
  disconnected: 'disconnected',
  failed: 'failed',
  closed: 'closed',
}

/** 连接进入 disconnected 后等待多久触发 ICE 重启（毫秒） */
const ICE_RESTART_DELAY = 5_000

export function createPeerSession(options: PeerSessionOptions): PeerSession {
  const { key, polite, config, getSelfKey, sendSignal, onStatus, onChannel, onTrack, onError } = options

  const peer = new RTCPeerConnection(config)
  const pendingCandidates: RTCIceCandidateInit[] = []
  let channel: RTCDataChannel | undefined
  let stream: MediaStream | undefined
  let closed = false
  // disconnected 后延迟触发 ICE 重启，定时器交给 @vueuse/core 管理
  const { start: startIceRestartTimer, stop: stopIceRestartTimer } = useTimeoutFn(onIceRestartTimeout, ICE_RESTART_DELAY, { immediate: false })

  function onIceRestartTimeout() {
    if (!closed && peer.connectionState === 'disconnected') {
      void restartIce().catch(error => onError(error))
    }
  }

  async function restartIce() {
    if (closed || peer.signalingState !== 'stable') {
      return
    }
    peer.restartIce()
    await createOffer()
  }

  function attachChannel(target: RTCDataChannel) {
    channel = target
    target.onopen = () => onStatus(STATUS_MAP[peer.connectionState])
    target.onclose = () => onStatus(STATUS_MAP[peer.connectionState])
    onChannel(target)
  }

  async function flushCandidates() {
    for (let candidate = pendingCandidates.shift(); candidate; candidate = pendingCandidates.shift()) {
      if (closed) {
        return
      }
      await peer.addIceCandidate(candidate)
    }
  }

  async function createOffer() {
    if (closed || peer.signalingState !== 'stable') {
      return
    }
    await peer.setLocalDescription(await peer.createOffer())
    const desc = peer.localDescription
    if (desc) {
      sendSignal({ type: 'offer', payload: { key, from: getSelfKey(), desc: desc.toJSON() } })
    }
  }

  async function acceptOffer(desc: RTCSessionDescriptionInit) {
    if (closed) {
      return
    }
    if (peer.signalingState !== 'stable') {
      if (!polite) {
        return
      }
      await peer.setLocalDescription({ type: 'rollback' })
    }
    await peer.setRemoteDescription(desc)
    await flushCandidates()
    await peer.setLocalDescription(await peer.createAnswer())
    const answer = peer.localDescription
    if (answer) {
      sendSignal({ type: 'answer', payload: { key, from: getSelfKey(), desc: answer.toJSON() } })
    }
  }

  async function acceptAnswer(desc: RTCSessionDescriptionInit) {
    if (closed || peer.signalingState !== 'have-local-offer') {
      return
    }
    await peer.setRemoteDescription(desc)
    await flushCandidates()
  }

  async function addCandidate(candidate: RTCIceCandidateInit) {
    if (closed) {
      return
    }
    if (!peer.remoteDescription) {
      pendingCandidates.push(candidate)
      return
    }
    await peer.addIceCandidate(candidate)
  }

  function createChannel(label: string) {
    const created = peer.createDataChannel(label)
    attachChannel(created)
    return created
  }

  function addStream(mediaStream: MediaStream) {
    for (const track of mediaStream.getTracks()) {
      peer.addTrack(track, mediaStream)
    }
  }

  function close() {
    if (closed) {
      return
    }
    closed = true
    stopIceRestartTimer()
    channel?.close()
    for (const sender of peer.getSenders()) {
      if (sender.track) {
        peer.removeTrack(sender)
      }
    }
    peer.close()
    onStatus('closed')
  }

  peer.onconnectionstatechange = () => {
    const state = peer.connectionState
    onStatus(STATUS_MAP[state])
    if (state === 'connected') {
      stopIceRestartTimer()
      return
    }
    if (state === 'disconnected') {
      // 系统休眠或网络切换后 ICE 常停留在 disconnected 且不会自行恢复，超时后重启 ICE
      startIceRestartTimer()
      return
    }
    if (state === 'failed') {
      stopIceRestartTimer()
      onError(new Error(`peer ${key} connection failed`))
    }
  }

  peer.onicecandidate = (ev) => {
    if (!ev.candidate) {
      return
    }
    sendSignal({
      type: 'ice-candidate',
      payload: { key, from: getSelfKey(), candidate: ev.candidate.toJSON() },
    })
  }

  peer.ondatachannel = ev => attachChannel(ev.channel)

  peer.ontrack = (ev) => {
    stream = ev.streams[0] ?? new MediaStream([ev.track])
    onTrack(stream)
  }

  peer.onnegotiationneeded = () => {
    void createOffer().catch(error => onError(error))
  }

  return {
    peer,
    get channel() {
      return channel
    },
    get stream() {
      return stream
    },
    createChannel,
    addStream,
    acceptOffer,
    acceptAnswer,
    addCandidate,
    close,
  }
}
