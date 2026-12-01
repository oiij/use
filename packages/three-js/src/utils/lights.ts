import type { ColorRepresentation } from 'three'
import type { Ref } from 'vue'
import { AmbientLight, DirectionalLight, DirectionalLightHelper, HemisphereLight, HemisphereLightHelper, PointLight, PointLightHelper, RectAreaLight, SpotLight, SpotLightHelper } from 'three'
import { RectAreaLightHelper } from 'three/addons/helpers/RectAreaLightHelper.js'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { useVisible } from './_utils'

let rectAreaLightInitialized = false

function initRectAreaLight() {
  if (rectAreaLightInitialized)
    return
  RectAreaLightUniformsLib.init()
  rectAreaLightInitialized = true
}

function configureShadow(light: DirectionalLight | PointLight | SpotLight, castShadow: boolean, mapSize: number) {
  light.castShadow = castShadow
  if (castShadow)
    light.shadow.mapSize.set(mapSize, mapSize)
}

/**
 * 环境光选项
 */
export type AmbientLightOptions = {
  /** 颜色 */
  color?: ColorRepresentation
  /** 强度 */
  intensity?: number
}

/**
 * useAmbientLight 返回类型
 */
export type UseAmbientLightReturns = {
  /** 环境光实例 */
  ambientLight: AmbientLight
  /** 可见性控制 */
  show: Ref<boolean>
}

/**
 * 使用环境光
 *
 * @param options - 环境光选项
 * @returns 环境光实例与可见性控制
 *
 * @example
 * ```ts
 * import { useAmbientLight } from '@oiij/three-js/utils'
 *
 * const { ambientLight, show } = useAmbientLight({ color: 0xFFFFFF, intensity: 0.5 })
 * scene.add(ambientLight)
 * show.value = false
 * ```
 */
export function useAmbientLight(options?: AmbientLightOptions): UseAmbientLightReturns {
  const { color, intensity } = options ?? {}
  const ambientLight = new AmbientLight(color, intensity)
  const { show } = useVisible(ambientLight)
  return { ambientLight, show }
}

/**
 * 平行光选项
 */
export type DirectionalLightOptions = {
  /** 颜色 */
  color?: ColorRepresentation
  /** 强度 */
  intensity?: number
  /**
   * 位置
   * @default [1, 1, 1]
   */
  position?: [number, number, number]
  /**
   * 是否投射阴影
   * @default true
   */
  castShadow?: boolean
  /**
   * 阴影贴图尺寸
   * @default 1024
   */
  shadowMapSize?: number
  /**
   * 阴影模糊半径
   * @default 3
   */
  shadowRadius?: number
}

/**
 * useDirectionalLight 返回类型
 */
export type UseDirectionalLightReturns = {
  /** 平行光实例 */
  directionalLight: DirectionalLight
  /** 平行光辅助线 */
  directionalLightHelper: DirectionalLightHelper
  /** 光源可见性控制 */
  show: Ref<boolean>
  /** 辅助线可见性控制 */
  showHelper: Ref<boolean>
}

/**
 * 使用平行光
 *
 * @param options - 平行光选项
 * @returns 平行光实例、辅助线与可见性控制
 *
 * @example
 * ```ts
 * import { useDirectionalLight } from '@oiij/three-js/utils'
 *
 * const { directionalLight, directionalLightHelper, show, showHelper } = useDirectionalLight({
 *   position: [5, 5, 5],
 * })
 * scene.add(directionalLight, directionalLightHelper)
 * ```
 */
export function useDirectionalLight(options?: DirectionalLightOptions): UseDirectionalLightReturns {
  const {
    color,
    intensity,
    position = [1, 1, 1],
    castShadow = true,
    shadowMapSize = 1024,
    shadowRadius = 3,
  } = options ?? {}
  const directionalLight = new DirectionalLight(color, intensity)
  directionalLight.position.set(...position)
  configureShadow(directionalLight, castShadow, shadowMapSize)
  directionalLight.shadow.radius = shadowRadius

  const directionalLightHelper = new DirectionalLightHelper(directionalLight)
  const { show } = useVisible(directionalLight)
  const { show: showHelper } = useVisible(directionalLightHelper)

  return { directionalLight, directionalLightHelper, show, showHelper }
}

/**
 * 半球光选项
 */
