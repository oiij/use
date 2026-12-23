// @vitest-environment happy-dom
import type { PresetSelectEmits, PresetSelectProps, PresetSelectValue } from './index'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, shallowRef } from 'vue'
import { clearRequestCache } from '../../composables/_request-cache'
import { usePresetSelect } from './use-preset-select'

type Row = { value: number, label: string }
type Params = { page?: number, pageSize?: number, search?: string | null }

function mountSelect(api: (params: Params) => Promise<{ list: Row[], count: number }>, extra: Record<string, unknown> = {}) {
  let instance: ReturnType<typeof usePresetSelect<PresetSelectValue, Params, { list: Row[], count: number }, Row>> | undefined
  const emitted: unknown[][] = []

  const Host = defineComponent({
    setup() {
      const selectInstRef = shallowRef(null)
      const props = { api, value: null, ...extra } as unknown as PresetSelectProps<PresetSelectValue, Params, { list: Row[], count: number }, Row>
      const emit = ((...args: unknown[]) => {
        emitted.push(args)
      }) as unknown as PresetSelectEmits<PresetSelectValue, Params, { list: Row[], count: number }, Row>
      instance = usePresetSelect<PresetSelectValue, Params, { list: Row[], count: number }, Row>(props, emit, selectInstRef)
      return () => h('div')
    },
  })

  mount(Host)
  if (!instance)
    throw new Error('usePresetSelect 未初始化')
  return { select: instance, emitted }
}

const pageRows: Record<number, Row[]> = {
  1: [{ value: 1, label: 'A' }],
  2: [{ value: 2, label: 'B' }],
}

const allRows: Row[] = Array.from({ length: 300 }, (_, index) => ({ value: index + 1, label: `L${index + 1}` }))

function createApi() {
  return vi.fn(async (params: Params) => {
    const page = params.page ?? 1
    return { list: pageRows[page] ?? [], count: 2 }
  })
}

afterEach(() => {
  clearRequestCache()
})

describe('usePresetSelect 已选项缓存', () => {
  it('选中后切换分页仍能还原 label 与原始行', async () => {
    const { select } = mountSelect(createApi())

    select.runParams({ page: 1 } as Params)
    await flushPromises()
    select.handlers.onUpdateValue(1, null)
    await flushPromises()

    select.runParams({ page: 2 } as Params)
    await flushPromises()

    expect(select.fallbackOption(1).label).toBe('A')
  })

  it('未选中的历史行不会常驻缓存', async () => {
    const { select } = mountSelect(createApi())

    select.runParams({ page: 1 } as Params)
    await flushPromises()
    select.runParams({ page: 2 } as Params)
    await flushPromises()

    // 第 1 页的行从未被选中，回落为默认 fallbackLabel
    expect(select.fallbackOption(1).label).toBe('1')
  })

  it('缓存按容量上限淘汰最久未使用的条目', async () => {
    const api = vi.fn(async (params: Params) => {
      if (params.search === 'all')
        return { list: allRows, count: allRows.length }
      return { list: [], count: 0 }
    })
    const { select } = mountSelect(api, { defaultParams: { search: 'all' } })

    select.runParams({ page: 1, search: 'all' } as Params)
    await flushPromises()

    for (const row of allRows)
      select.handlers.onUpdateValue(row.value, null)

    // 容量上限 200：最早选中的 1~100 已被淘汰，最后选中的仍在缓存
    expect(select.fallbackOption(1).label).toBe('1')
    expect(select.fallbackOption(300).label).toBe('L300')
  })

  it('选中事件回传原始行，未命中缓存时回落到当前页', async () => {
    const { select, emitted } = mountSelect(createApi())

    select.runParams({ page: 1 } as Params)
    await flushPromises()
    select.handlers.onUpdateValue(1, null)

    expect(emitted.at(-2)).toEqual(['update:value', 1, null, { value: 1, label: 'A' }])
    expect(emitted.at(-1)).toEqual(['updateValue', 1, null, { value: 1, label: 'A' }])
  })

  it('清空为 null 时原样回传，且不影响已选缓存', async () => {
    const { select, emitted } = mountSelect(createApi())

    select.runParams({ page: 1 } as Params)
    await flushPromises()
    select.handlers.onUpdateValue(1, null)
    select.handlers.onUpdateValue(null, null)

    expect(emitted.at(-2)).toEqual(['update:value', null, null, null])
    expect(emitted.at(-1)).toEqual(['updateValue', null, null, null])
    // 清空只改当前值，已选行缓存仍在，重新选中同一行可还原 label
    expect(select.fallbackOption(1).label).toBe('A')
  })
})

describe('usePresetSelect 选项归一化', () => {
  it('自定义 fields 后仍输出标准 label / value，不依赖 NSelect 的 labelField', async () => {
    const api = vi.fn(async () => ({
      list: [{ id: 1, name: '成员 1' }] as unknown as Row[],
      count: 1,
    }))
    const { select } = mountSelect(api, { fields: { label: 'name', value: 'id' } })

    select.runParams({ page: 1 } as Params)
    await flushPromises()

    expect(select.options.value).toEqual([{ label: '成员 1', value: 1 }])
  })

  it('optionFormat 返回的标准 SelectOption 原样保留', async () => {
    const { select } = mountSelect(createApi(), {
      fields: { label: 'title', value: 'key' },
      optionFormat: (row: Row) => ({ label: `#${row.label}`, value: row.value }),
    })

    select.runParams({ page: 1 } as Params)
    await flushPromises()

    expect(select.options.value).toEqual([{ label: '#A', value: 1 }])
  })

  it('fallbackOption 使用标准 label / value 键', () => {
    const { select } = mountSelect(createApi(), { fallbackLabel: '未知选项' })

    expect(select.fallbackOption(99)).toEqual({ label: '未知选项', value: 99 })
  })
})
