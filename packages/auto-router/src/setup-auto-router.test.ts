import type { RouteRecordRaw } from 'vue-router'
import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { setupAutoRouter } from './setup-auto-router'

const Dummy = defineComponent({ render: () => null })

function createTestRouter(routes: RouteRecordRaw[]) {
  return createRouter({
    history: createMemoryHistory(),
    routes,
  })
}

describe('setupAutoRouter', () => {
  it('返回排序与扁平化后的路由，且不修改原始配置', () => {
    const source: RouteRecordRaw[] = [
      { path: '/b', meta: { sort: 2 }, component: Dummy },
      { path: '/a', meta: { sort: 1 }, component: Dummy },
    ]
    const router = createTestRouter([...source])

    const instance = setupAutoRouter(router, source)

    expect(instance.routes.map(route => route.path)).toEqual(['/a', '/b'])
    expect(instance.flattenRoutes.map(route => route.path)).toEqual(['/a', '/b'])
    expect(source.map(route => route.path)).toEqual(['/b', '/a'])

    instance.stop()
  })

  it('导航期间 loading 为 true，完成后恢复 false', async () => {
    const router = createTestRouter([
      { path: '/home', component: Dummy },
      { path: '/about', component: Dummy },
    ])
    const instance = setupAutoRouter(router, [])

    let loadingDuringNavigation = false
    router.beforeEach(() => {
      loadingDuringNavigation = instance.loading.value
    })

    await router.push('/home')

    expect(loadingDuringNavigation).toBe(true)
    expect(instance.loading.value).toBe(false)

    instance.stop()
  })

  it('stop 后不再跟踪导航状态', async () => {
    const router = createTestRouter([
      { path: '/home', component: Dummy },
      { path: '/about', component: Dummy },
    ])
    const instance = setupAutoRouter(router, [])

    let loadingDuringNavigation = true
    router.beforeEach(() => {
      loadingDuringNavigation = instance.loading.value
    })

    instance.stop()
    await router.push('/about')

    expect(loadingDuringNavigation).toBe(false)
    expect(instance.loading.value).toBe(false)
  })
})