export type HemisphereLightOptions = {
  /** 天空颜色 */
  skyColor?: ColorRepresentation
  /** 地面颜色 */
  groundColor?: ColorRepresentation
  /** 强度 */
  intensity?: number
  /**
   * 位置
   * @default [0, 1, 0]
   */
  position?: [number, number, number]
  /**
   * 辅助线尺寸
   * @default 5
   */
  helperSize?: number
  /** 辅助线颜色 */
  helperColor?: ColorRepresentation
}

/**
 * useHemisphereLight 返回类型
 */
export type UseHemisphereLightReturns = {
  /** 半球光实例 */
  hemisphereLight: HemisphereLight
  /** 半球光辅助线 */
  hemisphereLightHelper: HemisphereLightHelper
  /** 光源可见性控制 */
  show: Ref<boolean>
  /** 辅助线可见性控制 */
  showHelper: Ref<boolean>
}

/**
 * 使用半球光
 *
 * @param options - 半球光选项
 * @returns 半球光实例、辅助线与可见性控制
 *
 * @example
 * ```ts
 * import { useHemisphereLight } from '@oiij/three-js/utils'
 *
 * const { hemisphereLight, hemisphereLightHelper } = useHemisphereLight({
 *   skyColor: 0xFFFFFF,
 *   groundColor: 0x000000,
 * })
 * scene.add(hemisphereLight, hemisphereLightHelper)
 * ```
 */
export function useHemisphereLight(options?: HemisphereLightOptions): UseHemisphereLightReturns {
  const {
    skyColor,
    groundColor,
    intensity,
    position = [0, 1, 0],
    helperSize = 5,
    helperColor,
  } = options ?? {}
  const hemisphereLight = new HemisphereLight(skyColor, groundColor, intensity)
  hemisphereLight.position.set(...position)

  const hemisphereLightHelper = new HemisphereLightHelper(hemisphereLight, helperSize, helperColor)
  const { show } = useVisible(hemisphereLight)
  const { show: showHelper } = useVisible(hemisphereLightHelper)

  return { hemisphereLight, hemisphereLightHelper, show, showHelper }
}

/**
 * 点光源选项
 */
export type PointLightOptions = {
  /** 颜色 */
  color?: ColorRepresentation
  /** 强度 */
  intensity?: number
  /** 照射距离 */
  distance?: number
  /** 衰减系数 */
  decay?: number
  /**
   * 位置
   * @default [0, 0, 0]
   */
  position?: [number, number, number]
  /**
   * 是否投射阴影
   * @default false
   */
  castShadow?: boolean
  /**
   * 阴影贴图尺寸
   * @default 1024
   */
  shadowMapSize?: number
}

/**
 * usePointLight 返回类型
 */
export type UsePointLightReturns = {
  /** 点光源实例 */
  pointLight: PointLight
  /** 点光源辅助线 */
  pointLightHelper: PointLightHelper
  /** 光源可见性控制 */
  show: Ref<boolean>
  /** 辅助线可见性控制 */
  showHelper: Ref<boolean>
}

/**
 * 使用点光源
 *
 * @param options - 点光源选项
 * @returns 点光源实例、辅助线与可见性控制
 *
 * @example
 * ```ts
 * import { usePointLight } from '@oiij/three-js/utils'
 *
 * const { pointLight, pointLightHelper } = usePointLight({
 *   position: [0, 5, 0],
 *   intensity: 2,
 * })
 * scene.add(pointLight, pointLightHelper)
 * ```
 */
export function usePointLight(options?: PointLightOptions): UsePointLightReturns {
  const {
    color,
    intensity,
    distance,
    decay,
    position = [0, 0, 0],
    castShadow = false,
    shadowMapSize = 1024,
  } = options ?? {}
  const pointLight = new PointLight(color, intensity, distance, decay)
  pointLight.position.set(...position)
  configureShadow(pointLight, castShadow, shadowMapSize)

  const pointLightHelper = new PointLightHelper(pointLight)
  const { show } = useVisible(pointLight)
  const { show: showHelper } = useVisible(pointLightHelper)

  return { pointLight, pointLightHelper, show, showHelper }
}

/**
 * 平面光选项
 */
