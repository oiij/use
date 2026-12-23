import { useIntervalFn, useTimeoutFn } from '@vueuse/core'

/** 默认心跳间隔（毫秒） */
export const DEFAULT_HEARTBEAT_INTERVAL = 25000
/** 默认心跳存活超时（毫秒） */
export const DEFAULT_HEARTBEAT_TIMEOUT = 8000

/**
 * 心跳探活配置
 * @template Conn 底层连接类型
 */
export type HeartbeatProbeOptions<Conn extends { readyState: number }> = {
  /** 是否启用（需要浏览器环境且底层连接提供探活能力） */
  enabled: boolean
  /** 心跳间隔（毫秒） */
  interval: number
  /** 存活超时（毫秒） */
  timeout: number
  /** 向底层连接发送一次探活，连接不支持时为空 */
  probeConn?: ((conn: Conn) => void) | undefined
  /** 取当前底层连接 */
  getConn: () => Conn | null
  /** 当前是否允许发送心跳（未被主动关闭） */
  canRun: () => boolean
  /** 存活超时后的处理 */
  onTimeout: () => void
}

/**
 * 心跳探活控制器
 */
export type HeartbeatProbe = {
  /** 开始周期探活（已开启时会先停再启） */
  start: () => void
  /** 停止周期探活并清除存活超时定时器 */
  stop: () => void
  /** 立即探活一次 */
  probe: () => void
  /** 收到消息时确认存活，清除存活超时定时器 */
  ack: () => void
}

/**
 * 创建心跳探活控制器
 * 周期向连接发送探活消息，并在超时未收到响应时触发超时回调（通常为重建连接）
 * @param options 心跳探活配置
 * @returns 心跳探活控制器
 * @example
 * const heartbeat = createHeartbeatProbe({
 *   enabled: true,
 *   interval: 25000,
 *   timeout: 8000,
 *   probeConn: conn => conn.send('ping'),
 *   getConn: () => connRef.value,
 *   canRun: () => !manuallyClosed,
 *   onTimeout: () => connect(),
 * })
 * heartbeat.start()
 */
export function createHeartbeatProbe<Conn extends { readyState: number }>(options: HeartbeatProbeOptions<Conn>): HeartbeatProbe {
  const { enabled, interval, timeout, probeConn, getConn, canRun, onTimeout } = options

  function onAliveTimeout() {
    onTimeout()
  }

  const { resume, pause } = useIntervalFn(probe, interval, { immediate: false })
  const { start: startAliveTimer, stop: stopAliveTimer } = useTimeoutFn(onAliveTimeout, timeout, { immediate: false })

  function probe() {
    const conn = getConn()
    if (!conn || conn.readyState !== 1 || !probeConn) {
      return
    }
    probeConn(conn)
    stopAliveTimer()
    // 页面隐藏时定时器被节流，存活判定不可信，交由恢复可见时的探测处理
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return
    }
    startAliveTimer()
  }

  function stop() {
    pause()
    stopAliveTimer()
  }

  function start() {
    if (!enabled || !canRun() || !getConn()) {
      return
    }
    stop()
    resume()
  }

  return { start, stop, probe, ack: stopAliveTimer }
}
