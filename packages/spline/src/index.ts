import type { EventHookOn } from '@vueuse/core'
import type { ComputedRef, MaybeRefOrGetter, Ref, ShallowRef } from 'vue'
import { Application } from '@splinetool/runtime'
import { createEventHook, useElementSize } from '@vueuse/core'
import { computed, onUnmounted, shallowRef, toValue, watch } from 'vue'

const isClient = typeof window !== 'undefined' && typeof document !== 'undefined'

/**
 * Spline Application 构造选项
 */
export type SplineApplicationOptions = NonNullable<ConstructorParameters<typeof Application>[1]>

/**
 * Spline 选项类型
 */
export type UseSplineOptions = {
  /**
   * 场景 URL，变化时自动重新加载
   */
  scene?: MaybeRefOrGetter<string | undefined>
  /**
   * 是否自动加载场景
   *
   * 为 `false` 时需手动调用 `load` 或 `reload`。
   * @default true
   */
  autoLoad?: boolean
  /**
   * 场景变量，作为 `Application.load` 的第二个参数
   */
  variables?: MaybeRefOrGetter<Record<string, string | number | boolean> | undefined>
  /**
   * 加载场景时的 fetch 选项
   */
  fetchOptions?: RequestInit
  /**
   * Spline Application 构造选项
   *
   * 可配置 `renderMode`、`renderer`、`wasmPath`、`htmlContentMode`。
   */
  applicationOptions?: SplineApplicationOptions
}

/**
 * useSpline 返回类型
 */
export type UseSplineReturns = {
  /**
   * Spline 应用实例
   */
  app: ShallowRef<Application | undefined>
  /**
   * 是否加载中
   */
  isLoading: ShallowRef<boolean>
  /**
   * 最近一次加载错误
   */
  error: ShallowRef<Error | null>
  /**
   * Spline 应用是否已创建
   */
  ready: ComputedRef<boolean>
  /**
   * 容器宽度
   */
  width: Readonly<Ref<number>>
  /**
   * 容器高度
   */
  height: Readonly<Ref<number>>
  /**
   * 加载场景
   */
  load: (sceneUrl?: string) => Promise<Application | undefined>
  /**
   * 重新加载当前场景
   */
  reload: () => Promise<Application | undefined>
  /**
   * 手动设置画布尺寸
   */
  setSize: (width: number, height: number) => void
  /**
   * 销毁应用与画布，可重复调用
   */
  dispose: () => void
  /**
   * 应用创建事件
   */
  onCreated: EventHookOn<[Application]>
  /**
   * 场景加载完成事件
   */
  onLoaded: EventHookOn<[Application]>
  /**
   * 加载错误事件
   */
  onError: EventHookOn<[Error]>
  /**
   * 销毁事件
   */
  onDisposed: EventHookOn<[]>
}

/**
 * 使用 Spline 加载 3D 场景
 *
 * `templateRef` 可以指向容器元素或 `<canvas>` 元素：指向容器时会在内部创建并挂载画布，
 * 指向 `<canvas>` 时直接复用该元素。场景 URL 变化时会自动重新加载，
 * 并复用已创建的 `Application` 实例以避免 WebGL 上下文泄漏。
 *
 * `load` 支持并发调用，只有最后一次生效；失败时通过返回值与 `onError` 暴露，
 * 不会抛出未处理的 Promise 异常。`dispose` 之后仍可再次 `load`。
 *
 * @param templateRef - Spline 容器或画布的模板引用
 * @param options - Spline 选项
 * @returns Spline 实例、加载状态与事件钩子
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { useSpline } from '@oiij/spline'
 * import { useTemplateRef } from 'vue'
 *
 * const sceneUrl = 'https://prod.spline.design/<id>/scene.splinecode'
 * const { isLoading, error, onLoaded } = useSpline(useTemplateRef('canvas'), {
 *   scene: sceneUrl,
 * })
 *
 * onLoaded((app) => {
 *   console.log('场景加载完成', app)
 * })
 * </script>
 *
 * <template>
 *   <div ref="canvas" style="width: 100%; height: 400px;" />
 *   <div v-if="isLoading">Loading...</div>
 *   <div v-if="error">{{ error.message }}</div>
 * </template>
 * ```
 */
