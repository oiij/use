import type { CubeTexture, Group, LoadingManager, MeshStandardMaterialParameters, Object3DEventMap, Texture } from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { CubeTextureLoader, MeshStandardMaterial, TextureLoader } from 'three'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'
import { isMesh } from './object'

/**
 * 加载器基础选项
 */
export type LoaderOptions = {
  /** 加载管理器 */
  manager?: LoadingManager
  /** 加载进度回调 */
  onProgress?: (event: ProgressEvent) => void
}

/**
 * GLTF 加载器选项
 */
export type GltfLoaderOptions = LoaderOptions & {
  /**
   * 是否启用 DRACO 压缩
   * @default false
   */
  draco?: boolean
  /**
   * DRACO 解码器路径
   * @default 'https://www.gstatic.com/draco/versioned/decoders/1.4.3/'
   */
  dracoDecoderPath?: string
}

/**
 * gltfLoader 返回类型
 */
export type GltfLoaderReturns = {
  /** GLTF 加载器 */
  loader: GLTFLoader
  /** DRACO 加载器，未启用时为 null */
  dracoLoader: DRACOLoader | null
  /** 加载结果 */
  gltf: GLTF
}

/**
 * 加载 GLTF 模型
 *
 * @param path - 模型路径
 * @param options - 加载器选项
 * @returns 加载器实例、DRACO 加载器与加载结果
 *
 * @example
 * ```ts
 * import { gltfLoader } from '@oiij/three-js/utils'
 *
 * const { gltf } = await gltfLoader('/model.gltf', {
 *   draco: true,
 *   onProgress: event => console.log(event.loaded / event.total),
 * })
 * scene.add(gltf.scene)
 * ```
 */
export async function gltfLoader(path: string, options?: GltfLoaderOptions): Promise<GltfLoaderReturns> {
  const { draco = false, dracoDecoderPath, manager, onProgress } = options ?? {}
  const loader = new GLTFLoader(manager)
  let dracoLoader: DRACOLoader | null = null

  if (draco) {
    dracoLoader = new DRACOLoader(manager)
    dracoLoader.setDecoderPath(dracoDecoderPath ?? 'https://www.gstatic.com/draco/versioned/decoders/1.4.3/')
    loader.setDRACOLoader(dracoLoader)
  }

  const gltf = await loader.loadAsync(path, onProgress)
  return { loader, dracoLoader, gltf }
}

/**
 * OBJ 加载器选项
 */
export type ObjLoaderOptions = LoaderOptions & {
  /** 纹理路径 */
  mapPath?: string
  /** 替换后的网格材质参数 */
  meshOptions?: MeshStandardMaterialParameters
}

/**
 * objLoader（带纹理）返回类型
 */
export type ObjLoaderWithMapReturns = {
  /** OBJ 加载器 */
  loader: OBJLoader
  /** 加载结果 */
  obj: Group<Object3DEventMap>
  /** 纹理 */
  map: Texture
}

/**
 * objLoader（无纹理）返回类型
 */
export type ObjLoaderReturns = {
  /** OBJ 加载器 */
  loader: OBJLoader
  /** 加载结果 */
  obj: Group<Object3DEventMap>
  /** 纹理，未指定 mapPath 时为 null */
  map: null
}

/**
 * 加载 OBJ 模型
 *
 * @param path - 模型路径
 * @param options - 加载器选项
 * @returns 加载器实例、模型与纹理
 *
 * @example
 * ```ts
 * import { objLoader } from '@oiij/three-js/utils'
 *
 * const { obj, map } = await objLoader('/model.obj', {
 *   mapPath: '/texture.jpg',
 *   meshOptions: { metalness: 0.5, roughness: 0.5 },
 * })
 * scene.add(obj)
 * ```
 */
export function objLoader(path: string, options: ObjLoaderOptions & { mapPath: string }): Promise<ObjLoaderWithMapReturns>
export function objLoader(path: string, options?: ObjLoaderOptions & { mapPath?: never }): Promise<ObjLoaderReturns>
export function objLoader(path: string, options?: ObjLoaderOptions): Promise<ObjLoaderReturns | ObjLoaderWithMapReturns> {
  return loadObj(path, options)
}

async function loadObj(path: string, options?: ObjLoaderOptions): Promise<ObjLoaderReturns | ObjLoaderWithMapReturns> {
  const { manager, onProgress, mapPath, meshOptions } = options ?? {}
  const loader = new OBJLoader(manager)
  let map: Texture | null = null

  if (mapPath)
    map = (await textureLoader(mapPath, { manager, onProgress })).texture

  const obj = await loader.loadAsync(path, onProgress)

  if (map) {
    obj.traverse((child) => {
      if (isMesh(child))
        child.material = new MeshStandardMaterial({ map, ...meshOptions })
    })
  }

  return { loader, obj, map }
}

