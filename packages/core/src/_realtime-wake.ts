/** 定时器跨越度超过该值（毫秒）判定为浏览器可能被挂起 */
export const WAKE_GAP = 30000
/** 连续判定次数，达到后才触发唤醒，避免单次后台节流被误判为挂起 */
export const WAKE_GAP_STRIKES = 2
/** 页面隐藏时长超过该值（毫秒）时，恢复可见后跳过探活直接重建连接 */
export const WAKE_HIDDEN_GAP = 60000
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
  /** 判定浏览器曾被挂起时调用，应转发到统一的链路恢复入口而非直接 `connect()` */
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
  /** 页面隐藏时长是否超过重建阈值 */
  isLongHidden: (hiddenDuration: number) => boolean
}

/**
 * 创建挂起检测控制器
 *
 * 只负责「判断浏览器是否曾被挂起」并发出信号，不做重连去重：
 * 多次信号如何合并、当前连接是否需要重建，统一由调用方的恢复入口决定。
 * 页面隐藏期间只更新时间戳不参与判定，因为后台标签页的定时器本身会被浏览器节流，
 * 直接用时间差判定会把正常节流误判为挂起。
 * @param options 挂起检测配置
 * @returns 挂起检测控制器
 * @example
 * const wake = createWakeWatcher({
 *   canWake: () => !!connRef.value && !manuallyClosed,
 *   onWake: () => reconnect(),
 * })
 * wake.start()
 */
export function createWakeWatcher(options: WakeWatcherOptions): WakeWatcher {
  const { canWake, onWake } = options
  let lastTick = Date.now()
  let strikes = 0
  let stopTicker: (() => void) | null = null

  function tick() {
    const now = Date.now()
    const gap = now - lastTick
    // 隐藏期间只更新时间戳：后台标签页的定时器会被节流，跨越度不能作为挂起依据
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      lastTick = now
      strikes = 0
      return
    }
    if (gap <= WAKE_GAP) {
      lastTick = now
      strikes = 0
      return
    }
    // 超阈值时先不认定，下一次轮询再确认一遍，避免单次后台节流直接触发重建
    strikes += 1
    if (strikes < WAKE_GAP_STRIKES) {
      return
    }
    strikes = 0
    lastTick = now
    if (canWake()) {
      onWake()
    }
  }

  function start() {
    if (!canWake() || stopTicker) {
      return
    }
    lastTick = Date.now()
    strikes = 0
    stopTicker = subscribeTick(tick)
  }

  function stop() {
    stopTicker?.()
    stopTicker = null
  }

  return {
    start,
    stop,
    isLongHidden: hiddenDuration => hiddenDuration > WAKE_HIDDEN_GAP,
  }
}