export function useSpline(
  templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: UseSplineOptions,
): UseSplineReturns {
  const {
    scene,
    autoLoad = true,
    variables,
    fetchOptions,
    applicationOptions,
  } = options ?? {}

  const app = shallowRef<Application>()
  const isLoading = shallowRef(false)
  const error = shallowRef<Error | null>(null)
  const ready = computed(() => app.value !== undefined)

  const onCreatedEvent = createEventHook<[Application]>()
  const onLoadedEvent = createEventHook<[Application]>()
  const onErrorEvent = createEventHook<[Error]>()
  const onDisposedEvent = createEventHook<[]>()

  const { width, height } = useElementSize(templateRef)

  let canvasEl: HTMLCanvasElement | null = null
  let ownsCanvas = false
  let loadedUrl: string | undefined
  let requestId = 0
  let unmounted = false

  /**
   * 获取或创建画布并挂载到容器
   */
  function ensureCanvas(container: HTMLElement): HTMLCanvasElement {
    if (container instanceof HTMLCanvasElement) {
      canvasEl = container
      ownsCanvas = false
      return canvasEl
    }

    if (!canvasEl) {
      const canvas = document.createElement('canvas')
      canvas.style.display = 'block'
      canvas.style.width = '100%'
      canvas.style.height = '100%'
      canvasEl = canvas
      ownsCanvas = true
    }

    if (canvasEl.parentElement !== container)
      container.appendChild(canvasEl)

    return canvasEl
  }

  /**
   * 加载场景
   *
   * 复用已创建的 `Application`；并发调用时只有最后一次生效。
   *
   * @param sceneUrl - 场景 URL，缺省时使用 `scene`
   * @returns 加载完成的应用实例，失败或未就绪时返回 `undefined`
   *
   * @example
   * ```ts
   * const { load } = useSpline(canvasRef, { autoLoad: false })
   * await load('https://prod.spline.design/<id>/scene.splinecode')
   * ```
   */
  async function load(sceneUrl?: string): Promise<Application | undefined> {
    if (!isClient || unmounted)
      return

    const url = sceneUrl ?? toValue(scene)
    const container = toValue(templateRef)
    if (!url || !container)
      return

    const canvas = ensureCanvas(container)

    const token = ++requestId
    isLoading.value = true
    error.value = null

    try {
      let instance = app.value
      if (!instance) {
        instance = new Application(canvas, applicationOptions)
        app.value = instance
        onCreatedEvent.trigger(instance)
      }

      await instance.load(url, toValue(variables), fetchOptions)
      if (token !== requestId)
        return

      loadedUrl = url
      onLoadedEvent.trigger(instance)
      return instance
    }
    catch (err) {
      if (token !== requestId)
        return

      const e = err instanceof Error ? err : new Error(String(err))
      error.value = e
      onErrorEvent.trigger(e)
      return undefined
    }
    finally {
      if (token === requestId)
        isLoading.value = false
    }
  }

  /**
   * 重新加载当前场景
   *
   * @returns 加载完成的应用实例，失败或未就绪时返回 `undefined`
   *
   * @example
   * ```ts
   * const { reload } = useSpline(canvasRef)
   * await reload()
   * ```
   */
  function reload(): Promise<Application | undefined> {
    return load(toValue(scene))
  }

  /**
   * 手动设置画布尺寸
   *
   * 调用后 Spline 将不再自动跟随窗口尺寸变化。
   *
   * @param width - 宽度（CSS 像素）
   * @param height - 高度（CSS 像素）
   *
   * @example
   * ```ts
   * const { setSize } = useSpline(canvasRef)
   * setSize(800, 600)
   * ```
   */
  function setSize(width: number, height: number) {
    app.value?.setSize(width, height)
  }

  /**
   * 销毁应用与画布
   *
   * 可重复调用；销毁后可再次调用 `load` 重新创建实例。
   *
   * @example
   * ```ts
   * const { dispose } = useSpline(canvasRef)
   * dispose()
   * ```
   */
  function dispose() {
    if (!app.value && !canvasEl)
      return

    requestId++
    isLoading.value = false
    error.value = null

    const instance = app.value
    app.value = undefined
    instance?.dispose()

    if (ownsCanvas)
      canvasEl?.remove()

    canvasEl = null
    ownsCanvas = false
    loadedUrl = undefined

    onDisposedEvent.trigger()
  }

  watch(
    () => ({ url: toValue(scene), container: toValue(templateRef) }),
    ({ url, container }, previous) => {
      if (unmounted || !autoLoad || !container)
        return

      if (previous?.container && container !== previous.container)
        dispose()

      if (!url || url === loadedUrl)
        return

      void load(url)
    },
    { immediate: true, flush: 'post' },
  )

  onUnmounted(() => {
    unmounted = true
    dispose()
    onCreatedEvent.clear()
    onLoadedEvent.clear()
    onErrorEvent.clear()
    onDisposedEvent.clear()
  })

  return {
    app,
    isLoading,
    error,
    ready,
    width,
    height,
    load,
    reload,
    setSize,
    dispose,
    onCreated: onCreatedEvent.on,
    onLoaded: onLoadedEvent.on,
    onError: onErrorEvent.on,
    onDisposed: onDisposedEvent.on,
  }
}
