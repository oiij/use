// @vitest-environment happy-dom
import type { Component } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { provideGlassSurface } from '../glass-layer'
import GlassTabs from './GlassTabs.vue'

const options = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
  { value: 'c', label: 'C' },
]

const Tabs = GlassTabs as unknown as Component

function mountTabs(props: Record<string, unknown> = {}) {
  return mount(Tabs, { props: { options, defaultValue: 'a', ...props }, attachTo: document.body })
}

describe('glassTabs 键盘映射', () => {
  it('每个选项是一个带名称的单选按钮', () => {
    const wrapper = mountTabs()
    const radios = wrapper.findAll('[role="radio"]')
    expect(radios).toHaveLength(3)
    expect(radios[0]!.attributes('aria-label')).toBeUndefined()
    expect(radios[0]!.text()).toBe('A')
    wrapper.unmount()
  })

  it('只有选中项在 Tab 序列里', () => {
    const wrapper = mountTabs({ defaultValue: 'b' })
    const radios = wrapper.findAll('[role="radio"]')
    expect(radios.map(r => r.attributes('tabindex'))).toEqual(['-1', '0', '-1'])
    wrapper.unmount()
  })

  it('横向时左右键循环移动并把焦点带过去', async () => {
    const wrapper = mountTabs()
    const radios = wrapper.findAll('[role="radio"]')
    await radios[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['b'])
    expect(document.activeElement).toBe(radios[1]!.element)
    await radios[2]!.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['a'])
    wrapper.unmount()
  })

  it('横向时的上下键不接管', async () => {
    const wrapper = mountTabs()
    await wrapper.findAll('[role="radio"]')[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('change')).toBeUndefined()
    wrapper.unmount()
  })

  it('纵向时改成上下键', async () => {
    const wrapper = mountTabs({ orientation: 'vertical' })
    const radios = wrapper.findAll('[role="radio"]')
    await radios[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['b'])
    await radios[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('change')).toHaveLength(1)
    wrapper.unmount()
  })

  it('home / End 直达两端', async () => {
    const wrapper = mountTabs({ defaultValue: 'b' })
    const radios = wrapper.findAll('[role="radio"]')
    await radios[1]!.trigger('keydown', { key: 'Home' })
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['a'])
    await radios[1]!.trigger('keydown', { key: 'End' })
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['c'])
    wrapper.unmount()
  })

  it('点击已选中项不重复触发 change', async () => {
    const wrapper = mountTabs()
    await wrapper.findAll('[role="radio"]')[0]!.trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()
    wrapper.unmount()
  })

  it('选项既无 label 也无 ariaLabel 时在开发期告警', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Tabs, { props: { options: [{ value: 'x' }, { value: 'y', ariaLabel: '已命名' }] } })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(wrapper.findAll('[role="radio"]')[1]!.attributes('aria-label')).toBe('已命名')
    warn.mockRestore()
    wrapper.unmount()
  })
})

describe('glassTabs 表面', () => {
  /** 轨道自己有玻璃时，容器里会有两块 canvas：`GlassLayer` 的与镜片的。 */
  const panes = (wrapper: ReturnType<typeof mountTabs>) => wrapper.findAll('canvas').length

  it('默认是 hybrid：轨道自己也是一块玻璃', () => {
    const wrapper = mountTabs()
    expect(wrapper.classes()).toContain('lg-tabs--frosted')
    expect(panes(wrapper)).toBe(2)
    // 玻璃层必须是宿主的第一个子元素
    expect(wrapper.element.firstElementChild?.tagName).toBe('CANVAS')
    wrapper.unmount()
  })

  it('surface="liquid" 时轨道不是玻璃，只有镜片', () => {
    const wrapper = mountTabs({ surface: 'liquid' })
    expect(wrapper.classes()).not.toContain('lg-tabs--frosted')
    expect(panes(wrapper)).toBe(1)
    wrapper.unmount()
  })

  it('给了 highlightClass 就按 liquid：那个颜色属于清透镜片', () => {
    const wrapper = mountTabs({ highlightClass: 'my-pill' })
    expect(wrapper.classes()).not.toContain('lg-tabs--frosted')
    expect(wrapper.find('.lg-tabs__highlight').classes()).toContain('my-pill')
    wrapper.unmount()
  })

  it('外面 provide 的表面说得算', () => {
    const Host = defineComponent({
      setup() {
        provideGlassSurface('frosted')
        return () => h(Tabs, { options, defaultValue: 'a' })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    expect(wrapper.find('.lg-tabs').classes()).toContain('lg-tabs--frosted')
    wrapper.unmount()
  })
})