/**
 * 纹理加载选项
 */
export type TextureLoaderOptions = LoaderOptions

/**
 * 纹理字段键
 */
export type PathMapsKeys
  = | 'map'
    | 'alphaMap'
    | 'normalMap'
    | 'bumpMap'
    | 'displacementMap'
    | 'roughnessMap'
    | 'metalnessMap'
    | 'aoMap'
    | 'envMap'
    | 'iridescenceMap'
    | 'emissiveMap'
    | 'clearcoatMap'
    | 'sheenMap'
    | 'gradientMap'
    | 'matcap'

/**
 * 加载单个纹理
 *
 * @param path - 纹理路径
 * @param options - 加载器选项
 * @returns 加载器实例与纹理
 *
 * @example
 * ```ts
 * import { textureLoader } from '@oiij/three-js/utils'
 *
 * const { texture } = await textureLoader('/diffuse.jpg')
 * material.map = texture
 * ```
 */
export function textureLoader(path: string, options?: TextureLoaderOptions): Promise<{ loader: TextureLoader, texture: Texture }>
/**
 * 加载多个纹理
 *
 * @param path - 纹理路径数组
 * @param options - 加载器选项
 * @returns 加载器实例与纹理数组
 *
 * @example
 * ```ts
 * import { textureLoader } from '@oiij/three-js/utils'
 *
 * const { texture } = await textureLoader(['/a.jpg', '/b.jpg'])
 * ```
 */
export function textureLoader(path: string[], options?: TextureLoaderOptions): Promise<{ loader: TextureLoader, texture: Texture[] }>
/**
 * 按材质字段加载纹理
 *
 * @param path - 材质字段到纹理路径的映射
 * @param options - 加载器选项
 * @returns 加载器实例与按字段分组的纹理
 *
 * @example
 * ```ts
 * import { textureLoader } from '@oiij/three-js/utils'
 *
 * const { texture } = await textureLoader({
 *   map: '/diffuse.jpg',
 *   normalMap: '/normal.jpg',
 * })
 * new MeshStandardMaterial(texture)
 * ```
 */
export function textureLoader(path: Partial<Record<PathMapsKeys, string>>, options?: TextureLoaderOptions): Promise<{ loader: TextureLoader, texture: Partial<Record<PathMapsKeys, Texture>> }>
export function textureLoader(
  path: string | string[] | Partial<Record<PathMapsKeys, string>>,
  options?: TextureLoaderOptions,
): Promise<{ loader: TextureLoader, texture: Texture | Texture[] | Partial<Record<PathMapsKeys, Texture>> }> {
  const { manager, onProgress } = options ?? {}
  const loader = new TextureLoader(manager)

  if (typeof path === 'string')
    return loader.loadAsync(path, onProgress).then(texture => ({ loader, texture }))

  if (Array.isArray(path))
    return Promise.all(path.map(item => loader.loadAsync(item, onProgress))).then(texture => ({ loader, texture }))

  const entries = Object.entries(path).map(async ([key, item]) => [key, await loader.loadAsync(item, onProgress)] as const)
  return Promise.all(entries).then(items => ({ loader, texture: Object.fromEntries(items) }))
}

/**
 * 立方体贴图加载器选项
 */
export type CubeTextureLoaderOptions = LoaderOptions

/**
 * cubeTextureLoader 返回类型
 */
export type CubeTextureLoaderReturns = {
  /** 立方体贴图加载器 */
  loader: CubeTextureLoader
  /** 立方体贴图 */
  cubeTexture: CubeTexture
}

/**
 * 加载立方体贴图
 *
 * @param paths - 六个面的贴图路径
 * @param options - 加载器选项
 * @returns 加载器实例与立方体贴图
 *
 * @example
 * ```ts
 * import { cubeTextureLoader } from '@oiij/three-js/utils'
 *
 * const { cubeTexture } = await cubeTextureLoader([
 *   '/px.jpg', '/nx.jpg',
 *   '/py.jpg', '/ny.jpg',
 *   '/pz.jpg', '/nz.jpg',
 * ])
 * scene.environment = cubeTexture
 * ```
 */
export async function cubeTextureLoader(paths: string[], options?: CubeTextureLoaderOptions): Promise<CubeTextureLoaderReturns> {
  const { manager, onProgress } = options ?? {}
  const loader = new CubeTextureLoader(manager)
  const cubeTexture = await loader.loadAsync(paths, onProgress)
  return { loader, cubeTexture }
}
