import type { EventHookOn } from '@vueuse/core'
import type { Loader, LoadingManager } from 'three'
import type { ComputedRef, Ref, ShallowRef } from 'vue'
import { LoadingManager as LoadingManagerImpl } from 'three'
import { useLoadingState } from './_loading'

/**
 * 加载器构造器
 */
export type LoaderConstructor<T> = new (manager?: LoadingManager) => Loader<T>

/**
 * useLoader 选项
 */
export type UseLoaderOptions = {
  /** 加载管理器 */
  manager?: LoadingManager
  /**
   * 是否手动加载，开启后需自行调用 `load()`
   * @default false
   */
  manual?: boolean
}

/**
 * useLoader 返回类型
 */
export type UseLoaderReturns<T> = {
  /** 加载管理器 */
  manager: LoadingManager
  /** 加载器实例 */
  loader: Loader<T>
  /** 是否加载中 */
  loading: Ref<boolean>
  /** 是否加载完成 */
  complete: Ref<boolean>
  /** 已加载字节数 */
  loaded: Ref<number>
  /** 总字节数 */
  total: Ref<number>
  /** 加载进度（0 - 1） */
  progress: ComputedRef<number>
  /** 加载结果 */
  data: ShallowRef<T | null>
  /** 加载错误 */
  error: ShallowRef<Error | null>
  /** 加载资源 */
  load: (path?: string) => Promise<T>
  /** 加载完成事件 */
  onLoad: EventHookOn<[T]>
  /** 加载进度事件 */
  onProgress: EventHookOn<[ProgressEvent]>
  /** 加载错误事件 */
  onError: EventHookOn<[Error]>
}

/**
 * 使用加载器加载资源
 *
 * @param LoaderClass - 加载器构造器，例如 `TextureLoader`
 * @param path - 加载路径，传入后自动开始加载
 * @param options - 加载器选项
 * @returns 加载器实例、加载状态与事件钩子
 *
 * @example
 * ```ts
 * import { useLoader } from '@oiij/three-js/utils'
 * import { TextureLoader } from 'three'
 *
 * const { data, loading, progress, onLoad, onError } = useLoader(TextureLoader, '/texture.jpg')
 *
 * onLoad((texture) => {
 *   material.map = texture
 * })
 * onError(error => console.error(error))
 * ```
 */
export function useLoader<T>(LoaderClass: LoaderConstructor<T>, path?: string, options?: UseLoaderOptions): UseLoaderReturns<T> {
  const { manager = new LoadingManagerImpl(), manual = false } = options ?? {}
  const loader = new LoaderClass(manager)
  const {
    loading,
    complete,
    loaded,
    total,
    progress,
    data,
    error,
    onLoadEvent,
    onProgressEvent,
    onErrorEvent,
  } = useLoadingState<T, Error, ProgressEvent, void>()

  let token = 0

  /**
   * 加载资源
   *
   * @param target - 加载路径，省略时使用初始化时传入的路径
   * @returns 加载结果
   *
   * @example
   * ```ts
   * const { load } = useLoader(TextureLoader, undefined, { manual: true })
   * const texture = await load('/texture.jpg')
   * ```
   */
  function load(target?: string): Promise<T> {
    const url = target ?? path
    if (!url) {
      const err = new Error('[useLoader] 缺少加载路径')
      error.value = err
      onErrorEvent.trigger(err)
      return Promise.reject(err)
    }

    const current = ++token
    loading.value = true
    complete.value = false
    data.value = null
    error.value = null

    return new Promise<T>((resolve, reject) => {
      loader.load(url, (result) => {
        if (current !== token)
          return
        loading.value = false
        complete.value = true
        data.value = result
        onLoadEvent.trigger(result)
        resolve(result)
      }, (event) => {
        if (current !== token)
          return
        loaded.value = event.loaded
        total.value = event.total
        onProgressEvent.trigger(event)
      }, (err) => {
        if (current !== token)
          return
        const normalized = err instanceof Error ? err : new Error(String(err))
        loading.value = false
        error.value = normalized
        onErrorEvent.trigger(normalized)
        reject(normalized)
      })
    })
  }

  if (!manual)
    load().catch(() => {})

  return {
    manager,
    loader,
    loading,
    complete,
    loaded,
    total,
    progress,
    data,
    error,
    load,
    onLoad: onLoadEvent.on,
    onProgress: onProgressEvent.on,
    onError: onErrorEvent.on,
  }
}
