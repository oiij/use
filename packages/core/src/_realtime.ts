import type { MaybeRefOrGetter, Ref, ShallowRef } from 'vue'
import { createEventHook, tryOnScopeDispose, useEventListener, useTimeoutFn } from '@vueuse/core'
import { ref, shallowRef } from 'vue'
import { createHeartbeatProbe, DEFAULT_HEARTBEAT_INTERVAL, DEFAULT_HEARTBEAT_TIMEOUT } from './_realtime-heartbeat'
import { computeRetryDelay, RETRY_JITTER } from './_realtime-retry'
import { createWakeWatcher } from './_realtime-wake'
import { pushLimited, watchRefOrGetter } from './_utils'

export { computeRetryDelay } from './_realtime-retry'

/** 唤醒重连合并窗口（毫秒）：一次恢复过程中的多个信号只重建一次 */
const RECONNECT_MERGE = 400

/**
 * 消息处理器类型映射
 * 键为消息类型，值为该类型消息的负载结构
 */
export type HandlerType = Record<string, unknown>

/**
 * 原始消息类型
 * - string: 文本消息
 * - ArrayBuffer: 二进制消息
 * - Blob: 二进制大对象
 */
export type MessageRaw = string | ArrayBuffer | Blob

/**
 * 自动重试配置类型
 * - boolean: 是否启用自动重试
 * - object: 详细配置
 */
export type AutoRetry = boolean | {
  /** 最大重试次数，默认为 3，传入 Infinity 可无限重试 */
  retries?: number
  /** 初始重试延迟（毫秒），默认为 1000 */
  delay?: number
  /** 退避延迟上限（毫秒），默认为 30000 */
  maxDelay?: number
  /** 是否启用指数退避，默认为 true */
  backoff?: boolean
  /** 重试失败回调 */
  onFailed?: () => void
}

/**
 * 心跳配置类型
 * 仅对支持主动发送的底层连接（WebSocket）生效
 * @example
 * const heartbeat: HeartbeatOptions = {
 *   interval: 25000,
 *   timeout: 8000,
 *   message: 'ping'
 * }
 */
export type HeartbeatOptions = {
  /** 心跳间隔（毫秒），默认为 25000 */
  interval?: number
  /** 存活超时（毫秒），默认为 8000，期间收到任意消息即视为存活 */
  timeout?: number
  /** 心跳内容，默认为 'ping'，可传入函数动态生成 */
  message?: string | (() => string)
  /** 存活超时回调，默认为重建连接 */
  onTimeout?: () => void
}

/**
 * 实时连接通用选项
 * @template T 处理器类型
 */
export type RealtimeOptions<T extends HandlerType = HandlerType> = {
  /** 是否手动连接，默认为 false（自动连接） */
  manual?: boolean
  /** 自动重试配置，默认为 undefined */
  autoRetry?: AutoRetry
  /**
   * 消息解析配置
   * - boolean: 是否解析为 JSON
   * - function: 自定义解析函数
   * 默认为 false
   */
  parseMessage?: boolean | ((raw: MessageRaw) => Record<keyof T, unknown> | Promise<Record<keyof T, unknown>>)
  /** 消息处理器键名，默认为 'type' */
  handlerKey?: string
  /** 最大记录大小，默认为 100 */
  maxRecordSize?: number
  /**
   * 是否在浏览器休眠、标签页冻结或 bfcache 恢复后自动恢复连接，默认为 true
   * 关闭后不监听页面可见性与网络状态变化
   */
  wake?: boolean
  /**
   * 心跳配置，默认为 undefined（不启用心跳）
   * 用于发现 `readyState` 仍为 OPEN 但链路已被中间设备静默掐断的连接
   */
  heartbeat?: HeartbeatOptions
}

/** 底层连接最小能力契约（WebSocket / EventSource 均满足） */
type NativeConn = {
  readyState: number
  close: () => void
  addEventListener: (type: string, listener: (ev: any) => void, options?: { signal: AbortSignal }) => void
}

/**
 * 共享内核配置
 * @template T 处理器类型
 * @template Conn 底层连接类型
 * @template State 连接状态联合类型
 * @template WithClose 是否存在 close 事件（WebSocket 为 true，EventSource 为 false）
 * @template NativeOptions 透传给底层连接构造函数的选项类型
 */
type KernelConfig<
  T extends HandlerType,
  Conn extends NativeConn,
  State extends string,
  WithClose extends boolean,
  NativeOptions,
