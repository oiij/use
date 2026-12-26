/**
 * 信令消息映射
 * 描述对端会话在信令交换过程中的消息结构，`from` 用于多对端场景下标识发送方
 * @example
 * const message: RtcSignalMap['offer'] = {
 *   payload: { key: 'peer-1', from: 'peer-2', desc: { type: 'offer', sdp: '...' } },
 * }
 */
export type RtcSignalMap = {
  /** 注册消息：信令服务器分配本端唯一标识 */
  'register': {
    payload: {
      /** 分配给客户端的唯一标识，无默认值（必填） */
      key: string
    }
  }
  /** Offer 消息：向目标对端发起连接 */
  'offer': {
    payload: {
      /** 目标对端标识，无默认值（必填） */
      key: string
      /** 发送方标识，默认为 undefined（单对端模式下可省略） */
      from?: string
      /** SDP offer 描述，无默认值（必填） */
      desc: RTCSessionDescriptionInit
    }
  }
  /** Answer 消息：响应对端的连接请求 */
  'answer': {
    payload: {
      /** 目标对端标识，无默认值（必填） */
      key: string
      /** 发送方标识，默认为 undefined */
      from?: string
      /** SDP answer 描述，无默认值（必填） */
      desc: RTCSessionDescriptionInit
    }
  }
  /** Answer-ok 消息：确认 answer 已接收，仅用于兼容旧信令服务 */
  'answer-ok': {
    payload: {
      /** 目标对端标识，无默认值（必填） */
      key: string
      /** 发送方标识，默认为 undefined */
      from?: string
    }
  }
  /** ICE candidate 消息：交换网络候选地址 */
  'ice-candidate': {
    payload: {
      /** 目标对端标识，无默认值（必填） */
      key: string
      /** 发送方标识，默认为 undefined */
      from?: string
      /** ICE 候选者信息，无默认值（必填） */
      candidate: RTCIceCandidateInit
    }
  }
  /** Bye 消息：主动结束与目标对端的会话 */
  'bye': {
    payload: {
      /** 目标对端标识，无默认值（必填） */
      key: string
      /** 发送方标识，默认为 undefined */
      from?: string
    }
  }
  /** Error 消息：服务端拒绝或无法路由时下发的错误通知 */
  'error': {
    payload: {
      /** 错误描述，无默认值（必填） */
      message: string
      /** 相关的目标对端标识，默认为 undefined */
      refKey?: string
    }
  }
  /** Ping 消息：客户端心跳探测，由信令服务器直接处理，不转发给其他对端 */
  'ping': {
    payload: Record<string, never>
  }
  /** Pong 消息：心跳响应，用于判定信令链路存活 */
  'pong': {
    payload: Record<string, never>
  }
}

/**
 * 信令消息联合类型
 * 由 {@link RtcSignalMap} 推导出的可发送消息结构
 * @example
 * const message: RtcSignalMessage = { type: 'bye', payload: { key: 'peer-1' } }
 */
export type RtcSignalMessage = {
  [K in keyof RtcSignalMap]: { type: K } & RtcSignalMap[K]
}[keyof RtcSignalMap]

/**
 * 信令通道
 * 抽象信令收发能力，默认实现基于 WebSocket，也可注入已有连接用于复用或测试
 * @example
 * const signaling: RtcSignaling = {
 *   send: message => socket.send(JSON.stringify(message)),
 *   onMessage: handler => socket.on('message', handler),
 *   close: () => socket.close(),
 * }
 */
export type RtcSignaling = {
  /** 发送一条信令消息，无默认值（必填） */
  send: (message: RtcSignalMessage) => void
  /** 订阅信令消息，返回取消订阅函数，无默认值（必填） */
  onMessage: (handler: (message: RtcSignalMessage) => void) => () => void
  /** 关闭信令通道并释放资源，无默认值（必填） */
  close: () => void
  /**
   * 建立信令连接，默认为 undefined（表示由实现方自行管理连接时机）
   * 传入 `autoConnect: false` 时，需要调用 `useWebRTC` 返回的 `connectSignaling` 手动建连
   */
  connect?: () => void
}

/**
 * 整体连接状态
 * - pending: 等待信令服务器分配标识
 * - ready: 已注册，可以发起连接
 * - connected: 至少一个对端已建立连接
 * - closed: 已调用 `destroy`
 */
export type RtcStatus = 'pending' | 'ready' | 'connected' | 'closed'

/**
 * 对端连接状态
 * - new: 初始状态
 * - connecting: 正在建立连接
 * - connected: 已连通
 * - disconnected: 连接中断
 * - failed: 连接失败
 * - closed: 已关闭
 */
export type RtcPeerStatus = 'new' | 'connecting' | 'connected' | 'disconnected' | 'failed' | 'closed'

/**
 * 单个对端连接状态
 * 由 `RTCPeerConnection.connectionState` 派生
 * @example
 * const peer: RtcPeerState = { key: 'peer-1', status: 'connected', polite: true }
 */
export type RtcPeerState = {
  /** 对端标识，无默认值（必填） */
  key: string
  /** 该对端的连接状态，默认为 'new' */
  status: RtcPeerStatus
  /** 该端是否为协商中的退让方，默认为 false */
  polite: boolean
}

/**
 * 单条连接的运行统计
 * 码率由两次采样之间的字节差算出，因此首次采样只有累计量、没有码率
 * @example
 * const stats: RtcStats = { outboundBitrate: 812000, rtt: 0.03, packetsLost: 0 }
 */
export type RtcStats = {
  /** 上行码率（bps），首次采样或对端未推流时为 undefined */
  outboundBitrate?: number
  /** 下行码率（bps），首次采样或对端未推流时为 undefined */
  inboundBitrate?: number
  /** 已发送字节数 */
  bytesSent?: number
  /** 已接收字节数 */
  bytesReceived?: number
  /** 累计丢包数（下行） */
  packetsLost?: number
  /** 抖动（秒，下行） */
  jitter?: number
  /** 往返时延 RTT（秒），取自选中的候选对 */
  rtt?: number
  /** 发送端帧率（fps） */
  framesPerSecond?: number
  /** 接收端画面宽度 */
  frameWidth?: number
  /** 接收端画面高度 */
  frameHeight?: number
  /** 已发送的 RTP 包数（上行），用于配合 `remotePacketsLost` 算上行丢包率 */
  packetsSent?: number
  /** 对端通过 RTCP 报告的丢包数（上行方向），观望者网络差时它会增长 */
  remotePacketsLost?: number
}

/**
 * 单路编码约束
 * 只影响该对端这一路的上行编码，不重新协商；未传的字段保持上一次的值
 * @example
 * const constraints: RtcEncodingConstraints = { maxBitrate: 300_000, scaleResolutionDownBy: 2, maxFramerate: 15 }
 */
export type RtcEncodingConstraints = {
  /** 上行码率上限（bps），默认为 undefined（不限制） */
  maxBitrate?: number
  /**
   * 分辨率降采样倍数（大于等于 1），默认为 undefined
   * 2 表示宽高各减半，浏览器会按这个倍数重编码这一路
   */
  scaleResolutionDownBy?: number
  /** 帧率上限（fps），默认为 undefined */
  maxFramerate?: number
}
