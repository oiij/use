// @vitest-environment happy-dom
import type { Component } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import GlassSelect from './GlassSelect.vue'

const options = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
  { value: 'gz', label: '广州' },
  { value: 'sz', label: '深圳' },
]

const Select = GlassSelect as unknown as Component

async function settle() {
  await nextTick()
  await nextTick()
}

async function open(props: Record<string, unknown> = {}) {
  const wrapper = mount(Select, { props: { options, ...props }, attachTo: document.body })
  await wrapper.find('.lg-select__trigger').trigger('click')
  await settle()
  return wrapper
}

const listbox = () => document.body.querySelector<HTMLElement>('[role="listbox"]')!
const items = () => [...document.body.querySelectorAll<HTMLElement>('[role="option"]')]
const labels = () => items().map(el => el.textContent?.trim())
const search = () => document.body.querySelector<HTMLInputElement>('input[type="search"]')
const highlighted = () => items().findIndex(el => el.hasAttribute('data-highlighted'))
/** 开关状态看触发器：列表内容要等离场动画才卸载，浏览器里才有动画。 */
const expanded = (wrapper: { find: (s: string) => any }) => wrapper.find('.lg-select__trigger').attributes('aria-expanded')

afterEach(() => {
  document.body.innerHTML = ''
})

describe('glassSelect —— 开关', () => {
  it('点触发器打开，选项都在 body 里（teleport）', async () => {
    const wrapper = await open()
    expect(items()).toHaveLength(options.length)
    expect(listbox()).not.toBeNull()
    wrapper.unmount()
  })

  it('点击选项选中：emit change、关上、触发器显示所选', async () => {
    const wrapper = await open({ defaultValue: 'bj' })
    items()[2]!.click()
    await settle()
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['gz'])
    expect(expanded(wrapper)).toBe('false')
    expect(wrapper.find('.lg-select__trigger').text()).toContain('广州')
    wrapper.unmount()
  })

  it('禁用的选项点不动', async () => {
    const wrapper = await open({ options: [...options.slice(0, 2), { value: 'x', label: '不可选', disabled: true }] })
    const disabled = items()[2]!
    expect(disabled.hasAttribute('disabled')).toBe(true)
    disabled.click()
    await settle()
    expect(wrapper.emitted('change')).toBeUndefined()
    wrapper.unmount()
  })

  it('没打开时列表不在 DOM 里', async () => {
    const wrapper = mount(Select, { props: { options }, attachTo: document.body })
    await settle()
    expect(items()).toHaveLength(0)
    wrapper.unmount()
  })
})

describe('glassSelect —— search', () => {
  it('给了 search 才有搜索框，它的 placeholder 与无障碍名都是那句提示', async () => {
    const plain = await open()
    expect(search()).toBeNull()
    plain.unmount()

    const wrapper = await open({ search: '搜索城市' })
    const box = search()!
    expect(box).not.toBeNull()
    expect(box.placeholder).toBe('搜索城市')
    expect(box.getAttribute('aria-label')).toBe('搜索城市')
    expect(box.getAttribute('role')).toBe('combobox')
    wrapper.unmount()
  })

  it('打开时焦点落在搜索框（打开就想打字）', async () => {
    const wrapper = await open({ search: '搜索城市' })
    expect(document.activeElement).toBe(search())
    wrapper.unmount()
  })

  it('按 label 收窄，大小写与空白都不计较', async () => {
    const wrapper = await open({ search: '搜索', options: [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
      { value: 'c', label: 'alphabet' },
    ] })
    const box = search()!
    box.value = '  ALPHA '
    box.dispatchEvent(new Event('input'))
    await settle()
    expect(labels()).toEqual(['Alpha', 'alphabet'])
    wrapper.unmount()
  })

  it('没命中时显示 empty 文案，默认「无匹配项」', async () => {
    const wrapper = await open({ search: '搜索' })
    const box = search()!
    box.value = '不存在的城市'
    box.dispatchEvent(new Event('input'))
    await settle()
    expect(items()).toHaveLength(0)
    expect(document.body.querySelector('[role="status"]')?.textContent?.trim()).toBe('无匹配项')
    wrapper.unmount()

    const custom = await open({ search: '搜索', empty: '没有这个城市' })
    const box2 = search()!
    box2.value = 'zzz'
    box2.dispatchEvent(new Event('input'))
    await settle()
    expect(document.body.querySelector('[role="status"]')?.textContent?.trim()).toBe('没有这个城市')
    custom.unmount()
  })

  it('关掉再开，搜索词清空', async () => {
    const wrapper = await open({ search: '搜索' })
    const box = search()!
    box.value = '北京'
    box.dispatchEvent(new Event('input'))
    await settle()
    expect(items()).toHaveLength(1)

    listbox().dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    await settle()
    expect(expanded(wrapper)).toBe('false')

    await wrapper.find('.lg-select__trigger').trigger('click')
    await settle()
    expect(items()).toHaveLength(options.length)
    expect(search()!.value).toBe('')
    wrapper.unmount()
  })

  it('搜索框里回车选中高亮那条', async () => {
    const wrapper = await open({ search: '搜索' })
    const box = search()!
    box.value = '深'
    box.dispatchEvent(new Event('input'))
    await settle()
    expect(items()).toHaveLength(1)
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await settle()
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['sz'])
    wrapper.unmount()
  })
})

