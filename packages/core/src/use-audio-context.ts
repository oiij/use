import type { UseRafFnCallbackArguments } from '@vueuse/core'
import type { ComputedRef, Ref } from 'vue'
import type { MultiArgEventOn } from './_audio-shared'
import { tryOnScopeDispose, useEventListener, useTimeoutFn } from '@vueuse/core'
import { readonly, ref } from 'vue'
import { createAudioElementPlayback } from './_audio-element-playback'
import {
  assertAudioGraphAvailable,
  collectEQFrequencies,
  createAnalyserNode,
  getFilterGain,
  readFrequencyData,
  setFilterGain,
} from './_audio-graph'
import {
  clampVolume,
  connectFiltersInSeries,
  createEQFilters,
  DEFAULT_FADE_DURATION,
  EQ_FREQUENCIES,
} from './_audio-shared'

/**
 * 淡入淡出的最低增益
 * exponentialRampToValueAtTime 的起止值不能为 0，统一用该值代替静音
 */
const MIN_GAIN = 0.0001

/**
 * 音频上下文淡入淡出选项
 * @example
 * const fadeOptions: AudioContextFadeOptions = {
 *   fade: true,
 *   duration: 1.0
 * }
 */
export type AudioContextFadeOptions = {
  /** 是否启用淡入淡出效果，默认为 false */
  fade?: boolean
  /** 淡入淡出持续时间（秒），默认为 0.5 */
  duration?: number
}

/**
 * 音频上下文配置选项
 * @example
 * const options: AudioContextOptions = {
 *   volume: 0.7,
 *   playbackRate: 1.0,
 *   fade: true,
 *   timeUpdateFormat: (time) => Math.floor(time)
 * }
 */
export type AudioContextOptions = {
  /** 初始音量（0-1），默认为 1 */
  volume?: number
  /** 初始播放速率，默认为 1 */
  playbackRate?: number
  /** 淡入淡出配置，默认为 false */
  fade?: AudioContextFadeOptions | boolean
  /** 时间更新格式化函数，默认为 (time) => time */
  timeUpdateFormat?: (time: number) => number
}

/**
 * 音频上下文管理
 * 提供音频播放控制、音量管理、均衡器调节、频率分析等功能
 *
 * @param options 配置选项
 * @returns 音频上下文管理对象
 *
 * @example
 * // 基本用法
 * const {
 *   volume,
 *   setVolume,
 *   muted,
 *   toggleMute,
 *   playing,
 *   play,
 *   pause,
 *   resume,
 *   stop,
 *   toggle
 * } = useAudioContext({
 *   volume: 0.7,
 *   fade: true
 * })
 *
 * play('https://example.com/audio.mp3')
 *
 * @example
 * // 监听音频事件
 * const { onPlaying, onPaused, onEnded, onVolumeUpdate } = useAudioContext()
 *
 * onPlaying((audioElement) => {
 *   console.log('开始播放')
 * })
 *
 * onVolumeUpdate((audioElement, volume) => {
 *   console.log('音量变化:', volume)
 * })
 *
 * @example
 * // 使用均衡器
 * const { setEQFrequency, getEQFrequencies, getFrequencyData } = useAudioContext()
 *
 * setEQFrequency(0, 10) // 提升 32Hz 频率
 * const eqSettings = getEQFrequencies()
 * const frequencyData = getFrequencyData()
 */
