// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { NPagination, NSelect } from 'naive-ui'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { NPresetSelect } from './index'

async function api() {
  return {
    list: [{ id: 1, name: '成员 1' }, { id: 2, name: '成员 2' }],
    count: 100,
  }
}

async function openSelect(wrapper: ReturnType<typeof mount>) {
  await wrapper.find('.n-base-selection').trigger('click')
  await flushPromises()
  await nextTick()
}

function getAction() {
  return document.body.querySelector('.n-base-select-menu__action')
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('nPresetSelect 底部区域', () => {
  it('footer-extra 与分页器并排渲染，extra 在前', async () => {
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: {
        api,
        fields: { label: 'name', value: 'id' },
        pagination: { pageSizes: [10, 20] },
      },
      slots: {
        'footer-extra': '<button class="demo-extra">新增</button>',
      },
    })

    await openSelect(wrapper)

    const action = getAction()
    expect(action).not.toBeNull()
    expect(action?.querySelector('.demo-extra')?.textContent).toBe('新增')

    const extra = action?.querySelector('.demo-extra')
    const pagination = action?.querySelector('.n-pagination')
    expect(pagination).not.toBeNull()
    // extra 在分页器之前
    expect(
      extra!.compareDocumentPosition(pagination!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    // 分页器默认 small
    expect(wrapper.findComponent(NPagination).props('size')).toBe('small')

    wrapper.unmount()
  })

  it('传 footer 时完全替换底部区域，footer-extra 与分页器都不渲染', async () => {
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: {
        api,
        fields: { label: 'name', value: 'id' },
        pagination: { pageSizes: [10, 20] },
      },
      slots: {
        'footer': '<span class="demo-footer">共 100 条 / 第 1 页</span>',
        'footer-extra': '<button class="demo-extra">新增</button>',
      },
    })

    await openSelect(wrapper)

    const action = getAction()
    expect(action?.querySelector('.demo-footer')?.textContent).toBe('共 100 条 / 第 1 页')
    expect(action?.querySelector('.demo-extra')).toBeNull()
    expect(action?.querySelector('.n-pagination')).toBeNull()

    wrapper.unmount()
  })

  it('没有 footer / footer-extra / pagination 时不渲染空底部', async () => {
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: { api, fields: { label: 'name', value: 'id' } },
    })

    await openSelect(wrapper)

    expect(getAction()).toBeNull()

    wrapper.unmount()
  })

  it('只传 footer-extra 时也会渲染底部区域', async () => {
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: { api, fields: { label: 'name', value: 'id' } },
      slots: { 'footer-extra': '<button class="demo-extra">新增</button>' },
    })

    await openSelect(wrapper)

    const action = getAction()
    expect(action).not.toBeNull()
    expect(action?.querySelector('.demo-extra')?.textContent).toBe('新增')
    // 没传 pagination 时不应出现分页器
    expect(action?.querySelector('.n-pagination')).toBeNull()

    wrapper.unmount()
  })

  it('分页器默认 small，可通过 pagination.size 覆盖', async () => {
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: {
        api,
        fields: { label: 'name', value: 'id' },
        pagination: { pageSizes: [10], size: 'medium' },
      },
    })

    await openSelect(wrapper)

    // 显式传入的 size 优先于组件默认的 small
    expect(wrapper.findComponent(NPagination).props('size')).toBe('medium')

    wrapper.unmount()
  })
})

