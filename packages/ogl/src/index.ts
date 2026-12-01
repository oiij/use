import type { EventHookOn, UseRafFnCallbackArguments } from '@vueuse/core'
import type { CameraOptions, OGLRenderingContext, RendererOptions } from 'ogl'
import type { ComputedRef, MaybeRefOrGetter, ShallowRef } from 'vue'
import { createEventHook, useDebounceFn, useElementSize, useRafFn } from '@vueuse/core'
import { Camera, Renderer, Transform } from 'ogl'
import { computed, onUnmounted, shallowRef, toValue, watch } from 'vue'

const isClient = typeof window !== 'undefined' && typeof document !== 'undefined'

/**
 * OGL 选项类型
 */
export type OGLOptions = {
  /**
   * 渲染器选项
   */
  rendererOptions?: Partial<RendererOptions>
  /**
   * 相机选项
   */
  cameraOptions?: Partial<CameraOptions> & {
    /**
     * 相机位置
     * @default [0, 0, 5]
     */
    position?: [number, number, number]
  }
  /**
   * 是否手动控制渲染循环
   *
   * 为 `true` 时不会自动启动循环，需在画布挂载后调用 `resume`。
   * @default false
   */
  manual?: boolean
  /**
   * 是否禁用自动渲染
   *
   * 为 `true` 时循环内不再调用 `renderer.render`，由使用者在 `onLoop` 中自行渲染。
   * @default false
   */
  disableRender?: boolean
  /**
   * 设备像素比上限
   * @default 2
   */
  maxPixelRatio?: number
}

/**
 * 尺寸变化上下文
 */
export type OGLResizeContext = {
  /**
   * 宽度（CSS 像素）
   */
  width: number
  /**
   * 高度（CSS 像素）
   */
  height: number
  /**
   * 宽高比
   */
  aspect: number
  /**
   * 实际生效的设备像素比
   */
  dpr: number
}

/**
 * 渲染循环上下文
 */
export type OGLLoopContext = {
  /**
   * 渲染器
   */
  renderer: Renderer
  /**
   * WebGL 上下文
   */
  gl: OGLRenderingContext
  /**
   * 场景根节点
   */
  scene: Transform
  /**
   * 相机
   */
  camera: Camera
  /**
   * 距上一帧的秒数，首帧为 0
   */
  delta: number
  /**
   * 循环恢复后累计的秒数
   */
  elapsed: number
}

/**
 * useOGL 返回类型
 */
export type UseOGLReturns = {
  /**
   * 渲染器，服务端环境下为 `undefined`
   */
  renderer: ShallowRef<Renderer | undefined>
  /**
   * WebGL 上下文，服务端环境下为 `undefined`
   */
  gl: ComputedRef<OGLRenderingContext | undefined>
  /**
   * 相机，服务端环境下为 `undefined`
   */
  camera: ShallowRef<Camera | undefined>
  /**
   * 场景根节点
   */
  scene: Transform
  /**
   * 渲染器与相机是否已创建
   */
  ready: ComputedRef<boolean>
  /**
   * 渲染循环是否运行中
   */
  isActive: Readonly<ShallowRef<boolean>>
  /**
   * 按指定尺寸同步渲染器与相机
   */
  resize: (width: number, height: number) => void
  /**
   * 恢复渲染循环
   */
  resume: () => void
  /**
   * 暂停渲染循环
   */
  pause: () => void
  /**
   * 销毁渲染器与 WebGL 上下文，可重复调用
   */
  dispose: () => void
  /**
   * 画布挂载完成事件，仅触发一次
   */
  onRendered: EventHookOn<[Renderer]>
  /**
   * 尺寸变化事件
   */
  onResized: EventHookOn<[OGLResizeContext]>
  /**
   * 渲染循环事件，自动渲染在此之后执行
   */
  onLoop: EventHookOn<[OGLLoopContext, UseRafFnCallbackArguments]>
  /**
   * 销毁事件
   */
  onDisposed: EventHookOn<[]>
}

/**
 * 使用 OGL 创建渲染器、相机与渲染循环
 *
 * 渲染器在客户端 setup 阶段创建，服务端环境下 `renderer`、`gl`、`camera` 均为 `undefined`，
 * 因此可在 SSR 项目中安全调用。OGL 的几何体、材质等资源依赖 WebGL 上下文，
 * 请在 `onRendered` 回调中创建，或通过 `ready` 判断后再创建。
 *
 * 尺寸变化时，首次会立即同步画布与相机，后续变化会做 100ms 防抖。
 * 渲染循环在画布挂载且完成首次尺寸同步后启动，`manual` 为 `true` 时需手动调用 `resume`。
 *
 * @param templateRef - OGL 容器的模板引用
 * @param options - OGL 选项
 * @returns 渲染器、相机、场景、渲染循环方法与事件钩子
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { useOGL } from '@oiij/ogl'
 * import { useTemplateRef } from 'vue'
 *
 * const { scene, onRendered, onLoop } = useOGL(useTemplateRef('canvas'))
 *
 * onRendered(({ gl }) => {
 *   // 在 WebGL 上下文可用后创建几何体、材质等资源
 * })
 *
 * onLoop(({ delta }) => {
 *   // 每帧更新，回调结束后自动渲染 scene
 * })
 * </script>
 *
 * <template>
 *   <div ref="canvas" style="width: 100%; height: 400px;" />
 * </template>
 * ```
 */
