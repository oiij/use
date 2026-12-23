// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearRequestCache } from '../../composables/_request-cache'
import RemoteRequest from './RemoteRequest.vue'

type Row = { id: number, name: string }

function mountRequest(api: (params: Record<string, unknown>) => Promise<unknown>, props: Record<string, unknown> = {}) {
  return mount(RemoteRequest as never, {
    props: { api, ...props } as never,
    slots: { default: '<i class="slot-content" />' },
  })
}

afterEach(() => {
  clearRequestCache()
  vi.restoreAllMocks()
})

describe('remoteRequest 事件桥接', () => {
  it('自动请求时依次派发 before / success / finally', async () => {
    const data = { list: [{ id: 1, name: 'a' }] as Row[], count: 1 }
    const wrapper = mountRequest(async () => data)
    await flushPromises()

    expect(wrapper.emitted('before')).toHaveLength(1)
    expect(wrapper.emitted('success')?.[0]?.[0]).toMatchObject({ count: 1 })
    expect(wrapper.emitted('finally')).toHaveLength(1)
    expect(wrapper.emitted('error')).toBeUndefined()
  })

  it('请求失败派发 error 与 finally，不派发 success', async () => {
    const error = new Error('boom')
    const wrapper = mountRequest(async () => {
      throw error
    })
    await flushPromises()

    expect(wrapper.emitted('error')?.[0]?.[0]).toBe(error)
    expect(wrapper.emitted('finally')).toHaveLength(1)
    expect(wrapper.emitted('success')).toBeUndefined()
  })

  it('manual 为 true 时挂载不发请求，调用 run 后才发', async () => {
    const api = vi.fn(async () => ({ list: [] as Row[], count: 0 }))
    const wrapper = mountRequest(api, { manual: true })
    await flushPromises()
    expect(api).not.toHaveBeenCalled()

    ;(wrapper.vm as unknown as { run: () => void }).run()
    await flushPromises()

    expect(api).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('before')).toHaveLength(1)
  })
})

describe('remoteRequest 插槽透出', () => {
  it('插槽属性拿到解包后的 loading / list / pagination', async () => {
    const wrapper = mount(RemoteRequest as never, {
      props: {
        api: async () => ({ list: [{ id: 1, name: 'a' }] as Row[], count: 7 }),
      } as never,
      slots: {
        default: `<template #default="{ loading, list, pagination }">
          <i class="slot-probe">{{ loading }}|{{ list.length }}|{{ pagination.itemCount }}</i>
        </template>`,
      },
    })
    await flushPromises()

    expect(wrapper.find('.slot-probe').text()).toBe('false|1|7')
  })

  it('默认字段名可从响应里取到 list / count', async () => {
    const wrapper = mountRequest(async () => ({ list: [{ id: 2, name: 'b' }] as Row[], count: 3 }))
    await flushPromises()

    // defineExpose 的 ref 在实例代理上会被自动解包
    expect((wrapper.vm as unknown as { list: Row[] }).list).toHaveLength(1)
    expect((wrapper.vm as unknown as { pagination: { itemCount: number } }).pagination.itemCount).toBe(3)
  })

  it('fields 支持点路径读取嵌套响应', async () => {
    const wrapper = mountRequest(
      async () => ({ data: { items: [{ id: 3, name: 'c' }] as Row[], total: 9 } }),
      { fields: { list: 'data.items', count: 'data.total' } },
    )
    await flushPromises()

    expect((wrapper.vm as unknown as { list: Row[] }).list).toEqual([{ id: 3, name: 'c' }])
  })
})
