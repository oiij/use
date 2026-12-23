import type { UseRafFnCallbackArguments } from '@vueuse/core'
import { createEventHook, useRafFn } from '@vueuse/core'
import { computed, ref } from 'vue'
import { asMultiArgEventHook, clampVolume, formatTime, MIN_VOLUME_CACHE, nanAble } from './_audio-shared'

/**
 * HTMLAudioElement 播放状态工厂函数的配置选项
 * 用于在 useAudio 和 useAudioContext 之间共享 ref 状态、事件钩子、进度/音量控制逻辑
 */
export type CreateAudioElementPlaybackOptions = {
  /**
   * 获取 HTMLAudioElement 实例
   * 以函数形式传入，使声音元素可以延后到真正使用时才创建（SSR 下不会被构造）
   */
  getAudioElement: () => HTMLAudioElement
  /** 初始音量（0-1），默认为 1 */
  defaultVolume?: number
  /** 初始播放速率，默认为 1 */
  defaultPlaybackRate?: number
  /** 时间更新格式化函数，默认为 (time) => time */
  timeUpdateFormat?: (time: number) => number
  /**
   * 音量实际写入底层媒体的回调
   * - useAudio 传入 (v) => { getAudioElement().volume = v }
   * - useAudioContext 传入 (v) => { gainNode.gain.setValueAtTime(...) }
   */
  applyVolume?: (volume: number) => void
}

/**
 * 创建基于 HTMLAudioElement 的共享播放状态、事件钩子、控制方法和 RAF 循环
 * 消除 useAudio 和 useAudioContext 之间重复的 ref 状态定义与事件逻辑
 *
 * @param options 配置选项
 * @returns 可复用的状态、事件钩子、方法和 RAF 控制器
 *
 * @example
 * ```ts
 * // useAudio 中的用法
 * let audioElement: HTMLAudioElement | null = null
 * const getAudioElement = () => (audioElement ??= new Audio())
 * const playback = createAudioElementPlayback({
 *   getAudioElement,
 *   defaultVolume: 0.8,
 *   applyVolume: (v) => { getAudioElement().volume = v },
 * })
 * ```
 *
 * @example
 * ```ts
 * // useAudioContext 中的用法
 * const playback = createAudioElementPlayback({
 *   getAudioElement: () => ensureGraph().audioElement,
 *   applyVolume: (v) => {
 *     const { audioContext, gainNode } = ensureGraph()
 *     gainNode.gain.setValueAtTime(v, audioContext.currentTime)
 *   },
 * })
 * ```
 */
