import type { WorldOptions } from 'cannon-es'
import { World } from 'cannon-es'
import { useDisposable } from '../utils/_utils'

/**
 * Cannon 物理世界选项
 */
export type CannonOptions = WorldOptions & {
  /**
   * 重力向量
   * @default [0, -9.82, 0]
   */
  gravity?: [number, number, number]
  /**
   * 固定步长（秒）
   * @default 1 / 60
   */
  fixedStep?: number
}

/**
 * useCannon 返回类型
 */
export type UseCannonReturns = {
  /** 物理世界 */
  world: World
  /** 推进物理模拟 */
  step: (delta?: number) => void
  /** 清空物理世界，可重复调用 */
  dispose: () => void
}

/**
 * 创建 Cannon.js 物理世界
 *
 * @param options - 物理世界选项
 * @returns 物理世界、步进方法与销毁方法
 *
 * @example
 * ```ts
 * import { useCannon } from '@oiij/three-js/plugins'
 * import { useThreeJs } from '@oiij/three-js'
 *
 * const { world, step } = useCannon({ gravity: [0, -9.82, 0] })
 * const { onLoop } = useThreeJs(canvasRef)
 *
 * onLoop(({ delta }) => {
 *   step(delta)
 * })
 * ```
 */
export function useCannon(options?: CannonOptions): UseCannonReturns {
  const { gravity = [0, -9.82, 0], fixedStep = 1 / 60, ...worldOptions } = options ?? {}
  const world = new World(worldOptions)
  world.gravity.set(...gravity)

  /**
   * 推进物理模拟
   *
   * @param delta - 距上一帧的时间（秒）
   */
  function step(delta = fixedStep) {
    world.step(fixedStep, delta, 10)
  }

  const dispose = useDisposable(() => {
    world.bodies.slice().forEach(body => world.removeBody(body))
    world.constraints.slice().forEach(constraint => world.removeConstraint(constraint))
  })

  return { world, step, dispose }
}
