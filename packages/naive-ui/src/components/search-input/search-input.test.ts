// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import SearchInput from './SearchInput.vue'

afterEach(() => {
  vi.useRealTimers()
})

describe('searchInput 自动触发', () => {
  it('输入后按默认 500ms 防抖派发 update:value 与 updateValue', async () => {
    vi.useFakeTimers()
    const wrapper = mount(SearchInput)

    await wrapper.find('input').setValue('vue')
    expect(wrapper.emitted('update:value')).toBeUndefined()

    vi.advanceTimersByTime(500)
    await nextTick()

    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['vue'])
    expect(wrapper.emitted('updateValue')?.at(-1)).toEqual(['vue'])
  })

  it('autoTrigger 传数字时使用该延迟', async () => {
    vi.useFakeTimers()
    const wrapper = mount(SearchInput, { props: { autoTrigger: 200 } })

    await wrapper.find('input').setValue('vue')
    vi.advanceTimersByTime(199)
    await nextTick()
    expect(wrapper.emitted('update:value')).toBeUndefined()

    vi.advanceTimersByTime(1)
    await nextTick()
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['vue'])
  })

  it('连续输入只派发最后一次', async () => {
    vi.useFakeTimers()
    const wrapper = mount(SearchInput)
    const input = wrapper.find('input')

    await input.setValue('v')
    vi.advanceTimersByTime(300)
    await input.setValue('vu')
    vi.advanceTimersByTime(300)
    await nextTick()
    expect(wrapper.emitted('update:value')).toBeUndefined()

    vi.advanceTimersByTime(200)
    await nextTick()
    expect(wrapper.emitted('update:value')).toEqual([['vu']])
  })
})

describe('searchInput 手动触发', () => {
  it('autoTrigger 为 false 时不自动派发，点按钮立即派发', async () => {
    vi.useFakeTimers()
    const wrapper = mount(SearchInput, { props: { autoTrigger: false, searchButton: true } })

    await wrapper.find('input').setValue('vue')
    vi.advanceTimersByTime(2000)
    await nextTick()
    expect(wrapper.emitted('update:value')).toBeUndefined()

    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['vue'])
  })

  it('回车立即派发，并取消尚未触发的防抖计时', async () => {
    vi.useFakeTimers()
    const wrapper = mount(SearchInput)
    const input = wrapper.find('input')

    await input.setValue('vue')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:value')).toEqual([['vue']])

    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(wrapper.emitted('update:value')).toHaveLength(1)
  })

  it('输入法组词中的回车不触发搜索', async () => {
    const wrapper = mount(SearchInput)
    const input = wrapper.find('input')

    await input.setValue('拼音')
    await input.trigger('keydown', { key: 'Enter', isComposing: true })

    expect(wrapper.emitted('update:value')).toBeUndefined()
  })
})

describe('searchInput 受控与渲染', () => {
  it('外部 value 变化同步内部值并取消待触发的防抖', async () => {
    vi.useFakeTimers()
    const wrapper = mount(SearchInput, { props: { value: '' } })
    const input = wrapper.find('input')

    await input.setValue('内部')
    await wrapper.setProps({ value: '外部' })
    await nextTick()

    expect((input.element as HTMLInputElement).value).toBe('外部')

    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(wrapper.emitted('update:value')).toBeUndefined()
  })

  it('输入值与外部 value 相同时不重复派发', async () => {
    vi.useFakeTimers()
    const wrapper = mount(SearchInput, { props: { value: 'vue' } })

    await wrapper.find('input').setValue('vue')
    vi.advanceTimersByTime(1000)
    await nextTick()

    expect(wrapper.emitted('update:value')).toBeUndefined()
  })

  it('searchButton 为 false 时不渲染按钮，为 icon 时按钮走图标插槽', () => {
    const noButton = mount(SearchInput, { props: { searchButton: false } })
    expect(noButton.find('button').exists()).toBe(false)

    const iconButton = mount(SearchInput, { props: { searchButton: 'icon' } })
    expect(iconButton.find('button').text()).toBe('')
    expect(iconButton.find('.n-search-input__icon').exists()).toBe(true)
  })

  it('默认不渲染搜索按钮，searchButton 为 true 等价于 text 按钮', () => {
    const plain = mount(SearchInput)
    expect(plain.find('button').exists()).toBe(false)
    expect(plain.find('.n-search-input__icon').exists()).toBe(true)

    const textButton = mount(SearchInput, { props: { searchButton: true } })
    expect(textButton.find('button').text()).toBe('搜索')
  })

  it('挂载后不会凭空派发一次 update:value', async () => {
    vi.useFakeTimers()
    const wrapper = mount(SearchInput, { props: { value: null } })

    vi.advanceTimersByTime(2000)
    await nextTick()

    expect(wrapper.emitted('update:value')).toBeUndefined()
  })
})
