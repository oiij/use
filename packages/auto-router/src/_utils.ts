import type { RouteRecordRaw } from 'vue-router'

/**
 * 按 `meta.sort` 字段深度递归排序路由数组
 *
 * 数值越小排越前；未显式设置 sort 的路由排到末尾
 *
 * @param routes - 原始路由数组
 * @returns 排序后的新路由数组（不修改原数组，children 同样递归排序）
 *
 * @example
 * ```ts
 * const sorted = deepSortRoutes([
 *   { path: '/b', meta: { sort: 2 } },
 *   { path: '/a', meta: { sort: 1 } },
 *   { path: '/c' },
 * ])
 * // => [{ path: '/a' }, { path: '/b' }, { path: '/c' }]
 * ```
 *
 * @internal
 */
export function deepSortRoutes(routes: readonly RouteRecordRaw[]): RouteRecordRaw[] {
  return routes
    .toSorted((a, b) => (a.meta?.sort ?? Infinity) - (b.meta?.sort ?? Infinity))
    .map(route => ({
      ...route,
      children: route.children ? deepSortRoutes(route.children) : undefined,
    }) as RouteRecordRaw)
}

/**
 * 将嵌套的路由数组扁平化为一维数组
 *
 * 递归提取每个路由自身及其所有后代路由
 *
 * @param routes - 可能包含嵌套 children 的路由数组
 * @returns 扁平化后的路由数组，原始嵌套结构保持不变
 *
 * @example
 * ```ts
 * const flat = flattenRoutes([
 *   { path: '/', children: [{ path: '/a' }, { path: '/b' }] },
 *   { path: '/c' },
 * ])
 * // => [{ path: '/' }, { path: '/a' }, { path: '/b' }, { path: '/c' }]
 * ```
 *
 * @internal
 */
export function flattenRoutes(routes: RouteRecordRaw[]): RouteRecordRaw[] {
  const result: RouteRecordRaw[] = []
  for (const route of routes) {
    const { children, ...rest } = route as RouteRecordRaw & { children?: RouteRecordRaw[] }
    result.push(rest as RouteRecordRaw)
    if (children?.length)
      result.push(...flattenRoutes(children))
  }
  return result
}
