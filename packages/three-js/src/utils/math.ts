import { Vector3 } from 'three'

/**
 * 经纬度转球面坐标
 *
 * @param R - 球体半径
 * @param longitude - 经度（角度制）
 * @param latitude - 纬度（角度制）
 * @param offset - 半径偏移倍数
 * @returns 球面上的三维坐标
 *
 * @example
 * ```ts
 * import { lon2xyz } from '@oiij/three-js/utils'
 *
 * lon2xyz(1, 0, 0) // Vector3(1, 0, 0)
 * lon2xyz(1, 0, 90) // Vector3(0, 1, 0)
 * ```
 */
export function lon2xyz(R: number, longitude: number, latitude: number, offset = 1): Vector3 {
  const lon = -longitude * Math.PI / 180
  const lat = latitude * Math.PI / 180

  const x = R * offset * Math.cos(lat) * Math.cos(lon)
  const y = R * offset * Math.sin(lat)
  const z = R * offset * Math.cos(lat) * Math.sin(lon)

  return new Vector3(x, y, z)
}