export function useAudioContext(options?: AudioContextOptions): UseAudioContextReturns {
  const { volume: defaultVolume = 1, playbackRate: defaultPlaybackRate = 1, fade, timeUpdateFormat } = options ?? {}

  const defaultFadeOptions = typeof fade === 'boolean' && fade
    ? { fade: true, duration: DEFAULT_FADE_DURATION }
    : fade ?? {}

  /** 浏览器音频图，延后到首次使用时创建，setup 阶段不会触碰 Web Audio API */
  type AudioGraph = {
    audioContext: AudioContext
    audioElement: HTMLAudioElement
    sourceNode: MediaElementAudioSourceNode
    gainNode: GainNode
    analyserNode: AnalyserNode
    filters: BiquadFilterNode[]
    filterNode: BiquadFilterNode
  }

  let graph: AudioGraph | null = null
  /** 建图后的初始化回调，在 ref 状态就绪后注入，避免 ensureGraph 提前引用 ref */
  let applyInitialState: ((created: AudioGraph) => void) | null = null

  /**
   * 获取（必要时创建）音频图
   * 服务端渲染时禁止访问节点，调用前请确保运行在浏览器环境
   * @returns 音频上下文、元素与各音频节点
   */
  function ensureGraph(): AudioGraph {
    if (graph) {
      return graph
    }
    assertAudioGraphAvailable('useAudioContext', true)
    const audioContext = new AudioContext()
    const audioElement = new Audio()
    audioElement.crossOrigin = 'anonymous'
    const sourceNode = audioContext.createMediaElementSource(audioElement)
    const gainNode = audioContext.createGain()
    const analyserNode = createAnalyserNode(audioContext)
    const filters = createEQFilters(audioContext)
    const filterNode = connectFiltersInSeries(filters, sourceNode)
    filterNode.connect(analyserNode)
    analyserNode.connect(gainNode)
    gainNode.connect(audioContext.destination)

    const created: AudioGraph = { audioContext, audioElement, sourceNode, gainNode, analyserNode, filters, filterNode }
    graph = created
    // 建图后同步 setup 阶段已设置的音量与速率，避免第一次播放才生效
    applyInitialState?.(created)
    bindElementEvents(audioElement)
    return created
  }

  const playback = createAudioElementPlayback({
    getAudioElement: () => ensureGraph().audioElement,
    defaultVolume,
    defaultPlaybackRate,
    timeUpdateFormat,
    applyVolume: (v) => {
      // 尚未建图时无需写入，ensureGraph 会用 volumeRef 补一次
      if (!graph) {
        return
      }
      graph.gainNode.gain.cancelScheduledValues(graph.audioContext.currentTime)
      graph.gainNode.gain.setValueAtTime(v, graph.audioContext.currentTime)
    },
  })

  const {
    volumeRef,
    muted,
    playbackRateRef,
    playingRef,
    pausedRef,
    endedRef,
    urlRef,
    currentTimeRef,
    currentTimeText,
    progressRef,
    durationRef,
    durationText,
    cachedDurationRef,
    cachedDurationText,
    cachedProgressRef,
    onVolumeUpdateEv,
    onMutedEv,
    onRateUpdateEv,
    onPlayingEv,
    onPausedEv,
    onEndedEv,
    onTimeUpdateEv,
    onTimeUpdateRafEv,
    onDurationUpdateEv,
    setVolume,
    setMuted,
    toggleMute,
    setPlaybackRate,
    setCurrentTime,
    setProgress,
    onRateChange,
    onPlaying,
    onPause,
    onEnded,
    onTimeUpdate,
    onDurationChange,
    onCanplay,
  } = playback

  applyInitialState = (created) => {
    created.gainNode.gain.value = clampVolume(volumeRef.value)
    created.audioElement.playbackRate = playbackRateRef.value
  }

  /**
   * 绑定音频元素事件
   * 音频图创建时执行一次，事件与钩子保持一一对应
   * @param target 音频元素
   */
  function bindElementEvents(target: HTMLAudioElement) {
    useEventListener(target, 'ratechange', onRateChange)
    useEventListener(target, 'playing', onPlaying)
    useEventListener(target, 'pause', onPause)
    useEventListener(target, 'ended', onEnded)
    useEventListener(target, 'timeupdate', onTimeUpdate)
    useEventListener(target, 'durationchange', onDurationChange)
    useEventListener(target, 'canplay', onCanplay)
  }

  /**
   * 淡出结束后的停表延迟（毫秒）
   * 淡出需要等渐变走完再暂停，用可取消的定时器持有句柄，
   * 避免淡出中途恢复播放后仍被旧回调暂停
   */
  const fadeOutDelay = ref(0)
  const { start: startFadeOutTimer, stop: stopFadeOutTimer } = useTimeoutFn(() => {
    graph?.audioElement.pause()
    resetGain()
  }, fadeOutDelay, { immediate: false })

  /**
   * 立即把增益还原为当前音量
   * 用于取消未完成的淡出、或在直接暂停/恢复时把增益从渐变中拉回
   */
  function resetGain() {
    if (!graph || graph.audioContext.state === 'closed') {
      return
    }
    const { audioContext, gainNode } = graph
    const now = audioContext.currentTime
    gainNode.gain.cancelScheduledValues(now)
    gainNode.gain.setValueAtTime(clampVolume(volumeRef.value), now)
  }

  /**
   * 播放音频
   * 加载并播放指定 URL 的音频文件
   * @param url 音频 URL
   * @example
   * play('https://example.com/audio.mp3')
   */
  async function play(url: string) {
    stop()
    urlRef.value = url
    const { audioContext, audioElement } = ensureGraph()
    audioElement.src = url
    audioElement.load()
    if (audioContext.state === 'suspended') {
      await audioContext.resume()
    }
    await audioElement.play()
  }

  /**
   * 停止音频
   * 停止播放并重置到开始位置
   * @example
   * stop() // 停止播放
   */
  function stop() {
    stopFadeOutTimer()
    if (!graph) {
      return
    }
    resetGain()
    graph.audioElement.currentTime = 0
    graph.audioElement.pause()
  }

  /**
   * 执行淡出效果并暂停音频
   * 从当前增益指数衰减到最低增益，衰减结束后暂停播放
   * @param duration 淡出持续时间（秒）
   */
  function fadeOutAndPause(duration: number) {
    if (!graph || graph.audioContext.state === 'closed') {
      return
    }
    const { audioContext, gainNode } = graph
    const now = audioContext.currentTime
    const from = Math.max(gainNode.gain.value, MIN_GAIN)
    gainNode.gain.cancelScheduledValues(now)
    gainNode.gain.setValueAtTime(from, now)
    gainNode.gain.exponentialRampToValueAtTime(MIN_GAIN, now + duration)
    fadeOutDelay.value = Math.max(0, duration * 1000)
    startFadeOutTimer()
  }

  /**
   * 执行淡入效果并恢复播放
   * 从最低增益指数增长到当前音量，播放立即开始，音量在 duration 内渐强
   * @param duration 淡入持续时间（秒）
   */
  function fadeInAndResume(duration: number) {
    if (!graph || graph.audioContext.state === 'closed') {
      return
    }
    const { audioContext, gainNode, audioElement } = graph
    const now = audioContext.currentTime
    const target = Math.max(clampVolume(volumeRef.value), MIN_GAIN)
    gainNode.gain.cancelScheduledValues(now)
    gainNode.gain.setValueAtTime(MIN_GAIN, now)
    gainNode.gain.exponentialRampToValueAtTime(target, now + duration)
    audioElement.play().catch(() => {})
  }

  /**
   * 暂停音频
   * 暂停当前播放，支持淡入淡出效果
   * 淡出进行中再次调用会取消旧定时器，不会在淡出结束后覆盖新的播放状态
   * @param options 暂停选项，包含 fade 和 duration
   * @example
   * pause() // 直接暂停
   * pause({ fade: true, duration: 1.0 }) // 带淡出的暂停
   */
  function pause(options?: AudioContextFadeOptions) {
    const { fade = false, duration = DEFAULT_FADE_DURATION } = { ...defaultFadeOptions, ...options }
    if (!graph) {
      stopFadeOutTimer()
      return
    }
    const { audioElement } = graph
    if (audioElement.paused) {
      // 已暂停时清掉可能残留的淡出定时器，避免稍后再次暂停覆盖外部状态
      stopFadeOutTimer()
      return
    }
    if (fade) {
      fadeOutAndPause(duration)
      return
    }
    stopFadeOutTimer()
    resetGain()
    audioElement.pause()
  }

  /**
   * 恢复播放
   * 从暂停位置恢复播放，支持淡入效果
   * 淡入会立即开始播放，音量在 duration 内从最低增益渐强
   * @param options 恢复选项，包含 fade 和 duration
   * @example
   * resume() // 直接恢复
   * resume({ fade: true, duration: 1.0 }) // 带淡入的恢复
   */
  function resume(options?: AudioContextFadeOptions) {
    const { fade = false, duration = DEFAULT_FADE_DURATION } = { ...defaultFadeOptions, ...options }
    if (!graph) {
      return
    }
    const { audioElement } = graph
    if (!audioElement.paused) {
      // 淡出进行中再次恢复：取消淡出并把增益拉回当前音量
      stopFadeOutTimer()
      resetGain()
      return
    }
    if (fade) {
      fadeInAndResume(duration)
      return
    }
    stopFadeOutTimer()
    resetGain()
    audioElement.play().catch(() => {})
  }

  /**
   * 切换播放/暂停状态
   * 根据当前状态切换播放或暂停
   * @param options 切换选项，包含 fade 和 duration
   * @example
   * toggle() // 切换播放/暂停
   * toggle({ fade: true }) // 带淡入淡出的切换
   */
  function toggle(options?: AudioContextFadeOptions) {
    if (!graph) {
      return
    }
    graph.audioElement.paused ? resume(options) : pause(options)
  }

  /**
   * 销毁音频上下文
   * 断开所有音频节点并关闭上下文
   * @example
   * destroy() // 销毁音频上下文
   */
  function destroy() {
    stopFadeOutTimer()
    if (!graph) {
      return
    }
    const { audioContext, audioElement, sourceNode, gainNode, analyserNode, filterNode } = graph
    graph = null
    audioElement.pause()
    audioElement.removeAttribute('src')
    audioElement.load()
    sourceNode.disconnect()
    gainNode.disconnect()
    analyserNode.disconnect()
    filterNode.disconnect()
    if (audioContext.state !== 'closed') {
      audioContext.close().catch(() => {})
    }
    audioElement.remove()
  }

  /**
   * 获取频率数据
   * 获取当前音频的频率分析数据，用于可视化
   * @returns 频率数据数组（0-255）
   * @example
   * const frequencyData = getFrequencyData()
   * // 使用频率数据绘制可视化效果
   */
  function getFrequencyData() {
    const { analyserNode } = ensureGraph()
    return readFrequencyData(analyserNode)
  }

  /**
   * 设置均衡器频率增益
   * 调节指定频率点的增益值
   * @param index 频率索引（0-9，对应 EQ_FREQUENCIES）
   * @param value 增益值（-40 到 40 dB）
   * @example
   * setEQFrequency(0, 10)  // 提升 32Hz
   * setEQFrequency(5, -5)  // 降低 1000Hz
   */
  function setEQFrequency(index: number, value: number) {
    setFilterGain(ensureGraph().filters, index, value)
  }

  /**
   * 获取均衡器频率增益
   * 获取指定频率点的当前增益值
   * @param index 频率索引（0-9）
   * @returns 增益值（dB）
   * @example
   * const gain = getEQFrequency(0)
   * console.log('32Hz 增益:', gain)
   */
  function getEQFrequency(index: number) {
    return getFilterGain(graph?.filters, index)
  }

  /**
   * 获取所有均衡器频率和增益
   * 获取完整的均衡器设置列表
   * @returns 均衡器频率和增益数组
   * @example
   * const eqSettings = getEQFrequencies()
   * eqSettings.forEach(({ frequency, gain }) => {
   *   console.log(`${frequency}Hz: ${gain}dB`)
   * })
   */
  function getEQFrequencies() {
    return collectEQFrequencies(graph?.filters)
  }

  tryOnScopeDispose(() => {
    destroy()
  })

  return {
    eqFrequencies: EQ_FREQUENCIES,
    get audioContext() {
      return ensureGraph().audioContext
    },
    get audioElement() {
      return ensureGraph().audioElement
    },
    get sourceNode() {
      return ensureGraph().sourceNode
    },
    get gainNode() {
      return ensureGraph().gainNode
    },
    get analyserNode() {
      return ensureGraph().analyserNode
    },
    get filters() {
      return ensureGraph().filters
    },
    get filterNode() {
      return ensureGraph().filterNode
    },
    volume: readonly(volumeRef),
    setVolume,
    muted: readonly(muted),
    setMuted,
    toggleMute,
    playbackRate: readonly(playbackRateRef),
    setPlaybackRate,
    playing: readonly(playingRef),
    paused: readonly(pausedRef),
    ended: readonly(endedRef),
    currentTime: readonly(currentTimeRef),
    currentTimeText,
    setCurrentTime,
    duration: readonly(durationRef),
    durationText,
    progress: readonly(progressRef),
    setProgress,
    cachedDuration: readonly(cachedDurationRef),
    cachedDurationText,
    cachedProgress: readonly(cachedProgressRef),
    url: readonly(urlRef),
    play,
    pause,
    resume,
    stop,
    toggle,
    getFrequencyData,
    setEQFrequency,
    getEQFrequency,
    getEQFrequencies,
    onVolumeUpdate: onVolumeUpdateEv.on,
    onMuted: onMutedEv.on,
    onRateUpdate: onRateUpdateEv.on,
    onTimeUpdate: onTimeUpdateEv.on,
    onTimeUpdateRaf: onTimeUpdateRafEv.on,
    onDurationUpdate: onDurationUpdateEv.on,
    onPlaying: onPlayingEv.on,
    onPaused: onPausedEv.on,
    onEnded: onEndedEv.on,
  }
}

