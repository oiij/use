import type { BloomEffectOptions, KernelSize, Pass } from 'postprocessing'
import type { Camera, Material, Scene, Texture, TextureDataType, WebGLRenderer, WebGLRendererParameters } from 'three'
import { BlendFunction, CopyMaterial, EdgeDetectionMode, EffectComposer, EffectPass, OutlineEffect, PredicationMode, RenderPass, SelectiveBloomEffect, ShaderPass, SMAAEffect, SMAAPreset, TextureEffect } from 'postprocessing'
import { HalfFloatType } from 'three'
import { useDisposable } from '../utils/_utils'

/**
 * 后期处理推荐渲染器参数
 */
export const RendererOptions: WebGLRendererParameters = {
  powerPreference: 'high-performance',
  antialias: false,
  stencil: false,
  depth: false,
}

/**
 * 效果组合器选项
 */
export type EffectComposerOptions = {
  /**
   * 是否启用深度缓冲区
   * @default true
   */
  depthBuffer?: boolean
  /**
   * 是否启用模板缓冲区
   * @default false
   */
  stencilBuffer?: boolean
  /**
   * 是否启用 alpha 通道
   * @deprecated three r137 起缓冲区始终为 RGBA
   */
  alpha?: boolean
  /**
   * 多重采样级别
   * @default 0
   */
  multisampling?: number
  /**
   * 帧缓冲区类型
   * @default HalfFloatType
   */
  frameBufferType?: TextureDataType
  /**
   * 渲染通道，可为通道实例或返回通道的函数
   */
  passes?: (Pass | ((renderer: WebGLRenderer, scene: Scene, camera: Camera) => Pass))[]
  /**
   * 覆盖材质
   */
  overrideMaterial?: Material
}

/**
 * 使用后期处理
 *
 * @param renderer - WebGL 渲染器
 * @param scene - 场景
 * @param camera - 相机
 * @param options - 效果组合器选项
 * @returns 效果组合器、渲染通道、尺寸调整与销毁方法
 *
 * @example
 * ```ts
 * import { usePostprocessing, RendererOptions } from '@oiij/three-js/plugins'
 * import { BloomEffect, EffectPass } from 'postprocessing'
 * import { WebGLRenderer } from 'three'
 *
 * const renderer = new WebGLRenderer(RendererOptions)
 * const { composer, resize } = usePostprocessing(renderer, scene, camera, {
 *   passes: [new EffectPass(camera, new BloomEffect())],
 * })
 *
 * resize({ width: 800, height: 600 })
 * composer.render()
 * ```
 */
export function usePostprocessing(renderer: WebGLRenderer, scene: Scene, camera: Camera, options?: EffectComposerOptions) {
  const { passes, overrideMaterial, ...composerOptions } = options ?? {}
  const composer = new EffectComposer(renderer, {
    frameBufferType: HalfFloatType,
    ...composerOptions,
  })

  const renderPass = new RenderPass(scene, camera, overrideMaterial)
  composer.addPass(renderPass)
  passes?.forEach(pass => composer.addPass(typeof pass === 'function' ? pass(renderer, scene, camera) : pass))

  /**
   * 调整组合器与各通道尺寸
   *
   * @param size - 尺寸
   * @param size.width - 宽度
   * @param size.height - 高度
   */
  function resize({ width, height }: { width: number, height: number }) {
    composer.setSize(width, height)
    composer.passes.forEach(pass => pass.setSize(width, height))
  }

  const dispose = useDisposable(() => {
    composer.passes.forEach(pass => pass.dispose())
    composer.dispose()
  })

  return { composer, renderPass, resize, dispose }
}

/**
 * usePostprocessing 返回类型
 */
export type UsePostprocessingReturns = {
  /** 效果组合器 */
  composer: EffectComposer
  /** 渲染通道 */
  renderPass: RenderPass
  /** 调整尺寸 */
  resize: (size: { width: number, height: number }) => void
  /** 销毁组合器，可重复调用 */
  dispose: () => void
}

