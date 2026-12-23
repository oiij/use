/** 定时器跨越度超过该值（毫秒）判定为浏览器被挂起 */
export const WAKE_GAP = 10000
/** 页面隐藏时长超过该值（毫秒）时，恢复可见后主动重建连接 */
export const WAKE_HIDDEN_GAP = 60000
/** 唤醒重连最小间隔（毫秒），避免多个信号重复重连 */
export const WAKE_THROTTLE = 1000
/** 挂起检测轮询间隔（毫秒） */
const TICK_INTERVAL = 1000

/**
 * 挂起检测订阅者集合
 *
 * 这里刻意用原生 `setInterval` 而非 `useIntervalFn`：该定时器属于模块级、
 * 被多个组件实例共享，不能绑定到任一组件作用域（否则首个组件卸载就会停掉其他连接的检测），
 * 因此改为「首个订阅者启动、最后一个订阅者退出时清理」
 */
const tickListeners = new Set<() => void>()
let tickTimer: ReturnType<typeof setInterval> | null = null

/**
 * 订阅共享的 1s 挂起检测轮询
 * @param listener 每次轮询时调用的回调
 * @returns 取消订阅函数
 * @example
 * const stop = subscribeTick(() => console.log('tick'))
 */
export function subscribeTick(listener: () => void) {
  tickListeners.add(listener)
  if (tickTimer === null && typeof window !== 'undefined') {
    tickTimer = setInterval(() => {
      for (const item of tickListeners) {
        // 单个连接的 tick 抛错不能中断其余连接与后续轮询
        try {
          item()
        }
        catch (error) {
          console.error('[oiij/use] realtime tick 执行失败:', error)
        }
      }
    }, TICK_INTERVAL)
  }
  return () => {
    tickListeners.delete(listener)
    if (!tickListeners.size && tickTimer !== null) {
      clearInterval(tickTimer)
      tickTimer = null
    }
  }
}

/**
 * 挂起检测配置
 */
export type WakeWatcherOptions = {
  /** 当前是否允许唤醒（连接未被主动关闭且存在底层连接） */
  canWake: () => boolean
  /** 判定需要唤醒时调用，通常用于重建连接 */
  onWake: () => void
}

/**
 * 挂起检测控制器
 */
export type WakeWatcher = {
  /** 开始轮询（页面可见且连接存在时调用） */
  start: () => void
  /** 停止轮询（页面隐藏、连接关闭时调用） */
  stop: () => void
  /** 立即判定一次，受 `WAKE_THROTTLE` 节流 */
  wake: () => void
  /** 页面隐藏时长是否超过重建阈值 */
  isLongHidden: (hiddenDuration: number) => boolean
}

/**
 * 创建挂起检测控制器
 * 定时器跨越度超过 `WAKE_GAP` 时判定浏览器曾被挂起，触发一次唤醒重建
 * @param options 挂起检测配置
 * @returns 挂起检测控制器
 * @example
 * const wake = createWakeWatcher({
 *   canWake: () => !!connRef.value && !manuallyClosed,
 *   onWake: () => connect(),
 * })
 * wake.start()
 */
export function createWakeWatcher(options: WakeWatcherOptions): WakeWatcher {
  const { canWake, onWake } = options
  let lastTick = Date.now()
  let lastWakeAt = 0
  let stopTicker: (() => void) | null = null

  function wake() {
    if (!canWake()) {
      return
    }
    const now = Date.now()
    if (now - lastWakeAt < WAKE_THROTTLE) {
      return
    }
    lastWakeAt = now
    onWake()
  }

  function tick() {
    const now = Date.now()
    if (now - lastTick > WAKE_GAP) {
      wake()
    }
    lastTick = now
  }

  function start() {
    if (!canWake() || stopTicker) {
      return
    }
    lastTick = Date.now()
    stopTicker = subscribeTick(tick)
  }

  function stop() {
    stopTicker?.()
    stopTicker = null
  }

  return {
    start,
    stop,
    wake,
    isLongHidden: hiddenDuration => hiddenDuration > WAKE_HIDDEN_GAP,
  }
}