/**
 * useAudioContext 返回类型
 * 包含音频上下文、音频元素、节点、状态、方法和事件钩子
 * @example
 * const audio: UseAudioContextReturns = useAudioContext()
 */
export type UseAudioContextReturns = {
  /** 均衡器频率点（Hz） */
  eqFrequencies: typeof EQ_FREQUENCIES
  /** 音频上下文 */
  audioContext: AudioContext
  /** 音频元素 */
  audioElement: HTMLAudioElement
  /** 媒体元素源节点 */
  sourceNode: MediaElementAudioSourceNode
  /** 增益节点 */
  gainNode: GainNode
  /** 分析器节点 */
  analyserNode: AnalyserNode
  /** 均衡器滤波器数组 */
  filters: BiquadFilterNode[]
  /** 均衡器链末端节点 */
  filterNode: BiquadFilterNode
  /** 音量（0-1） */
  volume: Readonly<Ref<number>>
  /** 设置音量（0-1） */
  setVolume: (volume: number) => void
  /** 是否静音 */
  muted: Readonly<Ref<boolean>>
  /** 设置静音状态 */
  setMuted: (mutedFlag?: boolean) => void
  /** 切换静音状态 */
  toggleMute: () => void
  /** 播放速率 */
  playbackRate: Readonly<Ref<number>>
  /** 设置播放速率 */
  setPlaybackRate: (playbackRate: number) => void
  /** 是否正在播放 */
  playing: Readonly<Ref<boolean>>
  /** 是否已暂停 */
  paused: Readonly<Ref<boolean>>
  /** 是否已结束 */
  ended: Readonly<Ref<boolean>>
  /** 当前播放时间（秒） */
  currentTime: Readonly<Ref<number>>
  /** 当前播放时间文本（mm:ss） */
  currentTimeText: ComputedRef<string>
  /** 设置当前播放时间（秒） */
  setCurrentTime: (time: number) => void
  /** 音频总时长（秒） */
  duration: Readonly<Ref<number>>
  /** 音频总时长文本（mm:ss） */
  durationText: ComputedRef<string>
  /** 播放进度（0-100） */
  progress: Readonly<Ref<number>>
  /** 设置播放进度（0-100） */
  setProgress: (progress: number) => void
  /** 已缓存时长（秒） */
  cachedDuration: Readonly<Ref<number>>
  /** 已缓存时长文本（mm:ss） */
  cachedDurationText: ComputedRef<string>
  /** 已缓存进度（0-100） */
  cachedProgress: Readonly<Ref<number>>
  /** 当前音频地址 */
  url: Readonly<Ref<string | undefined>>
  /** 播放指定地址的音频 */
  play: (url: string) => Promise<void>
  /** 暂停播放，支持淡入淡出 */
  pause: (options?: AudioContextFadeOptions) => void
  /** 恢复播放，支持淡入淡出 */
  resume: (options?: AudioContextFadeOptions) => void
  /** 停止播放并重置进度 */
  stop: () => void
  /** 切换播放/暂停状态，支持淡入淡出 */
  toggle: (options?: AudioContextFadeOptions) => void
  /** 获取频率数据（0-255） */
  getFrequencyData: () => Uint8Array
  /** 设置均衡器频率增益 */
  setEQFrequency: (index: number, value: number) => void
  /** 获取均衡器频率增益 */
  getEQFrequency: (index: number) => number
  /** 获取所有均衡器频率和增益 */
  getEQFrequencies: () => { frequency: number, gain: number }[]
  /** 音量变化事件 */
  onVolumeUpdate: MultiArgEventOn<[HTMLAudioElement, number]>
  /** 静音状态变化事件 */
  onMuted: MultiArgEventOn<[HTMLAudioElement]>
  /** 播放速率变化事件 */
  onRateUpdate: MultiArgEventOn<[HTMLAudioElement]>
  /** 播放进度更新事件 */
  onTimeUpdate: MultiArgEventOn<[HTMLAudioElement, number]>
  /** 基于 RAF 的播放进度更新事件 */
  onTimeUpdateRaf: MultiArgEventOn<[HTMLAudioElement, { currentTime: number, progress: number }, UseRafFnCallbackArguments]>
  /** 总时长变化事件 */
  onDurationUpdate: MultiArgEventOn<[HTMLAudioElement, number]>
  /** 开始播放事件 */
  onPlaying: MultiArgEventOn<[HTMLAudioElement]>
  /** 暂停事件 */
  onPaused: MultiArgEventOn<[HTMLAudioElement]>
  /** 播放结束事件 */
  onEnded: MultiArgEventOn<[HTMLAudioElement]>
}
