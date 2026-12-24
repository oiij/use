// @vitest-environment happy-dom
import type { Component } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import GlassSwitch from './GlassSwitch.vue'

const Switch = GlassSwitch as unknown as Component

function make(props: Record<string, unknown> = {}) {
  return mount(Switch, { props, attachTo: document.body })
}

const control = (wrapper: ReturnType<typeof make>) => wrapper.find('[role="switch"]')

afterEach(() => {
  document.body.innerHTML = ''
})

describe('glassSwitch —— 语义与状态', () => {
  it('可访问控件是 role=switch，状态在 aria-checked 上', async () => {
    const wrapper = make()
    expect(control(wrapper).attributes('role')).toBe('switch')
    expect(control(wrapper).attributes('aria-checked')).toBe('false')
    await control(wrapper).trigger('click')
    await nextTick()
    expect(control(wrapper).attributes('aria-checked')).toBe('true')
    wrapper.unmount()
  })

  it('是原生 button，所以空格与回车天然能切（不自己接键盘）', () => {
    const wrapper = make()
    expect(control(wrapper).element.tagName).toBe('BUTTON')
    expect(control(wrapper).attributes('type')).toBe('button')
    wrapper.unmount()
  })

  it('defaultChecked 定非受控初值', () => {
    const wrapper = make({ defaultChecked: true })
    expect(control(wrapper).attributes('aria-checked')).toBe('true')
    wrapper.unmount()
  })

  it('受控：初值直接生效，父级改 value 就跟过去', async () => {
    const wrapper = make({ value: true })
    expect(control(wrapper).attributes('aria-checked')).toBe('true')
    await wrapper.setProps({ value: false })
    expect(control(wrapper).attributes('aria-checked')).toBe('false')
    wrapper.unmount()
  })

  it('点击时把新状态 emit 出去', async () => {
    const wrapper = make({ value: false })
    await control(wrapper).trigger('click')
    await nextTick()
    expect(wrapper.emitted('change')?.at(-1)).toEqual([true])
    expect(wrapper.emitted('updateValue')?.at(-1)).toEqual([true])
    wrapper.unmount()
  })

  it('每次切换都 emit change 与 updateValue', async () => {
    const wrapper = make()
    await control(wrapper).trigger('click')
    await control(wrapper).trigger('click')
    expect(wrapper.emitted('change')).toEqual([[true], [false]])
    wrapper.unmount()
  })

  it('禁用时点不动，也不参与 Tab', async () => {
    const wrapper = make({ disabled: true })
    expect(control(wrapper).attributes('disabled')).toBeDefined()
    await control(wrapper).trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()
    wrapper.unmount()
  })
})

describe('glassSwitch —— 表单与标签', () => {
  it('给了 name 就有一个跟着状态走的隐藏 checkbox', async () => {
    const wrapper = make({ name: 'notify', defaultChecked: true })
    const hidden = wrapper.find('input[type="checkbox"]')
    expect(hidden.exists()).toBe(true)
    expect(hidden.attributes('name')).toBe('notify')
    expect((hidden.element as HTMLInputElement).checked).toBe(true)
    expect(hidden.attributes('tabindex')).toBe('-1')
    expect(hidden.attributes('aria-hidden')).toBe('true')
    wrapper.unmount()
  })

  it('不给 name 就不塞这个 input', () => {
    const wrapper = make()
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('label 与 description 渲染出来，label 的 for 指向控件', () => {
    const wrapper = make({ label: '通知', description: '只在你有空时提醒' })
    const label = wrapper.find('label')
    expect(label.text()).toContain('通知')
    expect(label.text()).toContain('只在你有空时提醒')
    expect(label.attributes('for')).toBe(control(wrapper).attributes('id'))
    wrapper.unmount()
  })

  it('插槽优先于 props', () => {
    const wrapper = mount(Switch, {
      props: { label: '旧文案' },
      slots: { default: '<b>新文案</b>', description: '说明' },
      attachTo: document.body,
    })
    expect(wrapper.find('.lg-switch__label').html()).toContain('<b>新文案</b>')
    expect(wrapper.find('.lg-switch__description').text()).toBe('说明')
    wrapper.unmount()
  })

  it('labelSide=left 换到左边', () => {
    const wrapper = make({ label: '通知', labelSide: 'left' })
    expect(wrapper.classes()).toContain('lg-switch--left')
    wrapper.unmount()
  })

  it('canvas 对辅助技术隐藏', () => {
    const wrapper = make()
    expect(wrapper.find('canvas').attributes('aria-hidden')).toBe('true')
    wrapper.unmount()
  })
})
