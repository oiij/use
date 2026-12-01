import type { EventHookOn } from '@vueuse/core'
import type { LoadingManager as LoadingManagerType } from 'three'
import type { ComputedRef, Ref } from 'vue'
import { LoadingManager } from 'three'
import { useLoadingState } from './_loading'
import { useDisposable } from './_utils'

/**
 * 加载进度信息
 */
export type LoadingProgress = {
  /** 当前资源地址 */
  url: string
  /** 已加载数量 */
  loaded: number
  /** 总数量 */
  total: number
}

/**
 * useLoadingManager 返回类型
 */
export type UseLoadingManagerReturns = {
  /** 加载管理器实例 */
  manager: LoadingManagerType
  /** 是否加载中 */
  loading: Ref<boolean>
  /** 是否全部加载完成 */
  complete: Ref<boolean>
  /** 已加载数量 */
  loaded: Ref<number>
  /** 总数量 */
  total: Ref<number>
  /** 加载进度（0 - 1） */
  progress: ComputedRef<number>
  /** 加载失败的资源地址 */
  error: Ref<string | null>
  /** 开始加载事件 */
  onStart: EventHookOn<[LoadingProgress]>
  /** 全部加载完成事件 */
  onLoad: EventHookOn<[]>
  /** 加载进度事件 */
  onProgress: EventHookOn<[LoadingProgress]>
  /** 加载错误事件 */
  onError: EventHookOn<[string]>
}

/**
 * 使用加载管理器跟踪多个资源的整体加载状态
 *
 * 传入已有管理器时会保留并链式调用其原有回调，组件卸载后自动恢复。
 *
 * @param manager - 已有的加载管理器，省略时自动创建
 * @returns 加载管理器、整体加载状态与事件钩子
 *
 * @example
 * ```ts
 * import { useLoadingManager } from '@oiij/three-js/utils'
 * import { TextureLoader } from 'three'
 *
 * const { manager, progress, onProgress } = useLoadingManager()
 *
 * onProgress(({ url, loaded, total }) => {
 *   console.log(url, loaded, total)
 * })
 *
 * const loader = new TextureLoader(manager)
 * ```
 */
export function useLoadingManager(manager?: LoadingManagerType): UseLoadingManagerReturns {
  const instance = manager ?? new LoadingManager()
  const previous = {
    onStart: instance.onStart,
    onLoad: instance.onLoad,
    onProgress: instance.onProgress,
    onError: instance.onError,
  }

  const {
    loading,
    complete,
    loaded: loadedCount,
    total: totalCount,
    progress,
    error,
    onStartEvent,
    onLoadEvent,
    onProgressEvent,
    onErrorEvent,
  } = useLoadingState<void, string, LoadingProgress, LoadingProgress>()

  instance.onStart = (url, loaded, total) => {
    loading.value = true
    complete.value = false
    onStartEvent.trigger({ url, loaded, total })
    previous.onStart?.(url, loaded, total)
  }

  instance.onLoad = () => {
    loading.value = false
    complete.value = true
    onLoadEvent.trigger()
    previous.onLoad()
  }

  instance.onProgress = (url, loaded, total) => {
    loading.value = true
    complete.value = false
    loadedCount.value = loaded
    totalCount.value = total
    onProgressEvent.trigger({ url, loaded, total })
    previous.onProgress(url, loaded, total)
  }

  instance.onError = (url) => {
    loading.value = false
    error.value = url
    onErrorEvent.trigger(url)
    previous.onError(url)
  }

  useDisposable(() => {
    instance.onStart = previous.onStart
    instance.onLoad = previous.onLoad
    instance.onProgress = previous.onProgress
    instance.onError = previous.onError
  })

  return {
    manager: instance,
    loading,
    complete,
    loaded: loadedCount,
    total: totalCount,
    progress,
    error,
    onStart: onStartEvent.on,
    onLoad: onLoadEvent.on,
    onProgress: onProgressEvent.on,
    onError: onErrorEvent.on,
  }
}
