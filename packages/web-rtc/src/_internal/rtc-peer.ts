import type { RtcEncodingConstraints, RtcPeerStatus, RtcSignalMessage, RtcStats } from '../types'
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
  /** 原地换轨：按 kind 复用已挂的 sender，不重建连接 */
  replaceStream: (stream: MediaStream) => Promise<void>
  /** 每个 kind 当前使用的 sender，未挂轨时为空 */
  getSenders: () => RTCRtpSender[]
  /** 设定上行码率上限，未协商完成时先记住，连接可用后再下发 */
  setMaxBitrate: (maxBitrate: number) => Promise<boolean>
  /** 设定这一路的编码约束（码率、降采样倍数、帧率上限），未协商完成时先记住 */
  setEncodingConstraints: (constraints: RtcEncodingConstraints) => Promise<boolean>
  /** 读取一次运行统计，码率按与上次采样的字节差算出 */
  getStats: () => Promise<RtcStats>
  /** 补挂本地轨并重新协商（连麦、回流等反向推流场景） */
  requestRenegotiation: () => Promise<void>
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
/** 需要按 kind 分别管理的媒体轨类型，屏幕共享与摄像头都是 video */
const TRACK_KINDS = ['video', 'audio'] as const
type TrackKind = typeof TRACK_KINDS[number]

/** 把轨道归一化成 video / audio，屏幕共享与麦克风都落在这两类里 */
function trackKind(track: MediaStreamTrack): TrackKind {
  return track.kind === 'audio' ? 'audio' : 'video'
}