export function createAudioElementPlayback(options: CreateAudioElementPlaybackOptions) {
  const {
    getAudioElement,
    defaultVolume = 1,
    defaultPlaybackRate = 1,
    timeUpdateFormat = (time: number) => time,
    applyVolume,
  } = options

  // ====== 事件钩子 ======
  const onVolumeUpdateEv = asMultiArgEventHook<[HTMLAudioElement, number]>(createEventHook())
  const onMutedEv = asMultiArgEventHook<[HTMLAudioElement]>(createEventHook())
  const onRateUpdateEv = asMultiArgEventHook<[HTMLAudioElement]>(createEventHook())
  const onPlayingEv = asMultiArgEventHook<[HTMLAudioElement]>(createEventHook())
  const onPausedEv = asMultiArgEventHook<[HTMLAudioElement]>(createEventHook())
  const onEndedEv = asMultiArgEventHook<[HTMLAudioElement]>(createEventHook())
  const onTimeUpdateEv = asMultiArgEventHook<[HTMLAudioElement, number]>(createEventHook())
  const onTimeUpdateRafEv = asMultiArgEventHook<[HTMLAudioElement, { currentTime: number, progress: number }, UseRafFnCallbackArguments]>(createEventHook())
  const onDurationUpdateEv = asMultiArgEventHook<[HTMLAudioElement, number]>(createEventHook())

  // ====== 共享 ref 状态 ======
  const volumeRef = ref(defaultVolume)
  let volumeCache: number = defaultVolume
  const muted = computed(() => volumeRef.value === 0)

  const playbackRateRef = ref(defaultPlaybackRate)

  const playingRef = ref(false)
  const pausedRef = ref(false)
  const endedRef = ref(false)

  const urlRef = ref<string>()

  const currentTimeRef = ref(0)
  const currentTimeText = computed(() => formatTime(currentTimeRef.value))

  const progressRef = ref(0)

  const durationRef = ref(0)
  const durationText = computed(() => formatTime(durationRef.value))

  const cachedDurationRef = ref(0)
  const cachedDurationText = computed(() => formatTime(cachedDurationRef.value))
  const cachedProgressRef = ref(0)

  // ====== 共享方法 ======
  function setVolume(volume: number) {
    const clampedVolume = clampVolume(volume)
    applyVolume?.(clampedVolume)
    volumeRef.value = clampedVolume
    onVolumeUpdateEv.trigger(getAudioElement(), clampedVolume)
  }

  function setMuted(mutedFlag = true) {
    if (mutedFlag) {
      volumeCache = Math.max(MIN_VOLUME_CACHE, volumeRef.value)
      onMutedEv.trigger(getAudioElement())
      setVolume(0)
    }
    else {
      setVolume(volumeCache)
    }
  }

  function toggleMute() {
    setMuted(!muted.value)
  }

  function setPlaybackRate(playbackRate: number) {
    getAudioElement().playbackRate = playbackRate
  }

  function setCurrentTime(time: number) {
    getAudioElement().currentTime = time
    currentTimeAndProgressEffect()
  }

  function setProgress(progress: number) {
    const element = getAudioElement()
    const currentTime = Number(((progress / 100) * element.duration).toFixed(2))
    element.currentTime = nanAble(currentTime)
    currentTimeAndProgressEffect()
  }

  function currentTimeAndProgressEffect() {
    const element = getAudioElement()
    const duration = element.duration
    const currentTime = timeUpdateFormat(element.currentTime)
    currentTimeRef.value = currentTime
    const progress = duration > 0 ? Number(((currentTime / duration) * 100).toFixed(2)) : 0
    progressRef.value = nanAble(progress)
  }

  // ====== RAF 循环 ======
  const { resume: rafResume, pause: rafPause } = useRafFn((arg) => {
    const element = getAudioElement()
    currentTimeAndProgressEffect()
    onTimeUpdateRafEv.trigger(element, {
      currentTime: currentTimeRef.value,
      progress: progressRef.value,
    }, arg)
  }, { immediate: false })

  // ====== 事件处理函数 ======
  function onRateChange() {
    const element = getAudioElement()
    playbackRateRef.value = element.playbackRate
    onRateUpdateEv.trigger(element)
  }

  function onPlaying() {
    playingRef.value = true
    pausedRef.value = false
    endedRef.value = false
    rafResume()
    onPlayingEv.trigger(getAudioElement())
  }

  function onPause() {
    playingRef.value = false
    pausedRef.value = true
    endedRef.value = false
    rafPause()
    onPausedEv.trigger(getAudioElement())
  }

  function onEnded() {
    playingRef.value = false
    pausedRef.value = false
    endedRef.value = true
    rafPause()
    onEndedEv.trigger(getAudioElement())
  }

  function onTimeUpdate() {
    onTimeUpdateEv.trigger(getAudioElement(), currentTimeRef.value)
  }

  function onDurationChange() {
    const element = getAudioElement()
    durationRef.value = nanAble(element.duration)
    onDurationUpdateEv.trigger(element, durationRef.value)
  }

  function onCanplay() {
    const element = getAudioElement()
    // 尚未产生缓存区间时 buffered.length 为 0，直接取 end(-1) 会抛 IndexSizeError
    const bufferedLength = element.buffered.length
    const duration = bufferedLength > 0 ? element.buffered.end(bufferedLength - 1) : 0
    cachedDurationRef.value = nanAble(duration)
    cachedProgressRef.value = nanAble(element.duration > 0 ? Number((duration / element.duration * 100).toFixed(2)) : 0)
  }

  return {
    // 状态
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
    // 事件钩子
    onVolumeUpdateEv,
    onMutedEv,
    onRateUpdateEv,
    onPlayingEv,
    onPausedEv,
    onEndedEv,
    onTimeUpdateEv,
    onTimeUpdateRafEv,
    onDurationUpdateEv,
    // 方法
    setVolume,
    setMuted,
    toggleMute,
    setPlaybackRate,
    setCurrentTime,
    setProgress,
    currentTimeAndProgressEffect,
    // RAF
    rafResume,
    rafPause,
    // 事件处理函数
    onRateChange,
    onPlaying,
    onPause,
    onEnded,
    onTimeUpdate,
    onDurationChange,
    onCanplay,
  }
}

/** 工厂函数的返回类型，用于在 useAudio / useAudioContext 中声明 */
export type AudioElementPlayback = ReturnType<typeof createAudioElementPlayback>
