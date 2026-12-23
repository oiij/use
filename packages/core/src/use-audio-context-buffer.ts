import type { EventHookOn } from '@vueuse/core'
import type { ComputedRef, Ref, ShallowRef } from 'vue'
import type { BufferGraph } from './_audio-buffer-graph'
import { createEventHook, tryOnScopeDispose, useRafFn, useTimeoutFn } from '@vueuse/core'
import { computed, readonly, ref, shallowRef, watch } from 'vue'
import { createBufferGraph } from './_audio-buffer-graph'
import {
  collectEQFrequencies,
  getFilterGain,
  readFrequencyData,
  setFilterGain,
} from './_audio-graph'
import {
  clampVolume,
  DEFAULT_FADE_DURATION,
  EQ_FREQUENCIES,
  formatTime,
} from './_audio-shared'

/**
 * 淡入淡出选项
 */
export type AudioContextBufferFadeOptions = {
  /**
   * 是否启用淡入淡出
   * @default true
   */
  fade?: boolean
  /**
   * 淡入淡出持续时间（秒）
   * @default 1
   */
  duration?: number
}

/**
 * 音频上下文缓冲区配置选项
 */
export type AudioContextBufferOptions = {
  /**
   * 是否启用音频分析器
   */
  analyser?: boolean
  /**
   * 默认音量（0-1）
   * @default 0.8
   */
  volume?: number
  /**
   * 默认播放速率
   * @default 1
   */
  playbackRate?: number
  /**
   * 淡入淡出选项，可设置为布尔值或对象
   */
  fadeOptions?: AudioContextBufferFadeOptions | boolean
}

/**
 * 音频上下文缓冲区管理
 *
 * 用于管理音频缓冲区的加载、播放、暂停、停止等操作，支持音量控制、播放速率调整、均衡器等功能
 *
 * AudioContext 与各音频节点在首次播放或访问时才会创建，因此在 SSR 环境调用本身不会触发浏览器 API；
 * 服务端渲染时请避免在 setup 中直接访问节点或调用 playBuffer()
 *
 * @param options 配置选项
 * @returns 返回的状态和方法
 *
 * @example
 * ```ts
 * const {
 *   volume,
 *   playing,
 *   paused,
 *   currentTime,
 *   duration,
 *   playBuffer,
 *   play,
 *   pause,
 *   resume,
 *   stop,
 *   toggle
 * } = useAudioContextBuffer({
 *   analyser: true,
 *   volume: 0.7,
 *   fadeOptions: { fade: true, duration: 0.5 }
 * })
 *
 * async function handlePlay() {
 *   const response = await fetch('audio.mp3')
 *   const arrayBuffer = await response.arrayBuffer()
 *   await playBuffer(new Uint8Array(arrayBuffer))
 * }
 * ```
 */