describe('nPresetSelect 请求联动', () => {
  /** 记录每次 api 调用入参 */
  function createApi(rows: { id: number, name: string }[] = [{ id: 1, name: '成员 1' }, { id: 2, name: '成员 2' }]) {
    const calls: Record<string, unknown>[] = []
    const handler = async (params: Record<string, unknown>) => {
      calls.push({ ...params })
      return { list: rows, count: 100 }
    }
    return { calls, handler }
  }

  it('首次展开下拉发起请求，入参带 page / pageSize / search', async () => {
    const { calls, handler } = createApi()
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: { api: handler, fields: { label: 'name', value: 'id' } },
    })

    await openSelect(wrapper)

    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({ page: 1, pageSize: 10, search: null })

    wrapper.unmount()
  })

  it('选项的 label / value 由 fields 映射，不会全部变成 undefined', async () => {
    const { handler } = createApi()
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: { api: handler, fields: { label: 'name', value: 'id' } },
    })

    await openSelect(wrapper)

    // 回归：optionFormat 返回标准键与自定义字段冲突时，所有选项 value 都是 undefined（表现为整列高亮 / 无文字）
    expect(wrapper.findComponent(NSelect).props('options')).toEqual([
      { label: '成员 1', value: 1 },
      { label: '成员 2', value: 2 },
    ])

    wrapper.unmount()
  })

  it('选中选项派发 update:value 与 updateValue，并带上原始行', async () => {
    const { handler } = createApi()
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: { api: handler, fields: { label: 'name', value: 'id' }, value: null },
    })

    await openSelect(wrapper)
    wrapper.findComponent(NSelect).vm.$emit('update:value', 2, { label: '成员 2', value: 2 })
    await flushPromises()
    await nextTick()

    const valueEvent = wrapper.emitted('update:value')?.at(-1) as unknown[]
    expect(valueEvent?.[0]).toBe(2)
    expect(valueEvent?.[2]).toEqual({ id: 2, name: '成员 2' })
    expect(wrapper.emitted('updateValue')?.at(-1)?.[0]).toBe(2)

    wrapper.unmount()
  })

  it('搜索按 debounce:false 立即带 search 参数并回到第一页', async () => {
    const { calls, handler } = createApi()
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: { api: handler, fields: { label: 'name', value: 'id' }, debounce: false },
    })

    await openSelect(wrapper)
    await wrapper.find('input').setValue('张')
    await flushPromises()

    expect(wrapper.emitted('search')?.at(-1)?.[0]).toBe('张')
    expect(calls.at(-1)).toMatchObject({ page: 1, search: '张' })

    wrapper.unmount()
  })

  it('点击分页器只把 page / pageSize 交给请求，不重复派发 update:value', async () => {
    const { calls, handler } = createApi()
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: {
        api: handler,
        fields: { label: 'name', value: 'id' },
        pagination: { pageSizes: [10, 20] },
      },
    })

    await openSelect(wrapper)
    wrapper.findComponent(NPagination).vm.$emit('update:page', 3)
    await flushPromises()

    expect(wrapper.emitted('update:page')?.at(-1)?.[0]).toBe(3)
    expect(calls.at(-1)).toMatchObject({ page: 3 })
    expect(wrapper.emitted('update:value')).toBeUndefined()

    wrapper.unmount()
  })

  it('pagination 里的 pageSize 不参与请求，只认 defaultParams', async () => {
    const { calls, handler } = createApi()
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: {
        api: handler,
        fields: { label: 'name', value: 'id' },
        // 类型上已禁止传 pageSize，这里模拟 JS 调用方绕过类型检查的情况
        pagination: { pageSize: 20 } as never,
      },
    })

    await openSelect(wrapper)

    // 回归：pageSize 只改到展示层时，分页器显示 20 条、请求按 10 条取数，翻页会重复或漏行
    expect(calls[0]).toMatchObject({ pageSize: 10 })
    expect(wrapper.findComponent(NPagination).props('pageSize')).toBe(10)

    wrapper.unmount()
  })

  it('defaultParams 里的 pageSize 同时作用于请求与分页器', async () => {
    const { calls, handler } = createApi()
    const wrapper = mount(NPresetSelect, {
      attachTo: document.body,
      props: {
        api: handler,
        fields: { label: 'name', value: 'id' },
        defaultParams: { pageSize: 20 },
        pagination: { pageSizes: [10, 20] },
      },
    })

    await openSelect(wrapper)

    expect(calls[0]).toMatchObject({ pageSize: 20 })
    expect(wrapper.findComponent(NPagination).props('pageSize')).toBe(20)

    wrapper.unmount()
  })
})