> = {
  /** 连接地址，支持响应式引用 */
  url?: MaybeRefOrGetter<string | URL>
  /** 配置选项（通用选项 + 底层原生选项） */
  options: RealtimeOptions<T> & NativeOptions
  /** readyState 数值到状态字符串的映射 */
  readyStateMap: Record<number, State>
  /** 初始状态 */
  initialStatus: State
  /** 销毁后的最终状态，destroy() 会中止监听、不再等待 close 事件，需直接落到该状态 */
  closedStatus: State
  /** 外部传入的连接实例引用（由调用方命名为 socket / source） */
  connRef: ShallowRef<Conn | null>
  /** 创建底层连接的工厂函数 */
  create: (url: string | URL, options: NativeOptions) => Conn
  /** 重试触发时机：close（WebSocket）或 error（EventSource） */
  retryOn: 'error' | 'close'
  /** 是否存在 close 事件 */
  hasCloseEvent: WithClose
  /** 心跳探针：向底层连接写入一帧心跳数据，未提供时心跳配置不生效 */
  probe?: (conn: Conn) => void
}

/**
 * 共享内核返回类型（公共子集）
 * 供 WebSocket / EventSource 组合式函数组合各自的返回值类型
 * @template T 处理器类型
 * @template D 消息数据类型
 * @template State 连接状态联合类型
 * @template WithClose 是否存在 close 事件
 * @template NativeOptions connect 透传的选项类型
 * @example
 * type Returns = KernelReturns<HandlerType, MessageRaw, 'OPEN' | 'CLOSED', true, { protocols?: string | string[] }>
 */
export type KernelReturns<
  T extends HandlerType,
  D extends MessageRaw,
  State extends string,
  WithClose extends boolean,
  NativeOptions,
> = {
  /** 连接地址 */
  url: Ref<string | URL | undefined>
  /** 连接状态 */
  status: Ref<State>
  /** 最新消息数据 */
  data: Ref<D | null>
  /** 消息数据记录 */
  dataRecord: Ref<D[]>
  /** 最新消息事件 */
  messageEvent: Ref<MessageEvent<D> | null>
  /** 消息事件记录 */
  messageEventRecord: Ref<MessageEvent<D>[]>
  /** 错误事件 */
  error: Ref<Event | null>
  /** 中断控制器 */
  controller: ShallowRef<AbortController>
  /** 建立连接 */
  connect: (url?: string | URL, options?: NativeOptions) => void
  /** 关闭连接 */
  close: () => void
  /** 销毁连接并清理资源 */
  destroy: () => void
  /** 注册消息处理器 */
  registerHandler: <K extends keyof T>(type: K, handler: (data: T[K]) => void) => () => void
  /** 取消消息处理器注册 */
  cancelHandler: <K extends keyof T>(type: K, handler: (data: T[K]) => void) => void
  /** 注册自定义事件监听器 */
  registerEvent: (type: string, handler: (ev: Event) => void) => void
  /** 连接打开事件 */
  onOpen: (callback: (event: Event) => void) => void
  /** 消息接收事件 */
  onMessage: (callback: (event: MessageEvent<D>) => void) => void
  /** 错误事件 */
  onError: (callback: (event: Event) => void) => void
  /** 重试失败事件 */
  onFailed: (callback: (event: Event) => void) => void
} & (WithClose extends true ? {
  /** 连接关闭事件 */
  onClose: (callback: (event: CloseEvent) => void) => void
} : unknown)

/**
 * 创建实时连接共享内核
 * 封装 WebSocket / EventSource 通用的连接管理、消息收发、自动重试与资源清理逻辑
 *
 * @template T 处理器类型
 * @template D 消息数据类型
 * @template Conn 底层连接类型
 * @template State 连接状态联合类型
 * @template WithClose 是否存在 close 事件
 * @template NativeOptions 底层原生选项类型
 * @param config 内核配置
 * @returns 公共状态与方法
 */
export function createRealtimeConnection<
  T extends HandlerType,
  D extends MessageRaw,
  Conn extends NativeConn,
  State extends string,
  WithClose extends boolean,
  NativeOptions,