export function createPeerSession(options: PeerSessionOptions): PeerSession {
  const { key, polite, config, getSelfKey, sendSignal, onStatus, onChannel, onTrack, onError } = options

  const peer = new RTCPeerConnection(config)
  const pendingCandidates: RTCIceCandidateInit[] = []
  /** 每个 kind 已经挂上的 sender，换轨时靠它原地 replaceTrack */
  const sendersByKind = new Map<TrackKind, RTCRtpSender[]>()
  /** 已挂过的轨道，避免同一条轨被挂两次 */
  const attachedTracks = new Set<MediaStreamTrack>()
  /** 记下还没机会下发的编码约束（码率上限、降采样、帧率上限） */
  let desiredConstraints: RtcEncodingConstraints | undefined
  /** 上一次采样的累计量，用来算实时码率与上行丢包率 */
  let lastStats: {
    at: number
    bytesSent: number
    bytesReceived: number
    framesSent: number
    framesReceived: number
  } | undefined
  let channel: RTCDataChannel | undefined
  let stream: MediaStream | undefined
  let closed = false
  /**
   * impolite 端在协商冲突时会忽略对端的 offer，
   * 该 offer 携带的 ICE 候选必须一并丢弃，否则会污染后续协商
   */
  let ignoreOffer = false
  // disconnected 后延迟触发 ICE 重启，定时器交给 @vueuse/core 管理
  const { start: startIceRestartTimer, stop: stopIceRestartTimer } = useTimeoutFn(onIceRestartTimeout, ICE_RESTART_DELAY, { immediate: false })

  /** 取某个 kind 的 sender 列表，没有时建一个空列表挂上去，方便后续 push */
  function sendersOf(kind: TrackKind): RTCRtpSender[] {
    const existing = sendersByKind.get(kind)
    if (existing) {
      return existing
    }
    const created: RTCRtpSender[] = []
    sendersByKind.set(kind, created)
    return created
  }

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
        ignoreOffer = true
        return
      }
      await peer.setLocalDescription({ type: 'rollback' })
    }
    ignoreOffer = false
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
    if (closed || ignoreOffer) {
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

  /**
   * 把本地媒体流挂到连接上
   * 已挂过的轨会被跳过，调用方可以放心重复调用（如「呼叫」与「接听」共用同一段逻辑）
   */
  function addStream(mediaStream: MediaStream) {
    for (const track of mediaStream.getTracks()) {
      if (attachedTracks.has(track)) {
        continue
      }
      const sender = peer.addTrack(track, mediaStream)
      attachedTracks.add(track)
      sendersOf(trackKind(track)).push(sender)
    }
    // 先设了码率上限、后挂轨的场景（会话创建时就传了 maxBitrate）在这里补一次
    void applyEncodingConstraints()
  }

  /**
   * 原地换轨
   *
   * 按 kind 复用已有 sender 调 `replaceTrack`，不触发重新协商，对端画面不中断；
   * 新流缺少某个 kind 时把对应 sender 置空（停推），本来没有的 kind 才走 `addTrack` 重新协商。
   * @param mediaStream 新的本地媒体流
   * @example
   * await session.replaceStream(cameraStream)
   */
  async function replaceStream(mediaStream: MediaStream): Promise<void> {
    if (closed) {
      return
    }
    for (const kind of TRACK_KINDS) {
      const next = mediaStream.getTracks().find(track => trackKind(track) === kind)
      const list = sendersByKind.get(kind) ?? []
      if (list.length === 0) {
        if (next) {
          const sender = peer.addTrack(next, mediaStream)
          attachedTracks.add(next)
          sendersByKind.set(kind, [sender])
        }
        continue
      }
      // 同一 kind 只保留第一路推流，其余同 kind 的 sender 一并停推
      const [primary, ...rest] = list
      if (primary) {
        await primary.replaceTrack(next ?? null)
      }
      for (const extra of rest) {
        await extra.replaceTrack(null)
      }
    }
    // 新流的轨也要记进去，避免之后 addStream 重复挂同一条轨
    for (const track of mediaStream.getTracks()) {
      attachedTracks.add(track)
    }
    await applyEncodingConstraints()
  }

  /**
   * 下发上行码率上限
   *
   * `getParameters().encodings` 要等到协商完成才有内容，因此未就绪时先记下来，
   * 等 `connectionstatechange` 变成 connected 或 `signalingstatechange` 回到 stable 时再补发。
   * @param maxBitrate 码率上限（bps）
   * @returns 本次是否成功写进 sender
   * @example
   * await session.setMaxBitrate(1_200_000)
   */
  async function setMaxBitrate(maxBitrate: number): Promise<boolean> {
    return setEncodingConstraints({ maxBitrate })
  }

  /**
   * 下发这一路的编码约束
   *
   * 与 `setMaxBitrate` 共用「先记下、协商就绪再补发」的机制；未传的字段保持上一次的值，
   * 因此可以先只降码率，再补降分辨率。`scaleResolutionDownBy` 与 `maxFramerate` 只对视频
   * sender 有意义，音频 sender 会跳过这两项。
   * @param constraints 编码约束，字段按需给
   * @returns 本次是否成功写进 sender
   * @example
   * // 弱网观众：降到一半分辨率、15fps、300kbps
   * await session.setEncodingConstraints({ maxBitrate: 300_000, scaleResolutionDownBy: 2, maxFramerate: 15 })
   */
  async function setEncodingConstraints(constraints: RtcEncodingConstraints): Promise<boolean> {
    const next: RtcEncodingConstraints = { ...desiredConstraints }
    if (constraints.maxBitrate !== undefined) {
      if (!Number.isFinite(constraints.maxBitrate) || constraints.maxBitrate <= 0) {
        return false
      }
      next.maxBitrate = Math.trunc(constraints.maxBitrate)
    }
    if (constraints.scaleResolutionDownBy !== undefined) {
      if (!Number.isFinite(constraints.scaleResolutionDownBy) || constraints.scaleResolutionDownBy < 1) {
        return false
      }
      next.scaleResolutionDownBy = constraints.scaleResolutionDownBy
    }
    if (constraints.maxFramerate !== undefined) {
      if (!Number.isFinite(constraints.maxFramerate) || constraints.maxFramerate <= 0) {
        return false
      }
      next.maxFramerate = constraints.maxFramerate
    }
    desiredConstraints = next
    return applyEncodingConstraints()
  }

  /** 尝试把记住的约束写进所有 sender；encodings 还没生成时返回 false，等事件再补 */
  async function applyEncodingConstraints(): Promise<boolean> {
    if (closed || !desiredConstraints) {
      return false
    }
    const constraints = desiredConstraints
    let applied = false
    for (const [kind, list] of sendersByKind.entries()) {
      for (const sender of list) {
        if (!sender.track) {
          continue
        }
        try {
          const parameters = sender.getParameters()
          if (!parameters.encodings || parameters.encodings.length === 0) {
            continue
          }
          for (const encoding of parameters.encodings) {
            if (constraints.maxBitrate !== undefined) {
              encoding.maxBitrate = constraints.maxBitrate
            }
            // 音频 sender 没有分辨率与帧率概念，写了会被浏览器拒绝整次 setParameters
            if (kind === 'video') {
              if (constraints.scaleResolutionDownBy !== undefined) {
                encoding.scaleResolutionDownBy = constraints.scaleResolutionDownBy
              }
              if (constraints.maxFramerate !== undefined) {
                encoding.maxFramerate = constraints.maxFramerate
              }
            }
          }
          await sender.setParameters(parameters)
          applied = true
        }
        catch (error) {
          // 部分浏览器在协商未完成时会拒绝 setParameters，忽略后由后续事件重试
          onError(error)
        }
      }
    }
    return applied
  }

  /**
   * 读取一次运行统计
   *
   * 码率不能直接从 `getStats()` 读，它给的是累计字节数，因此这里把上一次采样记下来，
   * 用两次采样的字节差除以时间差算出 bps；第一次采样只有累计量，码率为 `undefined`。
   * @returns 聚合后的统计对象，连接已关闭或环境不支持时为 `{}`
   * @example
   * const stats = await session.getStats()
   * console.log(stats.outboundBitrate, stats.rtt)
   */
  async function getStats(): Promise<RtcStats> {
    if (closed || typeof peer.getStats !== 'function') {
      return {}
    }
    const report = await peer.getStats()
    let bytesSent = 0
    let bytesReceived = 0
    let packetsLost = 0
    let packetsSent = 0
    let remotePacketsLost = 0
    let jitter: number | undefined
    let framesPerSecond: number | undefined
    let framesSent = 0
    let framesReceived = 0
    let frameWidth: number | undefined
    let frameHeight: number | undefined
    let selectedPairId: string | undefined
    const pairs: Array<{ id: string, rtt?: number }> = []

    report.forEach((stat) => {
      switch (stat.type) {
        case 'transport': {
          selectedPairId = (stat as RTCTransportStats).selectedCandidatePairId
          break
        }
        case 'outbound-rtp': {
          const outbound = stat as RTCOutboundRtpStreamStats & { framesPerSecond?: number, framesEncoded?: number }
          bytesSent += outbound.bytesSent ?? 0
          packetsSent += outbound.packetsSent ?? 0
          if (outbound.kind === 'video') {
            framesSent += outbound.framesEncoded ?? 0
            if (typeof outbound.framesPerSecond === 'number') {
              framesPerSecond = outbound.framesPerSecond
            }
          }
          break
        }
        case 'inbound-rtp': {
          const inbound = stat as RTCInboundRtpStreamStats & { packetsLost?: number, framesDecoded?: number }
          bytesReceived += inbound.bytesReceived ?? 0
          packetsLost += inbound.packetsLost ?? 0
          if (typeof inbound.jitter === 'number') {
            jitter = inbound.jitter
          }
          if (inbound.kind === 'video') {
            frameWidth = inbound.frameWidth
            frameHeight = inbound.frameHeight
            // 下行没有 framesPerSecond 字段，只能拿 framesDecoded 的增量折算
            framesReceived += inbound.framesDecoded ?? 0
          }
          break
        }
        case 'remote-inbound-rtp': {
          // 对端用 RTCP 回报的接收质量：上行丢了多少包只有对端知道
          const remote = stat as { packetsLost?: number }
          remotePacketsLost += remote.packetsLost ?? 0
          break
        }
        case 'candidate-pair': {
          const pair = stat as RTCIceCandidatePairStats & { responsesReceived?: number, totalRoundTripTime?: number }
          if (pair.state === 'succeeded') {
            // currentRoundTripTime 刚提名时可能缺失，退到「总往返 / 已收回包数」折算
            const responses = pair.responsesReceived ?? 0
            const rtt = typeof pair.currentRoundTripTime === 'number'
              ? pair.currentRoundTripTime
              : (typeof pair.totalRoundTripTime === 'number' && responses > 0 ? pair.totalRoundTripTime / responses : undefined)
            pairs.push({ id: pair.id, rtt })
          }
          break
        }
        default:
          break
      }
    })

    // 优先取 transport 指定的选中候选对；该对刚完成提名还没有 RTT 时，退到第一个有 RTT 的成功候选对
    const nominated = selectedPairId ? pairs.find(pair => pair.id === selectedPairId) : undefined
    const selected = (nominated && typeof nominated.rtt === 'number' ? nominated : undefined)
      ?? pairs.find(pair => typeof pair.rtt === 'number')
      ?? nominated
      ?? pairs[0]
    const now = Date.now()
    const previous = lastStats
    lastStats = { at: now, bytesSent, bytesReceived, framesSent, framesReceived }
    const elapsed = previous ? now - previous.at : 0
    const toBitrate = (delta: number) => (elapsed > 0 ? Math.max(0, Math.round((delta * 8 * 1000) / elapsed)) : undefined)
    const toFps = (delta: number) => (elapsed > 0 ? Math.max(0, Math.round((delta * 1000) / elapsed)) : undefined)
    // 上行优先用浏览器给的 framesPerSecond，没有就用 framesEncoded 增量；下行只能用 framesDecoded 增量
    const outboundFps = framesPerSecond
      ?? (previous && framesSent > 0 ? toFps(framesSent - previous.framesSent) : undefined)
    const inboundFps = previous && framesReceived > 0 ? toFps(framesReceived - previous.framesReceived) : undefined

    return {
      outboundBitrate: previous ? toBitrate(bytesSent - previous.bytesSent) : undefined,
      inboundBitrate: previous ? toBitrate(bytesReceived - previous.bytesReceived) : undefined,
      bytesSent,
      bytesReceived,
      packetsLost,
      jitter,
      rtt: selected?.rtt,
      framesPerSecond: outboundFps ?? inboundFps,
      frameWidth,
      frameHeight,
      packetsSent,
      remotePacketsLost,
    }
  }

  /**
   * 主动补一次重新协商
   *
   * `addTrack` 之后浏览器本来会触发 `negotiationneeded`，但连续加轨时可能被
   * `signalingState !== 'stable'` 的早退吞掉一次，这里补一手兜底。
   * @example
   * await session.requestRenegotiation()
   */
  async function requestRenegotiation(): Promise<void> {
    if (closed) {
      return
    }
    await createOffer()
  }

  function close() {
    if (closed) {
      return
    }
    closed = true
    ignoreOffer = true
    pendingCandidates.length = 0
    stopIceRestartTimer()
    channel?.close()
    for (const sender of peer.getSenders()) {
      if (sender.track) {
        peer.removeTrack(sender)
      }
    }
    sendersByKind.clear()
    attachedTracks.clear()
    desiredConstraints = undefined
    lastStats = undefined
    peer.close()
    onStatus('closed')
  }

  peer.onconnectionstatechange = () => {
    const state = peer.connectionState
    onStatus(STATUS_MAP[state])
    if (state === 'connected') {
      stopIceRestartTimer()
      // 协商完成后 encodings 才可用，这里补发一次码率上限
      void applyEncodingConstraints()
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

  // 协商回到 stable 才拿得到 encodings，这里补发一次码率上限
  peer.onsignalingstatechange = () => {
    if (!closed && peer.signalingState === 'stable') {
      void applyEncodingConstraints()
    }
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
    replaceStream,
    getSenders: () => [...sendersByKind.values()].flat(),
    setMaxBitrate,
    setEncodingConstraints,
    getStats,
    requestRenegotiation,
    acceptOffer,
    acceptAnswer,
    addCandidate,
    close,
  }
}
