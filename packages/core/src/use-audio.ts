import type { UseRafFnCallbackArguments } from '@vueuse/core'
import type { ComputedRef, Ref } from 'vue'
import type { MultiArgEventOn } from './_audio-shared'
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
  /**
   * 音频元素的 CORS 属性，默认为 `'anonymous'`
   *
   * 跨域音频在开启 `'anonymous'` 后需要服务端返回 `Access-Control-Allow-Origin`；
   * 服务端未配置该响应头时请设为 `null`，否则音频加载会失败
   */
  crossOrigin?: '' | 'anonymous' | 'use-credentials' | null
}

/**
 * 音频控制组合式函数
 * 提供音频播放控制、音量管理、进度控制等功能
 *
 * 音频元素会在首次使用时才创建，因此在 SSR 环境调用本身不会触发浏览器 API；
 * 服务端渲染时请避免在 setup 中直接调用 play() 等方法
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
  const { autoPlay = true, loop = true, volume, playbackRate, timeUpdateFormat, crossOrigin = 'anonymous' } = options ?? {}

  /** 真实音频元素，延后创建，SSR 下保持为 null */
  let element: HTMLAudioElement | null = null

  /**
   * 获取音频元素，不存在时创建并绑定初始属性与事件
   * @returns 已就绪的 HTMLAudioElement
   */
  function getAudioElement(): HTMLAudioElement {
    if (element) {
      return element
    }
    if (typeof Audio === 'undefined') {
      throw new Error('useAudio 需要在浏览器环境中使用，服务端渲染请放到 onMounted 或 ClientOnly 内调用')
    }
    const created = new Audio()
    if (crossOrigin !== null) {
      created.crossOrigin = crossOrigin
    }
    created.autoplay = autoPlay
    created.loop = loop
    if (src) {
      created.src = src
      created.load()
    }
    element = created
    bindElementEvents(created)
    return created
  }

  const playback = createAudioElementPlayback({
    getAudioElement,
    defaultVolume: volume,
    defaultPlaybackRate: playbackRate,
    timeUpdateFormat,
    applyVolume: (v) => { getAudioElement().volume = v },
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
   * 绑定音频元素事件
   * 只在元素首次创建时执行一次，预览与事件钩子保持一一对应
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
   * 播放音频
   * 加载并播放指定 URL 的音频文件
   * @param url 音频地址
   * @example
   * play('https://example.com/audio.mp3')
   */
  async function play(url: string) {
    stop()
    urlRef.value = url
    const target = getAudioElement()
    target.src = url
    target.load()
    await target.play()
  }

  /**
   * 停止音频
   * 停止播放并重置到开始位置，元素尚未创建时为空操作
   * @example
   * stop() // 停止播放
   */
  function stop() {
    if (!element) {
      return
    }
    element.currentTime = 0
    element.pause()
  }

  /**
   * 暂停音频
   * 暂停当前播放
   * @example
   * pause() // 暂停播放
   */
  function pause() {
    if (!element || element.paused) {
      return
    }
    element.pause()
  }

  /**
   * 恢复播放
   * 从暂停位置恢复播放
   * @example
   * resume() // 恢复播放
   */
  function resume() {
    if (!element || !element.paused) {
      return
    }
    element.play().catch(() => {})
  }

  /**
   * 切换播放/暂停状态
   * 根据当前状态切换播放或暂停
   * @example
   * toggle() // 切换播放/暂停
   */
  function toggle() {
    if (!element) {
      return
    }
    element.paused ? resume() : pause()
  }

  /**
   * 销毁音频元素
   * 停止播放、释放媒体资源并移除元素引用
   * @example
   * destroy() // 销毁音频元素
   */
  function destroy() {
    if (!element) {
      return
    }
    const target = element
    element = null
    target.pause()
    target.removeAttribute('src')
    // 主动 load 一次，促使浏览器释放已缓冲的媒体数据
    target.load()
    target.remove()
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
    destroy,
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
  /** 销毁音频元素并释放媒体资源 */
  destroy: () => void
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
