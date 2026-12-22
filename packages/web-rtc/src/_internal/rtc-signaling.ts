import type { MaybeRefOrGetter } from 'vue'
import type { RtcSignaling, RtcSignalMessage } from '../types'
import { useEventListener, useIntervalFn, useTimeoutFn } from '@vueuse/core'
import { isRef, ref, toValue, watch } from 'vue'

const SIGNAL_TYPES = new Set<string>([
  'register',
  'offer',
  'answer',
  'answer-ok',
  'ice-candidate',
  'bye',
  'error',
  'pong',
])

const RECONNECT_BASE_DELAY = 1_000
const RECONNECT_MAX_DELAY = 30_000
const RECONNECT_JITTER = 300
const DEFAULT_HEARTBEAT_INTERVAL = 25_000
const DEFAULT_HEARTBEAT_TIMEOUT = 8_000
/** 定时器跨越度超过该值（毫秒）判定为浏览器被挂起 */
const WAKE_GAP = 10_000
/** 页面隐藏时长超过该值（毫秒）时，恢复可见后主动重建连接 */
const WAKE_HIDDEN_GAP = 60_000
/** 唤醒重连最小间隔（毫秒），避免多个信号重复重连 */
const WAKE_THROTTLE = 1_000
/** 挂起检测轮询间隔（毫秒） */
const TICK_INTERVAL = 1_000

export type WebSocketSignalingOptions = {
  /** WebSocket 子协议列表，默认为 undefined */
  protocols?: string[]
  /** 是否手动连接，默认为 false */
  manual?: boolean
  /** 断线后是否自动重连，默认为 true */
  reconnect?: boolean
  /** 心跳间隔（毫秒），默认为 25000，传 0 关闭心跳 */
  heartbeatInterval?: number
  /** 存活超时（毫秒），默认为 8000，期间收到任意信令即视为存活 */
  heartbeatTimeout?: number
  /** 读取当前本端标识，重连时通过 query 复用，避免标识变化 */
  key?: () => string | undefined
}

