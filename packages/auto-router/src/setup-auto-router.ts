import type { Router, RouteRecordRaw } from 'vue-router'
import { cloneDeep } from 'es-toolkit'
import { computed, ref } from 'vue'
import { deepSortRoutes, flattenRoutes } from './_utils'

declare module 'vue-router' {
  // eslint-disable-next-line ts/consistent-type-definitions
  interface RouteMeta {
    sort?: number
  }
}

/**
 * 设置自动路由
 *
 * 解析路由配置，注册导航守卫跟踪加载状态，返回路由工具集与清理函数
 *
 * @param router - Vue Router 实例
 * @param routes - 原始路由配置数组
 * @returns 自动路由实例
 *
 * @example
 * ```ts
 * import { setupAutoRouter } from '@oiij/auto-router'
 * import { router } from './router'
 * import { routes } from 'vue-router/auto-routes'
 *
 * const { routes: sortedRoutes, flattenRoutes, loading, stop } = setupAutoRouter(router, routes)
 *
 * // 应用卸载时清理导航守卫
 * stop()
 * ```
 */
export function setupAutoRouter(router: Router, routes: readonly RouteRecordRaw[]) {
  const loading = ref(false)

  const stopBeforeEach = router.beforeEach(() => {
    loading.value = true
  })
  const stopAfterEach = router.afterEach(() => {
    loading.value = false
  })

  const sortedRoutes = deepSortRoutes(cloneDeep(routes))

  return {
    loading: computed(() => loading.value),
    routes: sortedRoutes,
    flattenRoutes: flattenRoutes(sortedRoutes),
    /** 释放导航守卫 */
    stop() {
      stopBeforeEach()
      stopAfterEach()
    },
  }
}

/**
 * 自动路由实例类型
 *
 * @remarks
 * 由 setupAutoRouter 函数返回的对象类型
 */
export type AutoRouterInstance = ReturnType<typeof setupAutoRouter>
