import type { Router, RouteRecordRaw } from 'vue-router'
import type { AutoRouterInstance, AutoRouterPlugin } from './setup-auto-router'
import { getCurrentInstance, inject } from 'vue'
import { setupAutoRouter } from './setup-auto-router'

const __INJECTION_KEY__ = Symbol('auto-router')

/**
 * 获取自动路由实例
 *
 * 必须在组件 `setup` 中调用，且应用已安装 `createAutoRouter` 插件。
 *
 * @example
 * ```vue
 * <script setup>
 * import { useAutoRouter } from '@oiij/auto-router'
 *
 * const { loading, routes, flattenRoutes } = useAutoRouter()
 * </script>
 * ```
 *
 * **Returns**
 * 自动路由实例，包含路由配置、工具方法与清理函数
 */
export function useAutoRouter(): AutoRouterInstance {
  if (!getCurrentInstance()) {
    throw new Error('[auto-router] useAutoRouter() must be called inside setup().')
  }
  const router = inject<AutoRouterInstance>(__INJECTION_KEY__)
  if (!router) {
    throw new Error('[auto-router] Not provided. Make sure app.use(createAutoRouter(router, routes)) is called.')
  }
  return router
}

/**
 * 创建自动路由插件
 *
 * 必须在 Vue Router 之后安装。创建插件时即解析路由并注册导航守卫，
 * 安装后可通过 `useAutoRouter()` 或 `this.$autoRouter` 获取，
 * 应用卸载时会自动释放导航守卫。
 *
 * @param router - Vue Router 实例
 * @param routes - 路由配置数组
 *
 * @example
 * ```ts
 * import { createApp } from 'vue'
 * import { createRouter, createWebHistory } from 'vue-router'
 * import { routes } from 'vue-router/auto-routes'
 *
 * import { createAutoRouter } from '@oiij/auto-router'
 *
 * const app = createApp(App)
 * const router = createRouter({
 *   history: createWebHistory(),
 *   routes
 * })
 *
 * app.use(router)
 * app.use(createAutoRouter(router, routes))
 * app.mount('#app')
 * ```
 *
 * **Returns**
 * Vue 插件对象，同时展开自动路由实例的全部属性与方法
 */
export function createAutoRouter(router: Router, routes: readonly RouteRecordRaw[]): AutoRouterPlugin {
  const autoRouter = setupAutoRouter(router, routes)

  return {
    install(app) {
      app.config.globalProperties.$autoRouter = autoRouter
      app.provide(__INJECTION_KEY__, autoRouter)
      app.onUnmount(autoRouter.stop)
    },
    ...autoRouter,
  }
}

export type { AutoRouterInstance, AutoRouterPlugin } from './setup-auto-router'
export { setupAutoRouter } from './setup-auto-router'
