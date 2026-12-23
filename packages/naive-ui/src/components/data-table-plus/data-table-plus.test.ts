// @vitest-environment happy-dom
import type { DataTableColumns } from 'naive-ui'
import { flushPromises, mount } from '@vue/test-utils'
import { NDataTable, NPagination } from 'naive-ui'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearRequestCache } from '../../composables/_request-cache'
import DataTablePlus from './DataTablePlus.vue'

type Row = { id: number, name: string }

type TableApi = (params: Record<string, unknown>) => Promise<{ list: Row[], count: number }>

function mountTable(options: {
  api?: TableApi
  columns: DataTableColumns<Row>
  pagination?: boolean
  props?: Record<string, unknown>
} = { columns: [] }) {
  const api = vi.fn(options.api ?? (async () => ({ list: [{ id: 1, name: 'a' }], count: 1 })))
  const wrapper = mount(DataTablePlus as never, {
    props: {
      api,
      columns: options.columns,
      pagination: options.pagination,
      dataTableProps: { style: 'height: 200px' },
      ...options.props,
    } as never,
  })
  return { wrapper, api }
}

function findTable(wrapper: ReturnType<typeof mountTable>['wrapper']) {
  return wrapper.findComponent(NDataTable)
}

afterEach(() => {
  clearRequestCache()
  vi.restoreAllMocks()
})

describe('dataTablePlus 列配置隔离', () => {
  it('内部使用列副本，父级列对象不会被写入筛选 / 排序状态', async () => {
    const parentColumn = { key: 'name', title: '名称', sorter: true }
    const { wrapper } = mountTable({ columns: [parentColumn] as DataTableColumns<Row> })
    await flushPromises()

    const passed = findTable(wrapper).props('columns') as unknown as Record<string, unknown>[]
    expect(passed[0]).not.toBe(parentColumn)
    expect(passed[0]?.sortOrder).toBe(false)
    expect(parentColumn).not.toHaveProperty('sortOrder')
  })

  it('父级传入冻结的列数组时不会抛错', async () => {
    const columns = Object.freeze([
      Object.freeze({ key: 'name', title: '名称' }),
    ]) as unknown as DataTableColumns<Row>

    expect(() => mountTable({ columns })).not.toThrow()
    await flushPromises()
  })

  it('父级替换 columns 后内部副本同步更新', async () => {
    const first = [{ key: 'name', title: '名称' }] as DataTableColumns<Row>
    const { wrapper } = mountTable({ columns: first })
    await flushPromises()
    expect((findTable(wrapper).props('columns') as unknown[]).length).toBe(1)

    const next = [
      { key: 'name', title: '名称' },
      { key: 'extra', title: '扩展' },
    ] as DataTableColumns<Row>
    await wrapper.setProps({ columns: next } as never)
    await flushPromises()

    expect((findTable(wrapper).props('columns') as unknown[]).length).toBe(2)
  })
})

