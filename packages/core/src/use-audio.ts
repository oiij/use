import type { EventHookOn, UseRafFnCallbackArguments } from '@vueuse/core'
import type { ComputedRef, Ref } from 'vue'
import { tryOnScopeDispose, useEventListener } from '@vueuse/core'
import { readonly } from 'vue'
import { createAudioElementPlayback } from './_audio-element-playback'

/**
 * 音频配置选项
 * @example
 * const options: UseAudioOptions = {
 *   volume: 0.7,
 *   playbackRate: 1.0,
 *   autoPlay: false,
 *   loop: true,
 *   timeUpdateFormat: (time) => Math.floor(time)
 * }
 */
export type UseAudioOptions = {
  /** 音量（0-1），默认为 1 */
  volume?: number
  /** 播放速率，默认为 1 */
  playbackRate?: number
  /** 是否自动播放，默认为 true */
  autoPlay?: boolean
  /** 是否循环播放，默认为 true */
  loop?: boolean
  /** 时间更新格式化函数，默认为 (time) => time */
  timeUpdateFormat?: (time: number) => number
}

/**
 * 音频控制组合式函数
 * 提供音频播放控制、音量管理、进度控制等功能
 *
 * @param src 音频源地址
 * @param options 配置选项
 * @returns 音频控制对象
 *
 * @example
 * // 基本用法
 * const audio = useAudio('https://example.com/audio.mp3', {
 *   volume: 0.7,
 *   autoPlay: false,
 *   loop: true
 * })
 *
 * audio.play('https://example.com/audio.mp3')
 * audio.pause()
 * audio.setVolume(0.5)
 *
 * @example
 * // 监听事件
 * const { onPlaying, onPaused, onEnded } = useAudio()
 *
 * onPlaying(() => {
 *   console.log('音频开始播放')
 * })
 */
export function useAudio(src?: string, options?: UseAudioOptions): UseAudioReturns {
  const { autoPlay = true, loop = true, volume, playbackRate, timeUpdateFormat } = options ?? {}

  const audioElement = new Audio()
  audioElement.crossOrigin = 'anonymous'
  audioElement.autoplay = autoPlay
  audioElement.loop = loop

  if (src) {
    audioElement.src = src
    audioElement.load()
  }

  const playback = createAudioElementPlayback({
    audioElement,
    defaultVolume: volume,
    defaultPlaybackRate: playbackRate,
    timeUpdateFormat,
    applyVolume: (v) => { audioElement.volume = v },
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

  /**
   * 播放音频
   * 加载并播放指定 URL 的音频文件
   * @param url 音频地址
   * @example
   * play('https://example.com/audio.mp3')
   */
  async function play(url: string) {
    stop()
    urlRef.value = url
    audioElement.src = url
    audioElement.load()
    await audioElement.play()
  }

  /**
   * 停止音频
   * 停止播放并重置到开始位置
   * @example
   * stop() // 停止播放
   */
  function stop() {
    audioElement.currentTime = 0
    audioElement.pause()
  }

  /**
   * 暂停音频
   * 暂停当前播放
   * @example
   * pause() // 暂停播放
   */
  function pause() {
    if (audioElement.paused) {
      return
    }
    audioElement.pause()
  }

  /**
   * 恢复播放
   * 从暂停位置恢复播放
   * @example
   * resume() // 恢复播放
   */
  function resume() {
    if (!audioElement.paused) {
      return
    }
    audioElement.play()
  }

  /**
   * 切换播放/暂停状态
   * 根据当前状态切换播放或暂停
   * @example
   * toggle() // 切换播放/暂停
   */
  function toggle() {
    audioElement.paused ? resume() : pause()
  }

  useEventListener(audioElement, 'ratechange', onRateChange)
  useEventListener(audioElement, 'playing', onPlaying)
  useEventListener(audioElement, 'pause', onPause)
  useEventListener(audioElement, 'ended', onEnded)
  useEventListener(audioElement, 'timeupdate', onTimeUpdate)
  useEventListener(audioElement, 'durationchange', onDurationChange)
  useEventListener(audioElement, 'canplay', onCanplay)

  /**
   * 销毁音频元素
   * 清理音频资源
   * @example
   * destroy() // 销毁音频元素
   */
  function destroy() {
    audioElement.remove()
  }

  tryOnScopeDispose(() => {
    destroy()
  })

  return {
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
 * useAudio 函数的返回类型
 * 包含音频元素、状态、方法和事件钩子
 * @example
 * const audio: UseAudioReturns = useAudio('https://example.com/audio.mp3')
 */
export type UseAudioReturns = {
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
  /** 暂停播放 */
  pause: () => void
  /** 恢复播放 */
  resume: () => void
  /** 停止播放并重置进度 */
  stop: () => void
  /** 切换播放/暂停状态 */
  toggle: () => void
  /** 音量变化事件 */
  onVolumeUpdate: EventHookOn<[HTMLAudioElement, number]>
  /** 静音状态变化事件 */
  onMuted: EventHookOn<[HTMLAudioElement]>
  /** 播放速率变化事件 */
  onRateUpdate: EventHookOn<[HTMLAudioElement]>
  /** 播放进度更新事件 */
  onTimeUpdate: EventHookOn<[HTMLAudioElement, number]>
  /** 基于 RAF 的播放进度更新事件 */
  onTimeUpdateRaf: EventHookOn<[HTMLAudioElement, { currentTime: number, progress: number }, UseRafFnCallbackArguments]>
  /** 总时长变化事件 */
  onDurationUpdate: EventHookOn<[HTMLAudioElement, number]>
  /** 开始播放事件 */
  onPlaying: EventHookOn<[HTMLAudioElement]>
  /** 暂停事件 */
  onPaused: EventHookOn<[HTMLAudioElement]>
  /** 播放结束事件 */
  onEnded: EventHookOn<[HTMLAudioElement]>
}
