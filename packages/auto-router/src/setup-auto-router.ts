import type { App, ComputedRef } from 'vue'
import type { Router, RouteRecordRaw } from 'vue-router'
import { computed, ref } from 'vue'
import { deepSortRoutes, flattenRoutes } from './_utils'

declare module 'vue-router' {
  // eslint-disable-next-line ts/consistent-type-definitions
  interface RouteMeta {
    sort?: number
  }
}

/**
 * 自动路由实例
 *
 * @example
 * ```ts
 * import { useAutoRouter } from '@oiij/auto-router'
 *
 * const { loading, routes, flattenRoutes, stop } = useAutoRouter()
 * console.log(loading.value, routes.length)
 * stop() // 释放导航守卫
 * ```
 */
export type AutoRouterInstance = {
  /**
   * 路由加载状态
   *
   * 通过导航守卫自动管理，路由切换开始时为 `true`，切换完成后为 `false`
   */
  loading: ComputedRef<boolean>
  /**
   * 解析并排序后的路由配置
   */
  routes: RouteRecordRaw[]
  /**
   * 扁平化后的路由配置
   */
  flattenRoutes: RouteRecordRaw[]
  /**
   * 释放导航守卫
   *
   * @example
   * ```ts
   * stop()
   * ```
   */
  stop: () => void
}

/**
 * 自动路由 Vue 插件
 *
 * @example
 * ```ts
 * import { createAutoRouter } from '@oiij/auto-router'
 *
 * app.use(createAutoRouter(router, routes))
 * ```
 */
export type AutoRouterPlugin = AutoRouterInstance & {
  /**
   * Vue 插件安装函数，由 `app.use()` 调用
   */
  install: (app: App) => void
}

/**
 * 设置自动路由
 *
 * 解析路由配置，注册导航守卫跟踪加载状态，返回路由工具集与清理函数
 *
 * @param router - Vue Router 实例
 * @param routes - 原始路由配置数组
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
 *
 * **Returns**
 * 自动路由实例，包含加载状态、排序后的路由配置、扁平化路由与清理方法
 */
export function setupAutoRouter(router: Router, routes: readonly RouteRecordRaw[]): AutoRouterInstance {
  const loading = ref(false)

  const stopBeforeEach = router.beforeEach(() => {
    loading.value = true
  })
  const stopAfterEach = router.afterEach(() => {
    loading.value = false
  })

  // deepSortRoutes 已递归返回新数组与新对象，无需额外深拷贝
  const sortedRoutes = deepSortRoutes(routes)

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
