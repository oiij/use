import type { RouteRecordRaw } from 'vue-router'
import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { deepSortRoutes, flattenRoutes } from './_utils'

const Dummy = defineComponent({ render: () => null })

describe('deepSortRoutes', () => {
  it('按 meta.sort 排序且不修改原数组', () => {
    const routes: RouteRecordRaw[] = [
      { path: '/b', meta: { sort: 2 }, component: Dummy },
      { path: '/a', meta: { sort: 1 }, component: Dummy },
      { path: '/c', component: Dummy },
    ]

    const sorted = deepSortRoutes(routes)

    expect(sorted.map(route => route.path)).toEqual(['/a', '/b', '/c'])
    expect(routes.map(route => route.path)).toEqual(['/b', '/a', '/c'])
    expect(sorted[0]).not.toBe(routes[1])
  })

  it('递归排序 children', () => {
    const routes: RouteRecordRaw[] = [
      {
        path: '/group',
        meta: { sort: 2 },
        children: [
          { path: 'b', meta: { sort: 2 }, component: Dummy },
          { path: 'a', meta: { sort: 1 }, component: Dummy },
        ],
      },
      { path: '/first', meta: { sort: 1 }, component: Dummy },
    ]

    const sorted = deepSortRoutes(routes)

    expect(sorted.map(route => route.path)).toEqual(['/first', '/group'])
    expect(sorted[1]?.children?.map(route => route.path)).toEqual(['a', 'b'])
  })
})

describe('flattenRoutes', () => {
  it('递归展平嵌套路由且移除 children 字段', () => {
    const routes: RouteRecordRaw[] = [
      {
        path: '/',
        children: [
          { path: '/a', component: Dummy },
          { path: '/b', component: Dummy },
        ],
      },
      { path: '/c', component: Dummy },
    ]

    const flat = flattenRoutes(routes)

    expect(flat.map(route => route.path)).toEqual(['/', '/a', '/b', '/c'])
    expect(flat[0]).not.toHaveProperty('children')
  })
})