export type RectAreaLightOptions = {
  /** 颜色 */
  color?: ColorRepresentation
  /**
   * 强度
   * @default 1
   */
  intensity?: number
  /**
   * 宽度
   * @default 10
   */
  width?: number
  /**
   * 高度
   * @default 10
   */
  height?: number
  /**
   * 位置
   * @default [0, 0, 0]
   */
  position?: [number, number, number]
  /**
   * 看向的点
   * @default [0, 0, 0]
   */
  lookAt?: [number, number, number]
}

/**
 * useRectAreaLight 返回类型
 */
export type UseRectAreaLightReturns = {
  /** 平面光实例 */
  rectAreaLight: RectAreaLight
  /** 平面光辅助线 */
  rectAreaLightHelper: RectAreaLightHelper
  /** 光源可见性控制 */
  show: Ref<boolean>
  /** 辅助线可见性控制 */
  showHelper: Ref<boolean>
}

/**
 * 使用平面光
 *
 * @param options - 平面光选项
 * @returns 平面光实例、辅助线与可见性控制
 *
 * @example
 * ```ts
 * import { useRectAreaLight } from '@oiij/three-js/utils'
 *
 * const { rectAreaLight, rectAreaLightHelper } = useRectAreaLight({
 *   width: 5,
 *   height: 5,
 *   position: [0, 2, 0],
 * })
 * scene.add(rectAreaLight, rectAreaLightHelper)
 * ```
 */
export function useRectAreaLight(options?: RectAreaLightOptions): UseRectAreaLightReturns {
  initRectAreaLight()
  const {
    color,
    intensity = 1,
    width = 10,
    height = 10,
    position = [0, 0, 0],
    lookAt = [0, 0, 0],
  } = options ?? {}
  const rectAreaLight = new RectAreaLight(color, intensity, width, height)
  rectAreaLight.position.set(...position)
  rectAreaLight.lookAt(...lookAt)

  const rectAreaLightHelper = new RectAreaLightHelper(rectAreaLight)
  const { show } = useVisible(rectAreaLight)
  const { show: showHelper } = useVisible(rectAreaLightHelper)

  return { rectAreaLight, rectAreaLightHelper, show, showHelper }
}

/**
 * 聚光灯选项
 */
export type SpotLightOptions = {
  /** 颜色 */
  color?: ColorRepresentation
  /**
   * 强度
   * @default 1
   */
  intensity?: number
  /** 照射距离 */
  distance?: number
  /** 光锥角度 */
  angle?: number
  /** 半影 */
  penumbra?: number
  /** 衰减系数 */
  decay?: number
  /**
   * 位置
   * @default [0, 0, 0]
   */
  position?: [number, number, number]
  /**
   * 是否投射阴影
   * @default false
   */
  castShadow?: boolean
  /**
   * 阴影贴图尺寸
   * @default 1024
   */
  shadowMapSize?: number
}

/**
 * useSpotLight 返回类型
 */
export type UseSpotLightReturns = {
  /** 聚光灯实例 */
  spotLight: SpotLight
  /** 聚光灯辅助线 */
  spotLightHelper: SpotLightHelper
  /** 光源可见性控制 */
  show: Ref<boolean>
  /** 辅助线可见性控制 */
  showHelper: Ref<boolean>
}

/**
 * 使用聚光灯
 *
 * @param options - 聚光灯选项
 * @returns 聚光灯实例、辅助线与可见性控制
 *
 * @example
 * ```ts
 * import { useSpotLight } from '@oiij/three-js/utils'
 *
 * const { spotLight, spotLightHelper } = useSpotLight({
 *   position: [5, 5, 5],
 *   angle: Math.PI / 6,
 * })
 * scene.add(spotLight, spotLightHelper)
 * ```
 */
export function useSpotLight(options?: SpotLightOptions): UseSpotLightReturns {
  const {
    color,
    intensity = 1,
    distance,
    angle,
    penumbra,
    decay,
    position = [0, 0, 0],
    castShadow = false,
    shadowMapSize = 1024,
  } = options ?? {}
  const spotLight = new SpotLight(color, intensity, distance, angle, penumbra, decay)
  spotLight.position.set(...position)
  configureShadow(spotLight, castShadow, shadowMapSize)

  const spotLightHelper = new SpotLightHelper(spotLight)
  const { show } = useVisible(spotLight)
  const { show: showHelper } = useVisible(spotLightHelper)

  return { spotLight, spotLightHelper, show, showHelper }
}
