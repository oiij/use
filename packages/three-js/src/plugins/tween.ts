import type { Camera, Object3D } from 'three'
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Easing, Group, Tween } from '@tweenjs/tween.js'
import { Vector3 } from 'three'
import { useDisposable } from '../utils/_utils'

/**
 * 缓动函数
 */
export type EasingFunction = (amount: number) => number

/**
 * 相机补间选项
 */
export type CameraTweenOptions = {
  /**
   * 持续时间（毫秒）
   * @default 1000
   */
  duration?: number
  /**
   * 缓动函数
   * @default Easing.Quadratic.InOut
   */
  easing?: EasingFunction
}

/**
 * 相机补间目标
 */
export type CameraTweenTarget = {
  /** 相机位置 X */
  x: number
  /** 相机位置 Y */
  y: number
  /** 相机位置 Z */
  z: number
  /** 观察点 X */
  targetX: number
  /** 观察点 Y */
  targetY: number
  /** 观察点 Z */
  targetZ: number
}

/**
 * useTween 返回类型
 */
export type UseTweenReturns = {
  /** 补间动画组 */
  tweenGroup: Group
  /** 推进补间动画 */
  update: (time?: number) => void
  /** 创建补间动画 */
  createTween: <T extends Record<string, any>>(from: T) => Tween<T>
  /** 相机位移动画 */
  cameraTween: (camera: Camera, controls: OrbitControls, target: CameraTweenTarget, options?: CameraTweenOptions) => Tween<CameraTweenTarget>
  /** 相机看向物体 */
  lookAtObject: (camera: Camera, controls: OrbitControls, object: Object3D, distance?: number) => Tween<CameraTweenTarget>
  /** 清空全部补间动画，可重复调用 */
  dispose: () => void
}

/**
 * 使用补间动画
 *
 * @returns 补间动画组与控制方法
 *
 * @example
 * ```ts
 * import { useTween } from '@oiij/three-js/plugins'
 *
 * const { createTween, update } = useTween()
 * const { onLoop } = useThreeJs(canvasRef)
 *
 * onLoop(() => update())
 *
 * createTween({ x: 0 })
 *   .to({ x: 10 }, 1000)
 *   .onUpdate(({ x }) => {
 *     mesh.position.x = x
 *   })
 *   .start()
 * ```
 */
export function useTween(): UseTweenReturns {
  const tweenGroup = new Group()

  /**
   * 创建补间动画
   *
   * @param from - 起始值
   * @returns 补间实例
   */
  function createTween<T extends Record<string, any>>(from: T): Tween<T> {
    const tween = new Tween<T>(from)
    tweenGroup.add(tween)
    return tween
  }

  /**
   * 相机位移与观察点补间
   *
   * @param camera - 相机
   * @param controls - 轨道控制器
   * @param target - 目标位置与观察点
   * @param options - 补间选项
   * @returns 补间实例
   *
   * @example
   * ```ts
   * const { cameraTween } = useTween()
   *
   * cameraTween(camera, controls, {
   *   x: 5, y: 5, z: 5,
   *   targetX: 0, targetY: 0, targetZ: 0,
   * }, { duration: 800 })
   * ```
   */
  function cameraTween(camera: Camera, controls: OrbitControls, target: CameraTweenTarget, options?: CameraTweenOptions): Tween<CameraTweenTarget> {
    const { duration = 1000, easing = Easing.Quadratic.InOut } = options ?? {}
    const { x, y, z } = camera.position
    const { x: targetX, y: targetY, z: targetZ } = controls.target

    return createTween({ x, y, z, targetX, targetY, targetZ })
      .to(target, duration)
      .easing(easing)
      .onUpdate(({ x, y, z, targetX, targetY, targetZ }) => {
        camera.position.set(x, y, z)
        controls.target.set(targetX, targetY, targetZ)
        controls.update()
      })
      .start()
  }

  /**
   * 相机看向物体
   *
   * 保持当前观察角度，将相机移动到距物体 `distance` 的位置
   *
   * @param camera - 相机
   * @param controls - 轨道控制器
   * @param object - 目标物体
   * @param distance - 与物体的距离
   * @returns 补间实例
   *
   * @example
   * ```ts
   * const { lookAtObject } = useTween()
   * lookAtObject(camera, controls, mesh, 3)
   * ```
   */
  function lookAtObject(camera: Camera, controls: OrbitControls, object: Object3D, distance = 5): Tween<CameraTweenTarget> {
    const target = new Vector3()
    object.getWorldPosition(target)

    const direction = camera.position.clone().sub(target)
    if (direction.lengthSq() === 0)
      direction.set(0, 0, 1)
    direction.normalize().multiplyScalar(distance)

    const position = target.clone().add(direction)
    return cameraTween(camera, controls, {
      x: position.x,
      y: position.y,
      z: position.z,
      targetX: target.x,
      targetY: target.y,
      targetZ: target.z,
    })
  }

  /**
   * 推进补间动画
   *
   * @param time - 指定时间戳，省略时使用当前时间
   *
   * @example
   * ```ts
   * const { update } = useTween()
   * onLoop(() => update())
   * ```
   */
  function update(time?: number) {
    tweenGroup.update(time)
  }

  const dispose = useDisposable(() => {
    tweenGroup.removeAll()
  })

  return { tweenGroup, update, createTween, cameraTween, lookAtObject, dispose }
}
