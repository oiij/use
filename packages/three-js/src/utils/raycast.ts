import type { Camera, Intersection, Object3D, WebGLRenderer } from 'three'
import { Raycaster, Vector2 } from 'three'

const raycaster = new Raycaster()
const pointer = new Vector2()

/**
 * 检测鼠标位置与对象是否相交
 *
 * @param renderer - WebGL 渲染器，用于获取画布尺寸
 * @param camera - 相机
 * @param objects - 待检测的对象或对象数组
 * @param event - 鼠标事件
 * @param recursive - 是否递归检测子对象
 * @returns 按距离排序的相交结果
 *
 * @example
 * ```ts
 * import { intersectObjects } from '@oiij/three-js/utils'
 *
 * canvas.addEventListener('click', (event) => {
 *   const hits = intersectObjects(renderer, camera, scene.children, event)
 *   console.log(hits[0]?.object)
 * })
 * ```
 */
export function intersectObjects(
  renderer: WebGLRenderer,
  camera: Camera,
  objects: Object3D | Object3D[],
  event: PointerEvent | MouseEvent,
  recursive = true,
): Intersection[] {
  const rect = renderer.domElement.getBoundingClientRect()
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(pointer, camera)
  return raycaster.intersectObjects(Array.isArray(objects) ? objects : [objects], recursive)
}