export function createWebSocketSignaling(
  url: MaybeRefOrGetter<string | URL>,
  options: WebSocketSignalingOptions = {},
): RtcSignaling {
  const listeners = new Set<(message: RtcSignalMessage) => void>()
  const reconnect = options.reconnect ?? true
  const heartbeatInterval = options.heartbeatInterval ?? DEFAULT_HEARTBEAT_INTERVAL
  const heartbeatTimeout = options.heartbeatTimeout ?? DEFAULT_HEARTBEAT_TIMEOUT
  const browser = typeof window !== 'undefined' && typeof document !== 'undefined'

  let socket: WebSocket | undefined
  let hiddenAt = 0
  let lastTick = Date.now()
  let lastWakeAt = 0
  let attempts = 0
  let started = false
  let closed = false
  const reconnectDelay = ref(0)

  // 心跳、挂起检测、存活超时与重连定时器统一交由 @vueuse/core 管理，便于启停与自动清理
  const { resume: resumeHeartbeat, pause: pauseHeartbeat } = useIntervalFn(probe, heartbeatInterval, { immediate: false })
  const { start: startAliveTimer, stop: stopAliveTimer } = useTimeoutFn(restart, heartbeatTimeout, { immediate: false })
  const { resume: resumeTick, pause: pauseTick } = useIntervalFn(tick, TICK_INTERVAL, { immediate: false })
  const { start: startReconnectTimer, stop: stopReconnectTimer, isPending: reconnectPending } = useTimeoutFn(open, reconnectDelay, { immediate: false })

  const stopVisibilityListener = browser
    ? useEventListener(document, 'visibilitychange', onVisibilityChange)
    : undefined
  const stopOnlineListener = browser
    ? useEventListener(window, 'online', onOnline)
    : undefined
  const stopPageShowListener = browser
    ? useEventListener(window, 'pageshow', onPageShow)
    : undefined

  function resolveUrl(): string {
    const raw = toValue(url)
    const href = raw instanceof URL ? raw.toString() : raw
    const key = options.key?.()
    if (!key || /[?&]key=/.test(href)) {
      return href
    }
    return `${href}${href.includes('?') ? '&' : '?'}key=${encodeURIComponent(key)}`
  }

  function handleMessage(event: MessageEvent) {
    stopAliveTimer()
    let message: RtcSignalMessage
    try {
      message = JSON.parse(String(event.data)) as RtcSignalMessage
    }
    catch {
      return
    }
    const type = (message as { type?: string }).type
    if (!type || !SIGNAL_TYPES.has(type)) {
      return
    }
    for (const listener of listeners) {
      listener(message)
    }
  }

  function stopHeartbeat() {
    pauseHeartbeat()
    stopAliveTimer()
  }

  function startHeartbeat() {
    stopHeartbeat()
    resumeHeartbeat()
  }

  function stopTick() {
    pauseTick()
  }

  function tick() {
    const now = Date.now()
    if (now - lastTick > WAKE_GAP) {
      handleWake()
    }
    lastTick = now
  }

  function startTick() {
    if (!browser) {
      return
    }
    lastTick = Date.now()
    resumeTick()
  }

  function probe() {
    const current = socket
    if (!current || current.readyState !== WebSocket.OPEN) {
      return
    }
    current.send(JSON.stringify({ type: 'ping' }))
    stopAliveTimer()
    // 页面隐藏时定时器被节流，存活判定不可信，交由恢复可见时的探测处理
    if (browser && document.visibilityState === 'hidden') {
      return
    }
    startAliveTimer()
  }

  function handleWake() {
    if (closed || !started) {
      return
    }
    const now = Date.now()
    if (now - lastWakeAt < WAKE_THROTTLE) {
      return
    }
    lastWakeAt = now
    attempts = 0
    restart()
  }

  function recoverIfBroken() {
    if (closed || !started) {
      return
    }
    const state = socket?.readyState
    if (state === WebSocket.OPEN) {
      probe()
      return
    }
    if (state !== WebSocket.CONNECTING) {
      attempts = 0
      restart()
    }
  }

  function scheduleReconnect() {
    if (closed || !reconnect || reconnectPending.value) {
      return
    }
    const delay = Math.min(RECONNECT_BASE_DELAY * 2 ** attempts, RECONNECT_MAX_DELAY)
    attempts += 1
    reconnectDelay.value = delay + Math.random() * RECONNECT_JITTER
    startReconnectTimer()
  }

  function open() {
    if (closed || typeof WebSocket === 'undefined') {
      return
    }
    stopReconnectTimer()
    const instance = new WebSocket(resolveUrl(), options.protocols)
    socket = instance
    started = true
    instance.onopen = () => {
      if (socket !== instance) {
        return
      }
      attempts = 0
      startHeartbeat()
      startTick()
    }
    instance.onmessage = (event) => {
      if (socket !== instance) {
        return
      }
      handleMessage(event)
    }
    instance.onclose = () => {
      if (socket !== instance) {
        return
      }
      socket = undefined
      stopHeartbeat()
      stopTick()
      scheduleReconnect()
    }
  }

  function restart() {
    stopReconnectTimer()
    stopHeartbeat()
    stopTick()
    attempts = 0
    const current = socket
    socket = undefined
    if (current) {
      current.onopen = null
      current.onmessage = null
      current.onclose = null
      current.close()
    }
    open()
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      stopTick()
      stopHeartbeat()
      return
    }
    const hiddenDuration = hiddenAt ? Date.now() - hiddenAt : 0
    hiddenAt = 0
    startTick()
    startHeartbeat()
    if (hiddenDuration > WAKE_HIDDEN_GAP) {
      handleWake()
    }
    else {
      recoverIfBroken()
    }
  }

  function onOnline() {
    attempts = 0
    recoverIfBroken()
  }

  function onPageShow(event: PageTransitionEvent) {
    if (event.persisted) {
      handleWake()
    }
  }

  function close() {
    closed = true
    stopVisibilityListener?.()
    stopOnlineListener?.()
    stopPageShowListener?.()
    stopReconnectTimer()
    stopHeartbeat()
    stopTick()
    const current = socket
    socket = undefined
    if (current) {
      current.onopen = null
      current.onmessage = null
      current.onclose = null
      current.close()
    }
  }

  if (!options.manual) {
    if (isRef(url) || typeof url === 'function') {
      watch(() => toValue(url), restart)
    }
    open()
  }

  return {
    send(message) {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(message))
      }
    },
    onMessage(handler) {
      listeners.add(handler)
      return () => listeners.delete(handler)
    },
    close,
  }
}