>(config: KernelConfig<T, Conn, State, WithClose, NativeOptions>): KernelReturns<T, D, State, WithClose, NativeOptions> {
  const {
    url,
    options,
    readyStateMap,
    initialStatus,
    closedStatus,
    connRef,
    create,
    retryOn,
    hasCloseEvent,
    probe: probeConn,
  } = config

  const {
    manual = false,
    autoRetry,
    parseMessage = false,
    handlerKey = 'type',
    maxRecordSize = 100,
    wake = true,
    heartbeat,
    ...nativeOptions
  } = options

  const { retries = 3, delay = 1000, maxDelay = 30000, backoff = true, onFailed } = typeof autoRetry === 'boolean' ? {} : autoRetry ?? {}

  let retryCount = 0
  let manuallyClosed = false
  /** 唤醒重连合并窗口截止时间：一次恢复过程中的多个信号只重建一次 */
  let mergeUntil = 0

  const wakeEnabled = wake && typeof window !== 'undefined'
  const heartbeatEnabled = !!heartbeat && typeof window !== 'undefined' && !!probeConn
  let hiddenAt = 0

  // 重试与存活超时统一交由 @vueuse/core 管理，避免手动维护定时器变量
  const retryDelay = ref(0)
  const { start: startRetryTimer, stop: stopRetryTimer } = useTimeoutFn(() => connect(), retryDelay, { immediate: false })

  // 挂起检测与心跳各自封装在独立模块中，这里只注入运行条件与回调
  const wakeWatcher = createWakeWatcher({
    canWake: () => !manuallyClosed && !!connRef.value,
    onWake: () => reconnect(),
  })
  const heartbeatProbe = createHeartbeatProbe<Conn>({
    enabled: heartbeatEnabled,
    interval: heartbeat?.interval ?? DEFAULT_HEARTBEAT_INTERVAL,
    timeout: heartbeat?.timeout ?? DEFAULT_HEARTBEAT_TIMEOUT,
    probeConn,
    getConn: () => connRef.value,
    canRun: () => !manuallyClosed,
    onTimeout: () => {
      if (heartbeat?.onTimeout) {
        heartbeat.onTimeout()
      }
      else {
        connect()
      }
    },
  })

  const urlRef = watchRefOrGetter<string | URL | undefined>(url, () => {
    if (!manual) {
      connect()
    }
  })

  const handlerMap = new Map<keyof T, ((data: T[keyof T]) => void)[]>()
  const eventRegistry = new Map<string, Set<(ev: Event) => void>>()

  const status = shallowRef<State>(initialStatus)
  const error: Ref<Event | null> = ref(null)
  const data: Ref<D | null> = ref(null)
  const dataRecord: Ref<D[]> = ref([])
  const messageEvent: Ref<MessageEvent<D> | null> = ref(null)
  const messageEventRecord: Ref<MessageEvent<D>[]> = ref([])
  const controller: ShallowRef<AbortController> = shallowRef(new AbortController())

  const onOpenEvent = createEventHook<[Event]>()
  const onMessageEvent = createEventHook<[MessageEvent<D>]>()
  const onCloseEvent = createEventHook<[CloseEvent]>()
  const onErrorEvent = createEventHook<[Event]>()
  const onFailedEvent = createEventHook<[Event]>()

  /**
   * 统一的链路恢复入口
   *
   * 页面可见性变化、系统唤醒、网络恢复与挂起检测都只调用这里，由它决定「是否需要重建」，
   * 避免多条信号各自调用 `connect()` 把刚建好的连接反复拆掉。
   * - 连接仍处于 CONNECTING/OPEN：视为没断，只发一次心跳探活（`readyState === 1` 的连接
   *   可能已被中间设备静默掐断，靠心跳超时兜底重建，不能仅凭 readyState 判定已死）
   * - 连接已断开或不存在：重建，并在合并窗口内只重建一次
   * @param force 为 true 时跳过存活检查直接重建（长时间隐藏、休眠恢复等链路大概率已失效的场景）
   * @example
   * reconnect()
   * @example
   * reconnect(true)
   */
  function reconnect(force = false) {
    if (manuallyClosed) {
      return
    }
    const conn = connRef.value
    if (!force && conn && conn.readyState <= 1) {
      retryCount = 0
      stopRetryTimer()
      if (heartbeatEnabled && conn.readyState === 1) {
        heartbeatProbe.probe()
      }
      return
    }
    const now = Date.now()
    if (now < mergeUntil) {
      return
    }
    mergeUntil = now + RECONNECT_MERGE
    retryCount = 0
    stopRetryTimer()
    connect()
  }

  function setStatus() {
    if (connRef.value) {
      const state = readyStateMap[connRef.value.readyState]
      if (state) {
        status.value = state
      }
    }
  }

  function attemptRetry(ev: Event) {
    stopRetryTimer()
    if (retryCount < retries) {
      const wait = computeRetryDelay(retryCount, delay, maxDelay, backoff, RETRY_JITTER)
      retryCount++
      retryDelay.value = wait
      startRetryTimer()
    }
    else {
      onFailed?.()
      onFailedEvent.trigger(ev)
      retryCount = 0
    }
  }

  if (wakeEnabled || heartbeatEnabled) {
    useEventListener(document, 'visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now()
        wakeWatcher.stop()
        // 隐藏期间后台定时器会被节流：继续心跳容易被服务端判超时，继续退避重试则会在后台空转
        heartbeatProbe.stop()
        stopRetryTimer()
        return
      }
      const hiddenDuration = hiddenAt ? Date.now() - hiddenAt : 0
      hiddenAt = 0
      wakeWatcher.start()
      heartbeatProbe.start()
      // 长时间隐藏后链路大概率已被中间设备断开，跳过探活直接重建
      reconnect(wakeWatcher.isLongHidden(hiddenDuration))
    })
  }

  if (wakeEnabled) {
    useEventListener(window, 'online', () => {
      reconnect()
    })

    useEventListener(window, 'pageshow', (ev) => {
      if (ev.persisted) {
        reconnect()
      }
    })
  }

  /**
   * 建立连接
   * 销毁旧连接后创建新的底层连接并绑定事件监听，自定义事件会在重连后自动重新绑定
   * @param newUrl 连接地址（可选），默认为当前 url
   * @param newOptions 底层连接选项（可选），会合并到初始选项
   * @example
   * connect()
   * @example
   * connect('wss://example.com/socket', { protocols: 'chat' })
   */
  function connect(newUrl?: string | URL, newOptions?: NativeOptions) {
    if (connRef.value) {
      destroy()
    }
    if (newUrl) {
      urlRef.value = newUrl
    }
    if (newOptions) {
      Object.assign(nativeOptions, newOptions)
    }
    if (!urlRef.value) {
      console.warn('[oiij/use] createRealtimeConnection: 连接地址为空，已跳过本次连接，请传入 url 或调用 connect(url)')
      return
    }

    manuallyClosed = false
    stopRetryTimer()

    connRef.value = create(urlRef.value, nativeOptions as NativeOptions)
    controller.value = new AbortController()
    const signal = controller.value.signal
    const conn = connRef.value

    conn.addEventListener('open', onOpen, { signal })
    conn.addEventListener('message', onMessage, { signal })
    if (hasCloseEvent) {
      conn.addEventListener('close', onClose, { signal })
    }
    conn.addEventListener('error', onError, { signal })

    eventRegistry.forEach((handlers, type) => {
      handlers.forEach((handler) => {
        conn.addEventListener(type, handler, { signal })
      })
    })

    setStatus()
    if (wakeEnabled && document.visibilityState === 'visible') {
      wakeWatcher.start()
    }
  }

  /**
   * 关闭连接
   * 可中断 CONNECTING 与 OPEN 状态的连接；主动关闭后不会触发自动重试
   * @example
   * close()
   */
  function close() {
    manuallyClosed = true
    // 主动关闭必须取消挂起的退避重试，否则定时器到点会调用 connect() 把已关闭的连接重新建起来
    stopRetryTimer()
    wakeWatcher.stop()
    heartbeatProbe.stop()
    const conn = connRef.value
    if (conn && (conn.readyState === 0 || conn.readyState === 1)) {
      conn.close()
    }
    setStatus()
  }

  /**
   * 销毁连接
   * 关闭连接、中止事件监听并清除挂起的重试定时器
   * @example
   * destroy()
   */
  function destroy() {
    manuallyClosed = true
    stopRetryTimer()
    close()
    controller.value.abort()
    connRef.value = null
    status.value = closedStatus
  }

  function onOpen(ev: Event) {
    setStatus()
    error.value = null
    data.value = null
    messageEvent.value = null
    retryCount = 0
    heartbeatProbe.start()
    onOpenEvent.trigger(ev)
  }

  let dispatchQueue: Promise<void> = Promise.resolve()

  /** 解析消息并把结果分发给已注册的处理器 */
  async function dispatchMessage(ev: MessageEvent<D>) {
    if (!parseMessage || typeof ev.data !== 'string') {
      return
    }
    try {
      const dataJson = typeof parseMessage === 'function'
        ? await Promise.resolve(parseMessage(ev.data))
        : JSON.parse(ev.data) as Record<keyof T, unknown> | null
      const type = dataJson?.[handlerKey as keyof T]
      if (type != null) {
        handlerMap.get(type as keyof T)?.forEach((handler) => {
          handler(dataJson as T[keyof T])
        })
      }
    }
    catch (err) {
      console.warn('Failed to parse message:', err)
    }
  }

  function onMessage(ev: MessageEvent<D>) {
    setStatus()
    heartbeatProbe.ack()
    data.value = ev.data
    pushLimited(dataRecord.value, ev.data, maxRecordSize)
    messageEvent.value = ev
    pushLimited(messageEventRecord.value, ev, maxRecordSize)
    onMessageEvent.trigger(ev)

    if (typeof parseMessage === 'function') {
      // 自定义解析可能返回 Promise，串行排队保证处理器按消息到达顺序执行
      dispatchQueue = dispatchQueue.then(() => dispatchMessage(ev)).catch(() => {})
      return
    }
    void dispatchMessage(ev)
  }

  function onClose(ev: CloseEvent) {
    setStatus()
    heartbeatProbe.stop()
    error.value = null
    data.value = null
    messageEvent.value = null
    onCloseEvent.trigger(ev)
    if (!manuallyClosed && retryOn === 'close' && autoRetry && ev.code !== 1000) {
      attemptRetry(ev)
    }
  }

  function onError(ev: Event) {
    setStatus()
    heartbeatProbe.stop()
    error.value = ev
    onErrorEvent.trigger(ev)
    if (!manuallyClosed && retryOn === 'error' && autoRetry) {
      attemptRetry(ev)
    }
  }

  /**
   * 注册消息处理器
   * 为特定消息类型注册处理函数，收到匹配消息时调用
   * @param type 消息类型
   * @param handler 消息处理器函数，接收整条解析后的消息
   * @returns 取消注册函数，调用后可移除该处理器
   * @example
   * const unregister = registerHandler('pong', (data) => {
   *   console.log('收到 pong:', data.timestamp)
   * })
   * unregister()
   */
  function registerHandler<K extends keyof T>(type: K, handler: (data: T[K]) => void) {
    const list = handlerMap.get(type) ?? []
    list.push(handler as (data: T[keyof T]) => void)
    handlerMap.set(type, list)
    return () => cancelHandler(type, handler)
  }

  /**
   * 取消消息处理器注册
   * 移除指定消息类型的特定处理器
   * @param type 消息类型
   * @param handler 要移除的消息处理器函数
   * @example
   * cancelHandler('pong', myHandler)
   */
  function cancelHandler<K extends keyof T>(type: K, handler: (data: T[K]) => void) {
    const list = handlerMap.get(type)
    if (list) {
      handlerMap.set(type, list.filter(f => f !== handler))
    }
  }

  /**
   * 注册自定义事件监听器
   * 为底层连接添加自定义事件监听，重连后会自动重新绑定到新连接
   * @param type 事件类型
   * @param handler 事件处理器
   * @example
   * registerEvent('ping', (ev) => {
   *   console.log('收到 ping 事件')
   * })
   */
  function registerEvent(type: string, handler: (ev: Event) => void) {
    let handlers = eventRegistry.get(type)
    if (!handlers) {
      handlers = new Set()
      eventRegistry.set(type, handlers)
    }
    handlers.add(handler)
    const conn = connRef.value
    if (conn) {
      conn.addEventListener(type, handler, { signal: controller.value.signal })
    }
  }

  if (!manual) {
    connect()
  }

  tryOnScopeDispose(() => {
    destroy()
  })

  const common = {
    url: urlRef,
    status,
    data,
    dataRecord,
    messageEvent,
    messageEventRecord,
    error,
    controller,
    connect,
    close,
    destroy,
    registerHandler,
    cancelHandler,
    registerEvent,
    onOpen: onOpenEvent.on,
    onMessage: onMessageEvent.on,
    onError: onErrorEvent.on,
    onFailed: onFailedEvent.on,
  }

  const result = hasCloseEvent
    ? { ...common, onClose: onCloseEvent.on }
    : common

  return result as KernelReturns<T, D, State, WithClose, NativeOptions>
}