export function useAudioContextBuffer(options?: AudioContextBufferOptions): UseAudioContextBufferReturns {
  const { analyser = false, volume: defaultVolume = 0.8, playbackRate: defaultPlaybackRate = 1, fadeOptions } = options ?? {}

  const defaultFadeOptions = typeof fadeOptions === 'boolean' ? { fade: true, duration: DEFAULT_FADE_DURATION } : fadeOptions ?? {}

  let graph: BufferGraph | null = null

  const audioBuffer = shallowRef<AudioBuffer>()
  const bufferSource = shallowRef<AudioBufferSourceNode | null>(null)

  const onVolumeUpdateEv = createEventHook<void>()
  const onRateUpdateEv = createEventHook<void>()
  const onPlayingEv = createEventHook<void>()
  const onPausedEv = createEventHook<void>()
  const onEndedEv = createEventHook<void>()
  const onTimeUpdateEv = createEventHook<void>()
  const onDurationUpdateEv = createEventHook<void>()
  const onByteTimeDomainDataEv = createEventHook<Uint8Array>()

  const status = ref<AudioContextState>('running')

  const playing = ref(false)
  const paused = ref(false)
  const ended = ref(false)

  const startFlag = ref(0)
  const pauseFlag = ref(0)

  const currentTimeRaw = ref(0)
  const currentTime = computed(() => Number(currentTimeRaw.value.toFixed(2)))
  const currentTimeText = computed(() => formatTime(currentTimeRaw.value))

  const durationRaw = ref(0)
  const duration = computed(() => Number(durationRaw.value.toFixed(2)))
  const durationText = computed(() => formatTime(durationRaw.value))

  const progressRaw = ref(0)
  const progress = computed(() => Number(progressRaw.value.toFixed(0)))

  const cachedDuration = ref(0)
  const cachedDurationText = computed(() => formatTime(cachedDuration.value))
  const cachedProgress = ref(0)

  const volume = ref(clampVolume(defaultVolume))
  const playbackRate = ref(defaultPlaybackRate)
  const detune = ref(0)

  /**
   * 获取（必要时创建）音频图
   * @returns 音频上下文与各音频节点
   */
  function ensureGraph(): BufferGraph {
    if (!graph) {
      graph = createBufferGraph({
        initialVolume: volume.value,
        onStateChange: (state) => {
          status.value = state
        },
      })
      status.value = graph.audioContext.state
    }
    return graph
  }

  /**
   * 把音量写入增益节点
   * 音频图尚未创建时为空操作，建图时会用当前音量初始化
   * @param value 音量（0-1）
   */
  function applyVolume(value: number) {
    if (!graph) {
      return
    }
    const { audioContext, gainNode } = graph
    gainNode.gain.cancelScheduledValues(audioContext.currentTime)
    gainNode.gain.setValueAtTime(clampVolume(value), audioContext.currentTime)
    onVolumeUpdateEv.trigger()
  }

  /**
   * 设置音量
   *
   * 只写入内部状态，实际增益由内部 watch 同步到音频节点，
   * 因此 `volume` 对外只读也能保证状态与节点一致
   * @param value 音量值（0-1）
   *
   * @example
   * ```ts
   * const { setVolume } = useAudioContextBuffer()
   * setVolume(0.5)
   * ```
   */
  function setVolume(value: number) {
    volume.value = clampVolume(value)
  }

  watch(volume, value => applyVolume(value))

  /**
   * 设置播放速率
   * @param rate 播放速率
   *
   * @example
   * ```ts
   * const { setPlaybackRate } = useAudioContextBuffer()
   * setPlaybackRate(1.5)
   * ```
   */
  function setPlaybackRate(rate: number) {
    playbackRate.value = rate
  }

  watch(playbackRate, (value) => {
    if (bufferSource.value) {
      bufferSource.value.playbackRate.value = value
    }
    onRateUpdateEv.trigger()
  })

  /**
   * 设置音高偏移
   * @param value 音高偏移（音分）
   *
   * @example
   * ```ts
   * const { setDetune } = useAudioContextBuffer()
   * setDetune(-200)
   * ```
   */
  function setDetune(value: number) {
    detune.value = value
  }

  watch(detune, (value) => {
    if (bufferSource.value) {
      bufferSource.value.detune.value = value
    }
  })

  /**
   * 淡入淡出定时器
   * 暂停/恢复的延迟动作统一由可取消的定时器持有句柄，避免淡入淡出互相打断后仍执行旧回调
   */
  const fadeDelay = ref(0)
  let fadeTask: (() => void) | null = null
  const { start: startFadeTimer, stop: stopFadeTimer } = useTimeoutFn(() => {
    const task = fadeTask
    fadeTask = null
    task?.()
  }, fadeDelay, { immediate: false })

  /**
   * 在淡入淡出结束后执行动作
   * @param duration 淡入淡出持续时间（秒）
   * @param task 延迟执行的动作
   */
  function runAfterFade(duration: number, task: () => void) {
    stopFadeTimer()
    fadeTask = task
    fadeDelay.value = Math.max(0, duration * 1000)
    startFadeTimer()
  }

  /**
   * 播放期间的单帧更新：时域数据与播放进度
   * 循环由 useRafFn 管理，暂停、停止、销毁时统一暂停，不再常驻
   */
  const { resume: resumeFrames, pause: pauseFrames } = useRafFn(() => updateFrame(), { immediate: false })

  /**
   * 单帧更新
   * 时域数据每帧新建数组，订阅者保存引用不会被后续帧覆盖
   */
  function updateFrame() {
    if (!graph) {
      return
    }
    if (analyser) {
      const { analyserNode } = graph
      const data = new Uint8Array(analyserNode.frequencyBinCount)
      analyserNode.getByteTimeDomainData(data)
      onByteTimeDomainDataEv.trigger(data)
    }
    updateDuration()
  }

  /**
   * 更新播放位置与进度
   * 由统一的 rAF 循环驱动，播放结束时自动暂停循环
   */
  function updateDuration() {
    if (!graph || !playing.value || durationRaw.value === 0) {
      return
    }

    const _currentTime = graph.audioContext.currentTime - startFlag.value
    if (_currentTime >= durationRaw.value) {
      playing.value = false
      ended.value = true
      pauseFrames()
      onEndedEv.trigger()
      return
    }
    currentTimeRaw.value = _currentTime
    progressRaw.value = (_currentTime / durationRaw.value) * 100
    onTimeUpdateEv.trigger()
  }

  function createBufferSourceNode(audioBuffer: AudioBuffer) {
    const { audioContext, gainNode } = ensureGraph()
    const source = audioContext.createBufferSource()
    source.buffer = audioBuffer
    source.detune.value = detune.value
    source.playbackRate.value = playbackRate.value
    source.connect(gainNode)

    source.onended = () => {
      playing.value = false
      ended.value = true
      pauseFrames()
      onEndedEv.trigger()
    }

    return source
  }

  /**
   * 设置当前播放时间
   *
   * @param time 目标时间（秒）
   *
   * @example
   * ```ts
   * const { setCurrentTime } = useAudioContextBuffer()
   * setCurrentTime(30)
   * ```
   */
  function setCurrentTime(time: number) {
    if (!audioBuffer.value) {
      return
    }
    const { audioContext } = ensureGraph()
    const targetDuration = Math.max(0, Math.min(time, durationRaw.value))
    bufferSource.value?.stop()
    bufferSource.value = createBufferSourceNode(audioBuffer.value)
    bufferSource.value.start(0, targetDuration)
    startFlag.value = audioContext.currentTime - targetDuration
    currentTimeRaw.value = targetDuration
    if (!playing.value) {
      pauseFlag.value = targetDuration
      audioContext.suspend()
    }
  }

  /**
   * 设置播放进度
   *
   * @param val 进度值（0-100）
   *
   * @example
   * ```ts
   * const { setProgress } = useAudioContextBuffer()
   * setProgress(50)
   * ```
   */
  function setProgress(val: number) {
    if (audioBuffer.value) {
      const targetDuration = (val / 100) * durationRaw.value
      setCurrentTime(targetDuration)
    }
  }

  /**
   * 播放音频缓冲区
   *
   * @param arrayBuffer 音频数据数组缓冲区
   * @returns Promise
   *
   * @example
   * ```ts
   * const { playBuffer } = useAudioContextBuffer()
   * const response = await fetch('audio.mp3')
   * const arrayBuffer = await response.arrayBuffer()
   * await playBuffer(new Uint8Array(arrayBuffer))
   * ```
   */
  async function playBuffer(arrayBuffer: Uint8Array) {
    try {
      const { audioContext } = ensureGraph()
      audioBuffer.value = await audioContext.decodeAudioData(arrayBuffer.buffer as ArrayBuffer)
      cachedDuration.value = audioBuffer.value.duration
      cachedProgress.value = 100
      onDurationUpdateEv.trigger()
      play()
    }
    catch (error) {
      console.error('useAudioContextBuffer:playBuffer error:', error)
      throw error
    }
  }

  /**
   * 开始播放音频
   *
   * @example
   * ```ts
   * const { play } = useAudioContextBuffer()
   * play()
   * ```
   */
  function play() {
    if (!audioBuffer.value) {
      return
    }
    const { audioContext } = ensureGraph()
    bufferSource.value?.stop()
    bufferSource.value = createBufferSourceNode(audioBuffer.value)
    bufferSource.value.start(0)

    playing.value = true
    paused.value = false
    ended.value = false

    durationRaw.value = audioBuffer.value.duration
    startFlag.value = audioContext.currentTime
    pauseFlag.value = 0

    if (audioContext.state === 'suspended') {
      audioContext.resume()
    }

    onPlayingEv.trigger()
    resumeFrames()
  }

  /**
   * 暂停播放
   *
   * @param options 淡入淡出选项
   *
   * @example
   * ```ts
   * const { pause } = useAudioContextBuffer()
   * pause()
   * pause({ fade: true, duration: 0.5 })
   * ```
   */
  function pause(options?: AudioContextBufferFadeOptions) {
    const { fade = true, duration = DEFAULT_FADE_DURATION } = options ?? defaultFadeOptions
    if (!graph) {
      return
    }
    const { audioContext, gainNode } = graph
    if (fade) {
      const currentTime = audioContext.currentTime
      gainNode.gain.cancelScheduledValues(currentTime)
      gainNode.gain.setValueAtTime(gainNode.gain.value, currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.0001, currentTime + duration)
      runAfterFade(duration, () => {
        if (!graph) {
          return
        }
        graph.audioContext.suspend()
        pauseFrames()
        pauseFlag.value = graph.audioContext.currentTime - startFlag.value
        playing.value = false
        paused.value = true
        onPausedEv.trigger()
      })
      return
    }
    stopFadeTimer()
    audioContext.suspend()
    pauseFrames()
    pauseFlag.value = audioContext.currentTime - startFlag.value
    playing.value = false
    paused.value = true
    onPausedEv.trigger()
  }

  /**
   * 恢复播放
   *
   * @param options 淡入淡出选项
   *
   * @example
   * ```ts
   * const { resume } = useAudioContextBuffer()
   * resume()
   * resume({ fade: true, duration: 0.5 })
   * ```
   */
  function resume(options?: AudioContextBufferFadeOptions) {
    if (ended.value) {
      play()
      return
    }
    if (!graph) {
      return
    }
    const { fade = true, duration = DEFAULT_FADE_DURATION } = options ?? defaultFadeOptions
    if (fade) {
      const { audioContext, gainNode } = graph
      const currentTime = audioContext.currentTime
      gainNode.gain.cancelScheduledValues(currentTime)
      gainNode.gain.setValueAtTime(0.0001, currentTime)
      gainNode.gain.exponentialRampToValueAtTime(Math.max(volume.value, 0.0001), currentTime + duration)
      runAfterFade(duration, () => {
        if (!graph) {
          return
        }
        graph.audioContext.resume()
        startFlag.value = graph.audioContext.currentTime - pauseFlag.value
        playing.value = true
        paused.value = false
        onPlayingEv.trigger()
        resumeFrames()
      })
      return
    }
    stopFadeTimer()
    graph.audioContext.resume()
    startFlag.value = graph.audioContext.currentTime - pauseFlag.value
    playing.value = true
    paused.value = false
    onPlayingEv.trigger()
    resumeFrames()
  }

  /**
   * 停止播放
   *
   * @example
   * ```ts
   * const { stop } = useAudioContextBuffer()
   * stop()
   * ```
   */
  function stop() {
    stopFadeTimer()
    bufferSource.value?.stop()
    bufferSource.value = null
    pauseFrames()
    pauseFlag.value = 0
    startFlag.value = 0
    currentTimeRaw.value = 0
    progressRaw.value = 0
    playing.value = false
    paused.value = false
    ended.value = true
  }

  /**
   * 切换播放/暂停状态
   *
   * @example
   * ```ts
   * const { toggle } = useAudioContextBuffer()
   * toggle()
   * ```
   */
  function toggle() {
    if (playing.value) {
      pause()
    }
    else {
      resume()
    }
  }

  /**
   * 获取音频频率数据
   *
   * @returns 频率数据数组
   *
   * @example
   * ```ts
   * const { getFrequencyData } = useAudioContextBuffer()
   * const frequencyData = getFrequencyData()
   * ```
   */
  function getFrequencyData() {
    const { analyserNode } = ensureGraph()
    return readFrequencyData(analyserNode)
  }

  /**
   * 设置均衡器频率增益
   *
   * @param index 频率索引
   * @param value 增益值
   *
   * @example
   * ```ts
   * const { setEQFrequency } = useAudioContextBuffer()
   * setEQFrequency(0, 10)
   * ```
   */
  function setEQFrequency(index: number, value: number) {
    setFilterGain(ensureGraph().filters, index, value)
  }

  /**
   * 获取均衡器频率增益
   *
   * @param index 频率索引
   * @returns 增益值
   *
   * @example
   * ```ts
   * const { getEQFrequency } = useAudioContextBuffer()
   * const gain = getEQFrequency(0)
   * ```
   */
  function getEQFrequency(index: number) {
    return getFilterGain(graph?.filters, index)
  }

  /**
   * 获取所有均衡器频率和增益
   *
   * @returns 频率和增益数组
   *
   * @example
   * ```ts
   * const { getEQFrequencies } = useAudioContextBuffer()
   * const eqData = getEQFrequencies()
   * ```
   */
  function getEQFrequencies() {
    return collectEQFrequencies(graph?.filters)
  }

  /**
   * 销毁音频上下文和相关资源
   * 停止播放、暂停逐帧循环、断开所有节点并关闭上下文
   *
   * @example
   * ```ts
   * const { destroy } = useAudioContextBuffer()
   * destroy()
   * ```
   */
  function destroy() {
    stopFadeTimer()
    pauseFrames()
    bufferSource.value?.stop()
    bufferSource.value = null
    playing.value = false
    if (!graph) {
      return
    }
    const { audioContext, gainNode, analyserNode, filterNode } = graph
    graph = null
    gainNode.disconnect()
    filterNode.disconnect()
    analyserNode.disconnect()
    audioContext.close().then(() => {
      status.value = 'closed'
    }).catch((error) => {
      console.error('useAudioContextBuffer:destroy error:', error)
    })
  }

  tryOnScopeDispose(() => {
    destroy()
  })

  return {
    eqFrequencies: EQ_FREQUENCIES,
    get audioContext() {
      return ensureGraph().audioContext
    },
    audioBuffer,
    bufferSource,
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
    status: readonly(status),
    volume: readonly(volume),
    setVolume,
    playbackRate: readonly(playbackRate),
    setPlaybackRate,
    detune: readonly(detune),
    setDetune,
    playing: readonly(playing),
    paused: readonly(paused),
    ended: readonly(ended),
    currentTime,
    currentTimeText,
    setCurrentTime,
    duration,
    durationText,
    progress,
    setProgress,
    cachedDuration: readonly(cachedDuration),
    cachedDurationText,
    cachedProgress: readonly(cachedProgress),
    playBuffer,
    play,
    pause,
    resume,
    stop,
    toggle,
    getFrequencyData,
    setEQFrequency,
    getEQFrequency,
    getEQFrequencies,
    destroy,
    onVolumeUpdate: onVolumeUpdateEv.on,
    onRateUpdate: onRateUpdateEv.on,
    onTimeUpdate: onTimeUpdateEv.on,
    onDurationUpdate: onDurationUpdateEv.on,
    onPlaying: onPlayingEv.on,
    onPaused: onPausedEv.on,
    onEnded: onEndedEv.on,
    onByteTimeDomainData: onByteTimeDomainDataEv.on,
  }
}