describe('dataTablePlus 请求入参', () => {
  it('排序事件把 sorter 参数交给 api，并回到第一页', async () => {
    const parentColumn = { key: 'name', title: '名称', sorter: true }
    const { wrapper, api } = mountTable({ columns: [parentColumn] as DataTableColumns<Row> })
    await flushPromises()

    findTable(wrapper).vm.$emit('update:sorter', { columnKey: 'name', order: 'descend', sorter: true })
    await flushPromises()

    const params = vi.mocked(api).mock.calls.at(-1)?.[0] as Record<string, unknown>
    expect(params.page).toBe(1)
    expect(params.sorter).toEqual({
      name: { columnKey: 'name', order: 'descend', sorter: true },
    })
    expect(parentColumn).not.toHaveProperty('sortOrder')
  })

  it('筛选事件把 filter 参数交给 api', async () => {
    const { wrapper, api } = mountTable({ columns: [{ key: 'name', title: '名称' }] as DataTableColumns<Row> })
    await flushPromises()

    findTable(wrapper).vm.$emit('update:filters', { name: 'a' }, { key: 'name' })
    await flushPromises()

    const params = vi.mocked(api).mock.calls.at(-1)?.[0] as Record<string, unknown>
    expect(params.page).toBe(1)
    expect(params.filter).toEqual({ name: 'a' })
  })

  it('默认分页每页数量与 DEFAULT_PAGE_SIZES 一致', async () => {
    const { wrapper } = mountTable({ columns: [{ key: 'name', title: '名称' }] as DataTableColumns<Row>, pagination: true })
    await flushPromises()

    expect(wrapper.findComponent(NPagination).props('pageSizes')).toEqual([10, 20, 30, 50, 100])
  })

  it('pagination 里的 pageSize 不参与请求，只认 defaultParams', async () => {
    const { api, wrapper } = mountTable({
      columns: [{ key: 'name', title: '名称' }] as DataTableColumns<Row>,
      props: { pagination: { pageSize: 20 } },
    })
    await flushPromises()

    // 回归：pageSize 只改到展示层时，分页器显示 20 条、请求按 10 条取数，翻页会重复或漏行
    const params = vi.mocked(api).mock.calls.at(-1)?.[0] as Record<string, unknown>
    expect(params.pageSize).toBe(10)
    expect(wrapper.findComponent(NPagination).props('pageSize')).toBe(10)
  })

  it('defaultParams 里的 pageSize 同时作用于请求与分页器', async () => {
    const { api, wrapper } = mountTable({
      columns: [{ key: 'name', title: '名称' }] as DataTableColumns<Row>,
      props: { defaultParams: { pageSize: 20 }, pagination: { pageSizes: [10, 20] } },
    })
    await flushPromises()

    const params = vi.mocked(api).mock.calls.at(-1)?.[0] as Record<string, unknown>
    expect(params.pageSize).toBe(20)
    expect(wrapper.findComponent(NPagination).props('pageSize')).toBe(20)
  })
})

describe('dataTablePlus 列宽与行键', () => {
  it('数字 / px 列宽求和得到 scrollX', async () => {
    const { wrapper } = mountTable({
      columns: [
        { key: 'id', title: 'ID', width: 80 },
        { key: 'name', title: '名称', width: '120px' },
      ] as DataTableColumns<Row>,
    })
    await flushPromises()

    expect(findTable(wrapper).props('scrollX')).toBe(200)
  })

  it('百分比列宽无法换算时交给 naive-ui 自适应，不再算出 0', async () => {
    const { wrapper } = mountTable({
      columns: [
        { key: 'id', title: 'ID', width: '50%' },
        { key: 'name', title: '名称', width: '50%' },
      ] as DataTableColumns<Row>,
    })
    await flushPromises()

    expect(findTable(wrapper).props('scrollX')).toBeUndefined()
  })

  it('行缺少 rowKey 字段时按行下标兜底并只告警一次', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountTable({
      columns: [{ key: 'name', title: '名称' }] as DataTableColumns<Row>,
      api: async () => ({ list: [{ name: 'a' }, { name: 'b' }] as unknown as Row[], count: 2 }),
    })
    await flushPromises()

    const rowKey = findTable(wrapper).props('rowKey') as (row: Row, index?: number) => unknown
    expect(rowKey({ name: 'a' } as Row, 0)).toBe(0)
    expect(rowKey({ name: 'b' } as Row, 1)).toBe(1)
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe('dataTablePlus 类名', () => {
  it('结构与分页器的类名都由 cName 派生，渲染结果与 BEM 约定一致', async () => {
    const { wrapper } = mountTable({
      columns: [{ key: 'name', title: '名称' }] as DataTableColumns<Row>,
      pagination: true,
    })
    await flushPromises()

    expect(wrapper.classes()).toContain('n-data-table-plus')
    expect(wrapper.find('.n-data-table-plus__header').exists()).toBe(true)
    expect(wrapper.find('.n-data-table-plus__body').exists()).toBe(true)
    expect(wrapper.find('.n-data-table-plus__footer').exists()).toBe(true)
    expect(wrapper.find('.n-data-table-plus__pagination').exists()).toBe(true)
  })
})
