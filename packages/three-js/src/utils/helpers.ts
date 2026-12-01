import type { ColorRepresentation, Object3D } from 'three'
import type { Ref } from 'vue'
import { ArrowHelper, AxesHelper, BoxHelper, GridHelper, PolarGridHelper, Vector3 } from 'three'
import { useVisible } from './_utils'

type Vector3Like = [number, number, number] | Vector3

function toVector3(value: Vector3Like): Vector3 {
  return value instanceof Vector3 ? value.clone() : new Vector3(...value)
}

/**
 * 箭头辅助线选项
 */
export type ArrowHelperOptions = {
  /**
   * 方向向量
   * @default [1, 1, 1]
   */
  dir?: Vector3Like
  /**
   * 原点
   * @default [0, 0, 0]
   */
  origin?: Vector3Like
  /**
   * 长度
   * @default 10
   */
  length?: number
  /**
   * 颜色
   * @default 'red'
   */
  color?: ColorRepresentation
  /**
   * 箭头头部长度
   * @default 1
   */
  headLength?: number
  /**
   * 箭头头部宽度
   * @default 1
   */
  headWidth?: number
}

/**
 * useArrowHelper 返回类型
 */
export type UseArrowHelperReturns = {
  /** 箭头辅助线实例 */
  arrowHelper: ArrowHelper
  /** 可见性控制 */
  show: Ref<boolean>
}

/**
 * 使用箭头辅助线
 *
 * @param options - 箭头辅助线选项
 * @returns 箭头辅助线实例与可见性控制
 *
 * @example
 * ```ts
 * import { useArrowHelper } from '@oiij/three-js/utils'
 *
 * const { arrowHelper, show } = useArrowHelper({ dir: [1, 0, 0], length: 5 })
 * scene.add(arrowHelper)
 * show.value = false
 * ```
 */
export function useArrowHelper(options?: ArrowHelperOptions): UseArrowHelperReturns {
  const {
    dir = [1, 1, 1],
    origin = [0, 0, 0],
    length = 10,
    color = 'red',
    headLength = 1,
    headWidth = 1,
  } = options ?? {}
  const arrowHelper = new ArrowHelper(toVector3(dir), toVector3(origin), length, color, headLength, headWidth)
  const { show } = useVisible(arrowHelper)
  return { arrowHelper, show }
}

/**
 * useAxesHelper 返回类型
 */
export type UseAxesHelperReturns = {
  /** 坐标轴辅助线实例 */
  axesHelper: AxesHelper
  /** 可见性控制 */
  show: Ref<boolean>
}

/**
 * 使用坐标轴辅助线
 *
 * @param size - 坐标轴长度
 * @returns 坐标轴辅助线实例与可见性控制
 *
 * @example
 * ```ts
 * import { useAxesHelper } from '@oiij/three-js/utils'
 *
 * const { axesHelper, show } = useAxesHelper(5)
 * scene.add(axesHelper)
 * ```
 */
export function useAxesHelper(size = 10): UseAxesHelperReturns {
  const axesHelper = new AxesHelper(size)
  const { show } = useVisible(axesHelper)
  return { axesHelper, show }
}

/**
 * 包围盒辅助线选项
 */
export type BoxHelperOptions = {
  /** 线条颜色 */
  color?: ColorRepresentation
}

/**
 * useBoxHelper 返回类型
 */
export type UseBoxHelperReturns = {
  /** 包围盒辅助线实例 */
  boxHelper: BoxHelper
  /** 可见性控制 */
  show: Ref<boolean>
}

/**
 * 使用包围盒辅助线
 *
 * @param object - 需要包裹的对象
 * @param options - 包围盒辅助线选项
 * @returns 包围盒辅助线实例与可见性控制
 *
 * @example
 * ```ts
 * import { useBoxHelper } from '@oiij/three-js/utils'
 *
 * const { boxHelper, show } = useBoxHelper(mesh, { color: 0xFFFF00 })
 * scene.add(boxHelper)
 * ```
 */
export function useBoxHelper(object: Object3D, options?: BoxHelperOptions): UseBoxHelperReturns {
  const boxHelper = new BoxHelper(object, options?.color)
  const { show } = useVisible(boxHelper)
  return { boxHelper, show }
}

/**
 * 网格辅助线选项
 */
export type GridHelperOptions = {
  /**
   * 网格尺寸
   * @default 10
   */
  size?: number
  /**
   * 分割数量
   * @default 10
   */
  divisions?: number
  /**
   * 中心线颜色
   */
  colorCenterLine?: ColorRepresentation
  /**
   * 网格线颜色
   */
  colorGrid?: ColorRepresentation
}

/**
 * useGridHelper 返回类型
 */
export type UseGridHelperReturns = {
  /** 网格辅助线实例 */
  gridHelper: GridHelper
  /** 可见性控制 */
  show: Ref<boolean>
}

/**
 * 使用网格辅助线
 *
 * @param options - 网格辅助线选项
 * @returns 网格辅助线实例与可见性控制
 *
 * @example
 * ```ts
 * import { useGridHelper } from '@oiij/three-js/utils'
 *
 * const { gridHelper, show } = useGridHelper({ size: 20, divisions: 20 })
 * scene.add(gridHelper)
 * ```
 */
export function useGridHelper(options?: GridHelperOptions): UseGridHelperReturns {
  const { size = 10, divisions = 10, colorCenterLine, colorGrid } = options ?? {}
  const gridHelper = new GridHelper(size, divisions, colorCenterLine, colorGrid)
  const { show } = useVisible(gridHelper)
  return { gridHelper, show }
}

/**
 * 极坐标网格辅助线选项
 */
export type PolarGridHelperOptions = {
  /**
   * 半径
   * @default 10
   */
  radius?: number
  /**
   * 扇形数量
   * @default 16
   */
  sectors?: number
  /**
   * 圆环数量
   * @default 8
   */
  rings?: number
  /**
   * 圆环分割数
   * @default 64
   */
  divisions?: number
  /** 颜色 1 */
  color1?: ColorRepresentation
  /** 颜色 2 */
  color2?: ColorRepresentation
}

/**
 * usePolarGridHelper 返回类型
 */
export type UsePolarGridHelperReturns = {
  /** 极坐标网格辅助线实例 */
  polarGridHelper: PolarGridHelper
  /** 可见性控制 */
  show: Ref<boolean>
}

/**
 * 使用极坐标网格辅助线
 *
 * @param options - 极坐标网格辅助线选项
 * @returns 极坐标网格辅助线实例与可见性控制
 *
 * @example
 * ```ts
 * import { usePolarGridHelper } from '@oiij/three-js/utils'
 *
 * const { polarGridHelper } = usePolarGridHelper({ radius: 15, rings: 12 })
 * scene.add(polarGridHelper)
 * ```
 */
export function usePolarGridHelper(options?: PolarGridHelperOptions): UsePolarGridHelperReturns {
  const { radius = 10, sectors = 16, rings = 8, divisions = 64, color1, color2 } = options ?? {}
  const polarGridHelper = new PolarGridHelper(radius, sectors, rings, divisions, color1, color2)
  const { show } = useVisible(polarGridHelper)
  return { polarGridHelper, show }
}