/**
 * useAudioContextBuffer 函数的返回类型
 * 包含音频上下文、音频缓冲、节点、状态、方法和事件钩子
 * @example
 * const audio: UseAudioContextBufferReturns = useAudioContextBuffer()
 */
export type UseAudioContextBufferReturns = {
  /** 均衡器频率点（Hz） */
  eqFrequencies: typeof EQ_FREQUENCIES
  /** 音频上下文 */
  audioContext: AudioContext
  /** 解码后的音频缓冲区 */
  audioBuffer: ShallowRef<AudioBuffer | undefined>
  /** 音频缓冲区源节点 */
  bufferSource: ShallowRef<AudioBufferSourceNode | null>
  /** 增益节点 */
  gainNode: GainNode
  /** 分析器节点 */
  analyserNode: AnalyserNode
  /** 均衡器滤波器数组 */
  filters: BiquadFilterNode[]
  /** 均衡器链末端节点 */
  filterNode: BiquadFilterNode
  /** 音频上下文状态（只读，由上下文 statechange 事件同步） */
  status: Readonly<Ref<AudioContextState>>
  /** 音量（0-1，只读，通过 setVolume 修改） */
  volume: Readonly<Ref<number>>
  /** 设置音量（0-1） */
  setVolume: (value: number) => void
  /** 播放速率（只读，通过 setPlaybackRate 修改） */
  playbackRate: Readonly<Ref<number>>
  /** 设置播放速率 */
  setPlaybackRate: (rate: number) => void
  /** 音高偏移（音分，只读，通过 setDetune 修改） */
  detune: Readonly<Ref<number>>
  /** 设置音高偏移（音分） */
  setDetune: (value: number) => void
  /** 是否正在播放（只读） */
  playing: Readonly<Ref<boolean>>
  /** 是否已暂停（只读） */
  paused: Readonly<Ref<boolean>>
  /** 是否已结束（只读） */
  ended: Readonly<Ref<boolean>>
  /** 当前播放时间（秒，保留两位小数） */
  currentTime: ComputedRef<number>
  /** 当前播放时间文本（mm:ss） */
  currentTimeText: ComputedRef<string>
  /** 设置当前播放时间（秒） */
  setCurrentTime: (time: number) => void
  /** 音频总时长（秒，保留两位小数） */
  duration: ComputedRef<number>
  /** 音频总时长文本（mm:ss） */
  durationText: ComputedRef<string>
  /** 播放进度（0-100，取整） */
  progress: ComputedRef<number>
  /** 设置播放进度（0-100） */
  setProgress: (val: number) => void
  /** 已缓存时长（秒，只读） */
  cachedDuration: Readonly<Ref<number>>
  /** 已缓存时长文本（mm:ss） */
  cachedDurationText: ComputedRef<string>
  /** 已缓存进度（0-100，只读） */
  cachedProgress: Readonly<Ref<number>>
  /** 解码并播放音频缓冲区 */
  playBuffer: (arrayBuffer: Uint8Array) => Promise<void>
  /** 开始播放 */
  play: () => void
  /** 暂停播放，支持淡入淡出 */
  pause: (options?: AudioContextBufferFadeOptions) => void
  /** 恢复播放，支持淡入淡出 */
  resume: (options?: AudioContextBufferFadeOptions) => void
  /** 停止播放并重置进度 */
  stop: () => void
  /** 切换播放/暂停状态 */
  toggle: () => void
  /** 获取频率数据（0-255） */
  getFrequencyData: () => Uint8Array
  /** 设置均衡器频率增益 */
  setEQFrequency: (index: number, value: number) => void
  /** 获取均衡器频率增益 */
  getEQFrequency: (index: number) => number
  /** 获取所有均衡器频率和增益 */
  getEQFrequencies: () => { frequency: number, gain: number }[]
  /** 销毁音频上下文和相关资源 */
  destroy: () => void
  /** 音量变化事件 */
  onVolumeUpdate: EventHookOn<void>
  /** 播放速率变化事件 */
  onRateUpdate: EventHookOn<void>
  /** 播放进度更新事件 */
  onTimeUpdate: EventHookOn<void>
  /** 总时长变化事件 */
  onDurationUpdate: EventHookOn<void>
  /** 开始播放事件 */
  onPlaying: EventHookOn<void>
  /** 暂停事件 */
  onPaused: EventHookOn<void>
  /** 播放结束事件 */
  onEnded: EventHookOn<void>
  /** 时域数据更新事件 */
  onByteTimeDomainData: EventHookOn<Uint8Array>
}
