import type { Clock, Light, Object3D, PerspectiveCamera, Scene, ShadowMapType, WebGLRenderer, WebGLRendererParameters } from 'three'
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'

/**
 * 渲染模式
 * - `always`: 每帧都渲染
 * - `demand`: 仅在调用 `invalidate()`、尺寸变化或控制器变化时渲染，适合静态场景
 */
export type RenderMode = 'always' | 'demand'

/**
 * 透视相机选项
 */
export type CameraOptions = {
  /**
   * 视野角度
   * @default 50
   */
  fov?: number
  /**
   * 宽高比
   * @default 1
   */
  aspect?: number
  /**
   * 近截面
   * @default 0.1
   */
  near?: number
  /**
   * 远截面
   * @default 2000
   */
  far?: number
  /**
   * 相机位置
   * @default [0, 1, 3]
   */
  position?: [number, number, number]
  /**
   * 相机看向的点
   * @default [0, 0, 0]
   */
  lookAt?: [number, number, number]
}

/**
 * 阴影配置
 */
export type ShadowOptions = {
  /**
   * 是否启用阴影
   * @default true
   */
  enabled?: boolean
  /**
   * 阴影贴图类型
   * @default PCFSoftShadowMap
   */
  type?: ShadowMapType
}

/**
 * Three.js 选项
 *
 * @example
 * ```ts
 * const options: ThreeJsOptions = {
 *   cameraOptions: { position: [0, 2, 3] },
 *   renderMode: 'demand',
 *   maxPixelRatio: 2,
 * }
 * ```
 */
export type ThreeJsOptions = {
  /**
   * 渲染器构造参数
   */
  rendererOptions?: WebGLRendererParameters
  /**
   * 相机选项
   */
  cameraOptions?: CameraOptions
  /**
   * 阴影配置，传入 `false` 关闭阴影
   * @default true
   */
  shadow?: boolean | ShadowOptions
  /**
   * 固定设备像素比，优先级高于 `maxPixelRatio`
   */
  pixelRatio?: number
  /**
   * 自动像素比上限，避免高 DPR 屏幕过度采样
   * @default 2
   */
  maxPixelRatio?: number
  /**
   * 渲染模式
   * @default 'always'
   */
  renderMode?: RenderMode
  /**
   * 是否禁用自动渲染
   * @default false
   */
  disableRender?: boolean
  /**
   * 是否手动控制渲染循环，开启后需自行调用 `resume()`
   * @default false
   */
  manual?: boolean
  /**
   * 初始化时加入场景的光源
   */
  lights?: Light[]
  /**
   * 初始化时加入场景的辅助对象
   */
  helpers?: Object3D[]
  /**
   * 销毁时是否递归释放几何体、材质与纹理
   * @default false
   */
  disposeResources?: boolean
}

/**
 * 渲染循环上下文
 */
export type LoopContext = {
  /** 渲染器 */
  renderer: WebGLRenderer
  /** 场景 */
  scene: Scene
  /** 相机 */
  camera: PerspectiveCamera
  /** 轨道控制器（初始化完成后可用） */
  controls?: OrbitControls
  /** 时钟 */
  clock: Clock
  /** 与上一帧的间隔（秒） */
  delta: number
  /** 累计运行时间（秒） */
  elapsed: number
}

/**
 * 尺寸变化上下文
 */
export type ResizeContext = {
  /** 容器宽度（CSS 像素） */
  width: number
  /** 容器高度（CSS 像素） */
  height: number
  /** 相机宽高比 */
  aspect: number
  /** 当前设备像素比 */
  pixelRatio: number
}
