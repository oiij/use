import type { Mesh, Object3D } from 'three'

/**
 * 判断对象是否为网格
 *
 * @param object - 待判断的对象
 * @returns 是否为网格对象
 *
 * @example
 * ```ts
 * import { isMesh } from '@oiij/three-js/utils'
 *
 * object.traverse((child) => {
 *   if (isMesh(child))
 *     console.log(child.geometry)
 * })
 * ```
 */
export function isMesh(object?: Object3D): object is Mesh {
  return object?.type === 'Mesh'
}