describe('glassSelect —— 键盘', () => {
  it('方向键循环，跳过禁用的', async () => {
    const wrapper = await open({
      options: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B', disabled: true },
        { value: 'c', label: 'C' },
      ],
    })
    expect(highlighted()).toBe(0)
    listbox().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await settle()
    // B 被跳过
    expect(highlighted()).toBe(2)
    listbox().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await settle()
    expect(highlighted()).toBe(0)
    wrapper.unmount()
  })

  it('home / End 直达两端', async () => {
    const wrapper = await open()
    listbox().dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    await settle()
    expect(highlighted()).toBe(options.length - 1)
    listbox().dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    await settle()
    expect(highlighted()).toBe(0)
    wrapper.unmount()
  })

  it('打一个字母跳到以它开头的那条', async () => {
    const wrapper = await open()
    listbox().dispatchEvent(new KeyboardEvent('keydown', { key: '广', bubbles: true }))
    await settle()
    expect(highlighted()).toBe(2)
    wrapper.unmount()
  })

  it('指针在列表里动过，键盘高亮就让位给 hover；键盘一动、或指针移出又回来', async () => {
    const wrapper = await open()
    expect(highlighted()).toBe(0)
    expect(listbox().hasAttribute('data-pointer')).toBe(false)
    listbox().dispatchEvent(new Event('pointermove', { bubbles: true }))
    await settle()
    // 高亮撤掉，交给 :hover（列表带 data-pointer 才认 hover，见 cssr）
    expect(highlighted()).toBe(-1)
    expect(listbox().hasAttribute('data-pointer')).toBe(true)
    listbox().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await settle()
    expect(highlighted()).toBe(1)
    expect(listbox().hasAttribute('data-pointer')).toBe(false)
    // 再晃一下指针，然后移出列表：高亮回到刚才那条，不留一个全灭的列表
    listbox().dispatchEvent(new Event('pointermove', { bubbles: true }))
    await settle()
    expect(highlighted()).toBe(-1)
    listbox().dispatchEvent(new Event('pointerleave', { bubbles: false }))
    await settle()
    expect(highlighted()).toBe(1)
    expect(listbox().hasAttribute('data-pointer')).toBe(false)
    wrapper.unmount()
  })

  it('tab 收起列表', async () => {
    const wrapper = await open()
    listbox().dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    await settle()
    expect(expanded(wrapper)).toBe('false')
    wrapper.unmount()
  })

  it('选中项带着 aria-selected 与勾', async () => {
    const wrapper = await open({ defaultValue: 'sh' })
    const selected = items().filter(el => el.getAttribute('aria-selected') === 'true')
    expect(selected).toHaveLength(1)
    expect(selected[0]!.textContent).toContain('上海')
    expect(selected[0]!.querySelector('svg')).not.toBeNull()
    wrapper.unmount()
  })
})