/**
 * 使用复制通道
 *
 * @returns 复制通道与销毁方法
 *
 * @example
 * ```ts
 * import { useCopyPass } from '@oiij/three-js/plugins'
 *
 * const { copyPass } = useCopyPass()
 * composer.addPass(copyPass)
 * ```
 */
export function useCopyPass() {
  const copyPass = new ShaderPass(new CopyMaterial())
  copyPass.renderToScreen = true

  const dispose = useDisposable(() => {
    copyPass.dispose()
  })

  return { copyPass, dispose }
}

/**
 * useCopyPass 返回类型
 */
export type UseCopyPassReturns = {
  /** 复制通道 */
  copyPass: ShaderPass
  /** 销毁通道，可重复调用 */
  dispose: () => void
}

/**
 * SMAA 效果选项
 */
export type SMAAEffectOptions = {
  /** SMAA 配置 */
  smaa?: {
    /** 预设 */
    preset?: SMAAPreset
    /** 边缘检测模式 */
    edgeDetectionMode?: EdgeDetectionMode
    /** 预测模式 */
    predicationMode?: PredicationMode
  }
  /** 调试纹理配置 */
  texture?: {
    /** 混合函数 */
    blendFunction?: BlendFunction
    /** 纹理 */
    texture?: Texture
    /** 是否进行宽高比校正 */
    aspectCorrection?: boolean
  }
}

/**
 * 使用 SMAA 抗锯齿通道
 *
 * @param camera - 相机
 * @param options - SMAA 选项
 * @returns SMAA 效果、调试纹理效果、通道与销毁方法
 *
 * @example
 * ```ts
 * import { useSmaaEffectPass } from '@oiij/three-js/plugins'
 *
 * const { smaaEffectPass } = useSmaaEffectPass(camera)
 * composer.addPass(smaaEffectPass)
 * ```
 */
export function useSmaaEffectPass(camera: Camera, options?: SMAAEffectOptions) {
  const { smaa, texture } = options ?? {}
  const smaaEffect = new SMAAEffect({
    preset: SMAAPreset.HIGH,
    edgeDetectionMode: EdgeDetectionMode.COLOR,
    predicationMode: PredicationMode.DEPTH,
    ...smaa,
  })
  smaaEffect.edgeDetectionMaterial.edgeDetectionThreshold = 0.02
  smaaEffect.edgeDetectionMaterial.predicationThreshold = 0.002
  smaaEffect.edgeDetectionMaterial.predicationScale = 1

  const edgesTextureEffect = new TextureEffect({
    blendFunction: BlendFunction.SKIP,
    texture: smaaEffect.edgesTexture,
    ...texture,
  })
  const weightsTextureEffect = new TextureEffect({
    blendFunction: BlendFunction.SKIP,
    texture: smaaEffect.weightsTexture,
    ...texture,
  })

  const smaaEffectPass = new EffectPass(camera, smaaEffect, edgesTextureEffect, weightsTextureEffect)

  const dispose = useDisposable(() => {
    smaaEffect.dispose()
    edgesTextureEffect.dispose()
    weightsTextureEffect.dispose()
    smaaEffectPass.dispose()
  })

  return { smaaEffect, edgesTextureEffect, weightsTextureEffect, smaaEffectPass, dispose }
}

/**
 * useSmaaEffectPass 返回类型
 */
export type UseSmaaEffectPassReturns = {
  /** SMAA 效果 */
  smaaEffect: SMAAEffect
  /** 边缘调试纹理效果 */
  edgesTextureEffect: TextureEffect
  /** 权重调试纹理效果 */
  weightsTextureEffect: TextureEffect
  /** SMAA 通道 */
  smaaEffectPass: EffectPass
  /** 销毁效果与通道，可重复调用 */
  dispose: () => void
}

/**
 * 轮廓效果选项
 */
