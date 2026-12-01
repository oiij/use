import type { EventHookOn, UseRafFnCallbackArguments } from '@vueuse/core'
import type { Intersection, Object3D, ShadowMapType } from 'three'
import type { ComputedRef, MaybeRefOrGetter, Ref, ShallowRef } from 'vue'
import type { CameraOptions, LoopContext, ResizeContext, ThreeJsOptions } from './types'
import { createEventHook, useDebounceFn, useElementSize, useEventListener, useRafFn } from '@vueuse/core'
import { Clock, PCFSoftShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { computed, onMounted, shallowRef, toValue, watch } from 'vue'
import { disposeObject3D, useDisposable } from './utils/_utils'
import { intersectObjects } from './utils/raycast'

const isClient = typeof window !== 'undefined' && typeof document !== 'undefined'

/**
 * 使用 Three.js 创建渲染器、场景、相机与渲染循环
 *
 * 渲染器在客户端 setup 阶段创建，服务端环境下为 `undefined`，因此在 SSR 项目中可安全调用。
 *
 * @param templateRef - Three.js 容器的模板引用
 * @param options - Three.js 选项
 * @returns 渲染器、场景、相机、渲染循环方法与事件钩子
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { useThreeJs } from '@oiij/three-js'
 * import { AmbientLight, BoxGeometry, Mesh, MeshStandardMaterial } from 'three'
 * import { useTemplateRef } from 'vue'
 *
 * const { scene, onLoop } = useThreeJs(useTemplateRef('canvas'), {
 *   lights: [new AmbientLight(0xFFFFFF, 0.5)],
 * })
 *
 * const cube = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: 0x00FF00 }))
 * scene.add(cube)
 *
 * onLoop(({ delta }) => {
 *   cube.rotation.y += delta
 * })
 * </script>
 *
 * <template>
 *   <div ref="canvas" style="width: 100%; height: 400px;" />
 * </template>
 * ```
 */
export function useThreeJs(templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>, options?: ThreeJsOptions): UseThreeJsReturns {
  const {
    rendererOptions,
    cameraOptions,
    shadow = true,
    pixelRatio,
    maxPixelRatio = 2,
    renderMode = 'always',
    disableRender = false,
    manual = false,
    lights = [],
    helpers = [],
    disposeResources = false,
  } = options ?? {}

  const scene = new Scene()
  scene.add(...lights, ...helpers)
  const camera = createCamera(cameraOptions)
  const clock = new Clock()

  const renderer = shallowRef<WebGLRenderer>()
  const controls = shallowRef<OrbitControls>()
  const canvas = shallowRef<HTMLCanvasElement>()
  const ready = computed(() => renderer.value !== undefined)

  let attached = false
  let needsRender = true
  let elapsed = 0
  let sized = false

  const onRenderedEvent = createEventHook<[WebGLRenderer]>()
  const onResizedEvent = createEventHook<[ResizeContext]>()
  const onDisposedEvent = createEventHook<[]>()
  const onBeforeLoopEvent = createEventHook<[LoopContext, UseRafFnCallbackArguments]>()
  const onLoopEvent = createEventHook<[LoopContext, UseRafFnCallbackArguments]>()
  const onAfterLoopEvent = createEventHook<[LoopContext, UseRafFnCallbackArguments]>()
  const onClickedEvent = createEventHook<[MouseEvent]>()
  const onDoubleClickedEvent = createEventHook<[MouseEvent]>()
  const onRightClickedEvent = createEventHook<[MouseEvent]>()

  if (isClient) {
    const instance = createRendererInstance()
    renderer.value = instance
    canvas.value = instance.domElement
    controls.value = new OrbitControls(camera, instance.domElement)
    controls.value.enableDamping = true
  }

  function createRendererInstance(): WebGLRenderer {
    const instance = new WebGLRenderer({ ...rendererOptions })
    const shadowEnabled = shadow !== false && (shadow === true || shadow.enabled !== false)
    if (shadowEnabled) {
      const shadowType: ShadowMapType = (typeof shadow === 'object' ? shadow.type : undefined) ?? PCFSoftShadowMap
      instance.shadowMap.enabled = true
      instance.shadowMap.type = shadowType
    }

    const { domElement } = instance
    domElement.style.display = 'block'
    domElement.style.width = '100%'
    domElement.style.height = '100%'
    instance.setPixelRatio(pixelRatio ?? Math.min(window.devicePixelRatio || 1, maxPixelRatio))
    return instance
  }

  /**
   * 将画布挂载到容器并启动渲染循环
   */
  function mount() {
    if (attached)
      return
    const instance = renderer.value
    const container = toValue(templateRef)
    if (!instance || !container)
      return
    attached = true
    container.appendChild(instance.domElement)
    needsRender = true
    onRenderedEvent.trigger(instance)
    if (!manual)
      resume()
  }

  /**
   * 标记下一帧需要重新渲染（按需渲染模式）
   */
  function invalidate() {
    needsRender = true
  }

  /**
   * 按容器尺寸调整渲染器与相机
   *
   * @param width - 宽度（CSS 像素）
   * @param height - 高度（CSS 像素）
   */
  function resize(width: number, height: number) {
    const instance = renderer.value
    if (!instance || width <= 0 || height <= 0)
      return

    const ratio = pixelRatio ?? Math.min(window.devicePixelRatio || 1, maxPixelRatio)
    instance.setPixelRatio(ratio)
    instance.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    needsRender = true
    onResizedEvent.trigger({ width, height, aspect: camera.aspect, pixelRatio: ratio })
  }

  const debounceResize = useDebounceFn(resize, 100)

  function loop(args: UseRafFnCallbackArguments) {
    const instance = renderer.value
    if (!instance)
      return

    const delta = clock.getDelta()
    elapsed += delta
    const context: LoopContext = {
      renderer: instance,
      scene,
      camera,
      controls: controls.value,
      clock,
      delta,
      elapsed,
    }

    const controlsChanged = controls.value?.update() ?? false
    onBeforeLoopEvent.trigger(context, args)
    onLoopEvent.trigger(context, args)

    if (!disableRender && (renderMode === 'always' || controlsChanged || needsRender)) {
      instance.render(scene, camera)
      needsRender = false
    }

    onAfterLoopEvent.trigger(context, args)
  }

  const { pause, resume: resumeRaf, isActive } = useRafFn(loop, { immediate: false })

  /**
   * 恢复渲染循环
   */
  function resume() {
    clock.getDelta()
    resumeRaf()
  }

  const dispose = useDisposable(() => {
    pause()
    onDisposedEvent.trigger()

    controls.value?.dispose()
    controls.value = undefined

    disposeObject3D(scene, disposeResources)

    canvas.value?.remove()
    canvas.value = undefined

    const instance = renderer.value
    renderer.value = undefined
    if (instance) {
      instance.dispose()
      instance.forceContextLoss()
    }
  })

  onMounted(mount)
  watch(() => toValue(templateRef), mount, { flush: 'post' })

  const { width, height } = useElementSize(templateRef)
  watch([width, height], ([w, h]) => {
    if (w <= 0 || h <= 0)
      return
    if (!sized) {
      sized = true
      resize(w, h)
    }
    else {
      debounceResize(w, h)
    }
  }, { flush: 'post' })

  useEventListener(canvas, 'click', (event) => {
    onClickedEvent.trigger(event)
  })
  useEventListener(canvas, 'dblclick', (event) => {
    onDoubleClickedEvent.trigger(event)
  })
  useEventListener(canvas, 'contextmenu', (event) => {
    onRightClickedEvent.trigger(event)
  })

  /**
   * 检测鼠标与对象是否相交
   *
   * @param objects - 待检测的对象或对象数组
   * @param event - 鼠标事件
   * @param callback - 相交回调，接收全部命中的对象
   * @returns 是否命中任意对象
   *
   * @example
   * ```ts
   * const { onIntersectObject } = useThreeJs(canvasRef)
   *
   * onDoubleClicked((event) => {
   *   onIntersectObject(cube, event, (objects) => {
   *     console.log('命中:', objects)
   *   })
   * })
   * ```
   */
  function onIntersectObject(objects: Object3D | Object3D[], event: PointerEvent | MouseEvent, callback?: (objects: Object3D[]) => void): boolean {
    const instance = renderer.value
    if (!instance)
      return false
    const intersects: Intersection[] = intersectObjects(instance, camera, objects, event)
    if (!intersects.length)
      return false
    callback?.(intersects.map(item => item.object))
    return true
  }

  return {
    renderer,
    scene,
    camera,
    controls,
    clock,
    ready,
    isActive,
    pause,
    resume,
    resize,
    invalidate,
    dispose,
    onIntersectObject,
    onRendered: onRenderedEvent.on,
    onResized: onResizedEvent.on,
    onDisposed: onDisposedEvent.on,
    onBeforeLoop: onBeforeLoopEvent.on,
    onLoop: onLoopEvent.on,
    onAfterLoop: onAfterLoopEvent.on,
    onClicked: onClickedEvent.on,
    onDoubleClicked: onDoubleClickedEvent.on,
    onRightClicked: onRightClickedEvent.on,
  }
}

/**
 * useThreeJs 返回类型
 */
export type UseThreeJsReturns = {
  /** 渲染器，服务端环境为 undefined */
  renderer: ShallowRef<WebGLRenderer | undefined>
  /** 场景 */
  scene: Scene
  /** 透视相机 */
  camera: PerspectiveCamera
  /** 轨道控制器，服务端环境为 undefined */
  controls: ShallowRef<OrbitControls | undefined>
  /** 时钟 */
  clock: Clock
  /** 渲染器是否已创建 */
  ready: ComputedRef<boolean>
  /** 渲染循环是否运行中 */
  isActive: Ref<boolean>
  /** 暂停渲染循环 */
  pause: () => void
  /** 恢复渲染循环 */
  resume: () => void
  /** 按指定尺寸调整渲染器与相机 */
  resize: (width: number, height: number) => void
  /** 标记下一帧需要重新渲染（按需渲染模式） */
  invalidate: () => void
  /** 销毁实例并清理资源，可重复调用 */
  dispose: () => void
  /** 检测鼠标与对象是否相交 */
  onIntersectObject: (objects: Object3D | Object3D[], event: PointerEvent | MouseEvent, callback?: (objects: Object3D[]) => void) => boolean
  /** 画布挂载完成事件 */
  onRendered: EventHookOn<[WebGLRenderer]>
  /** 尺寸变化事件 */
  onResized: EventHookOn<[ResizeContext]>
  /** 销毁事件 */
  onDisposed: EventHookOn<[]>
  /** 渲染循环前事件 */
  onBeforeLoop: EventHookOn<[LoopContext, UseRafFnCallbackArguments]>
  /** 渲染循环事件 */
  onLoop: EventHookOn<[LoopContext, UseRafFnCallbackArguments]>
  /** 渲染循环后事件 */
  onAfterLoop: EventHookOn<[LoopContext, UseRafFnCallbackArguments]>
  /** 点击事件 */
  onClicked: EventHookOn<[MouseEvent]>
  /** 双击事件 */
  onDoubleClicked: EventHookOn<[MouseEvent]>
  /** 右键点击事件 */
  onRightClicked: EventHookOn<[MouseEvent]>
}

function createCamera(options?: CameraOptions): PerspectiveCamera {
  const { fov = 50, aspect = 1, near = 0.1, far = 2000, position = [0, 1, 3], lookAt = [0, 0, 0] } = options ?? {}
  const camera = new PerspectiveCamera(fov, aspect, near, far)
  camera.position.set(...position)
  camera.lookAt(...lookAt)
  return camera
}

export * from './types'