export function useOGL(
  templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: OGLOptions,
): UseOGLReturns {
  const {
    rendererOptions,
    cameraOptions,
    manual = false,
    disableRender = false,
    maxPixelRatio = 2,
  } = options ?? {}
  const { position = [0, 0, 5], ...restCameraOptions } = cameraOptions ?? {}

  const scene = new Transform()
  const renderer = shallowRef<Renderer>()
  const camera = shallowRef<Camera>()
  const gl = computed(() => renderer.value?.gl)
  const ready = computed(() => renderer.value !== undefined && camera.value !== undefined)

  let canvasEl: HTMLCanvasElement | null = null
  let disposed = false
  let sized = false
  let elapsed = 0
  let lastTimestamp: number | null = null

  const onRenderedEvent = createEventHook<[Renderer]>()
  const onResizedEvent = createEventHook<[OGLResizeContext]>()
  const onLoopEvent = createEventHook<[OGLLoopContext, UseRafFnCallbackArguments]>()
  const onDisposedEvent = createEventHook<[]>()

  /**
   * 解析实际使用的设备像素比
   */
  function resolveDpr(): number {
    return rendererOptions?.dpr ?? Math.min(window.devicePixelRatio || 1, maxPixelRatio)
  }

  if (isClient) {
    const instance = new Renderer({
      ...rendererOptions,
      dpr: resolveDpr(),
    })
    instance.gl.canvas.style.display = 'block'

    const instanceCamera = new Camera(instance.gl, restCameraOptions)
    instanceCamera.position.set(...position)

    renderer.value = instance
    camera.value = instanceCamera
  }

  /**
   * 每帧更新并渲染
   */
  function loop(args: UseRafFnCallbackArguments) {
    const instance = renderer.value
    const instanceCamera = camera.value
    if (!instance || !instanceCamera)
      return

    const delta = lastTimestamp === null ? 0 : (args.timestamp - lastTimestamp) / 1000
    lastTimestamp = args.timestamp
    elapsed += delta

    onLoopEvent.trigger({
      renderer: instance,
      gl: instance.gl,
      scene,
      camera: instanceCamera,
      delta,
      elapsed,
    }, args)

    if (!disableRender)
      instance.render({ scene, camera: instanceCamera })
  }

  const { pause: pauseRaf, resume: resumeRaf, isActive } = useRafFn(loop, { immediate: false })

  /**
   * 恢复渲染循环
   *
   * @example
   * ```ts
   * const { resume } = useOGL(canvasRef)
   * resume()
   * ```
   */
  function resume() {
    lastTimestamp = null
    elapsed = 0
    resumeRaf()
  }

  /**
   * 暂停渲染循环
   *
   * @example
   * ```ts
   * const { pause } = useOGL(canvasRef)
   * pause()
   * ```
   */
  function pause() {
    pauseRaf()
  }

  /**
   * 按指定尺寸同步渲染器与相机
   *
   * @param width - 宽度（CSS 像素）
   * @param height - 高度（CSS 像素）
   *
   * @example
   * ```ts
   * const { resize } = useOGL(canvasRef)
   * resize(800, 600)
   * ```
   */
  function resize(width: number, height: number) {
    const instance = renderer.value
    const instanceCamera = camera.value
    if (disposed || !instance || !instanceCamera || width <= 0 || height <= 0)
      return

    const dpr = resolveDpr()
    instance.dpr = dpr
    instance.setSize(width, height)
    instanceCamera.aspect = width / height
    instanceCamera.updateProjectionMatrix()
    onResizedEvent.trigger({ width, height, aspect: instanceCamera.aspect, dpr })
  }

  const debounceResize = useDebounceFn(resize, 100)

  /**
   * 将画布挂载到容器
   */
  function mount() {
    const instance = renderer.value
    const container = toValue(templateRef)
    if (disposed || !instance || !container)
      return

    const canvas = instance.gl.canvas
    if (canvas.parentElement !== container)
      container.appendChild(canvas)

    if (!canvasEl) {
      canvasEl = canvas
      onRenderedEvent.trigger(instance)
    }
    if (!manual && !isActive.value)
      resume()
  }

  /**
   * 销毁渲染器与 WebGL 上下文
   *
   * 可重复调用，重复调用不会再次触发 `onDisposed`。
   *
   * @example
   * ```ts
   * const { dispose } = useOGL(canvasRef)
   * dispose()
   * ```
   */
  function dispose() {
    if (disposed)
      return
    disposed = true

    pauseRaf()
    canvasEl?.remove()
    canvasEl = null

    const instance = renderer.value
    renderer.value = undefined
    camera.value = undefined

    const loseContext = instance?.gl.getExtension('WEBGL_lose_context') as WEBGL_lose_context | null | undefined
    loseContext?.loseContext()

    onDisposedEvent.trigger()
    onRenderedEvent.clear()
    onResizedEvent.clear()
    onLoopEvent.clear()
    onDisposedEvent.clear()
  }

  const { width, height } = useElementSize(templateRef)
  watch([width, height], ([w, h]) => {
    if (w <= 0 || h <= 0)
      return

    if (sized) {
      debounceResize(w, h)
    }
    else {
      sized = true
      resize(w, h)
    }
    mount()
  }, { flush: 'post' })

  onUnmounted(dispose)

  return {
    renderer,
    gl,
    camera,
    scene,
    ready,
    isActive,
    resize,
    resume,
    pause,
    dispose,
    onRendered: onRenderedEvent.on,
    onResized: onResizedEvent.on,
    onLoop: onLoopEvent.on,
    onDisposed: onDisposedEvent.on,
  }
}