export type OutlineEffectOptions = {
  /** 混合函数 */
  blendFunction?: BlendFunction
  /** 图案纹理 */
  patternTexture?: Texture
  /** 图案缩放 */
  patternScale?: number
  /** 边缘强度 */
  edgeStrength?: number
  /** 脉冲速度 */
  pulseSpeed?: number
  /** 可见边缘颜色 */
  visibleEdgeColor?: number
  /** 隐藏边缘颜色 */
  hiddenEdgeColor?: number
  /** 多重采样级别 */
  multisampling?: number
  /** 分辨率缩放 */
  resolutionScale?: number
  /** 分辨率宽度 */
  resolutionX?: number
  /** 分辨率高度 */
  resolutionY?: number
  /** 宽度 */
  width?: number
  /** 高度 */
  height?: number
  /** 卷积核尺寸 */
  kernelSize?: KernelSize
  /** 是否模糊 */
  blur?: boolean
  /** 是否启用 X 光模式 */
  xRay?: boolean
}

/**
 * 使用轮廓通道
 *
 * @param scene - 场景
 * @param camera - 相机
 * @param options - 轮廓效果选项
 * @returns 轮廓效果、通道、选择集与销毁方法
 *
 * @example
 * ```ts
 * import { useOutlinePass } from '@oiij/three-js/plugins'
 *
 * const { outlinePass, selection } = useOutlinePass(scene, camera)
 * composer.addPass(outlinePass)
 * selection.add(mesh)
 * ```
 */
export function useOutlinePass(scene: Scene, camera: Camera, options?: OutlineEffectOptions) {
  const outlineEffect = new OutlineEffect(scene, camera, {
    blendFunction: BlendFunction.SCREEN,
    multisampling: 4,
    edgeStrength: 2.5,
    pulseSpeed: 0.5,
    visibleEdgeColor: 0xFFFFFF,
    hiddenEdgeColor: 0x22090A,
    blur: false,
    xRay: true,
    ...options,
  })
  const selection = outlineEffect.selection
  const outlinePass = new EffectPass(camera, outlineEffect)

  const dispose = useDisposable(() => {
    outlineEffect.dispose()
    outlinePass.dispose()
  })

  return { outlineEffect, outlinePass, selection, dispose }
}

/**
 * useOutlinePass 返回类型
 */
export type UseOutlinePassReturns = {
  /** 轮廓效果 */
  outlineEffect: OutlineEffect
  /** 轮廓通道 */
  outlinePass: EffectPass
  /** 轮廓选择集 */
  selection: OutlineEffect['selection']
  /** 销毁效果与通道，可重复调用 */
  dispose: () => void
}

/**
 * 使用选择性发光通道
 *
 * @param scene - 场景
 * @param camera - 相机
 * @param options - 发光效果选项
 * @returns 选择性发光效果、选择集、通道与销毁方法
 *
 * @example
 * ```ts
 * import { useSelectiveBloomPass } from '@oiij/three-js/plugins'
 *
 * const { selectiveBloomEffectPass, selection } = useSelectiveBloomPass(scene, camera)
 * composer.addPass(selectiveBloomEffectPass)
 * selection.add(mesh)
 * ```
 */
export function useSelectiveBloomPass(scene: Scene, camera: Camera, options?: BloomEffectOptions) {
  const selectiveBloomEffect = new SelectiveBloomEffect(scene, camera, {
    blendFunction: BlendFunction.ADD,
    mipmapBlur: true,
    luminanceThreshold: 0.4,
    luminanceSmoothing: 0.2,
    intensity: 3.0,
    ...options,
  })
  const selection = selectiveBloomEffect.selection
  const selectiveBloomEffectPass = new EffectPass(camera, selectiveBloomEffect)

  const dispose = useDisposable(() => {
    selectiveBloomEffect.dispose()
    selectiveBloomEffectPass.dispose()
  })

  return { selectiveBloomEffect, selection, selectiveBloomEffectPass, dispose }
}

/**
 * useSelectiveBloomPass 返回类型
 */
export type UseSelectiveBloomPassReturns = {
  /** 选择性发光效果 */
  selectiveBloomEffect: SelectiveBloomEffect
  /** 发光选择集 */
  selection: SelectiveBloomEffect['selection']
  /** 发光通道 */
  selectiveBloomEffectPass: EffectPass
  /** 销毁效果与通道，可重复调用 */
  dispose: () => void
}
