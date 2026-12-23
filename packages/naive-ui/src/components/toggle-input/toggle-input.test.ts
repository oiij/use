// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import ToggleInput from './ToggleInput.vue'

describe('nToggleInput 交互语义', () => {
  it('非编辑态承担按钮语义：可聚焦、有 role 与 tabindex', () => {
    const wrapper = mount(ToggleInput, { props: { value: '文本' } })

    const root = wrapper.find('div')
    expect(root.attributes('role')).toBe('button')
    expect(root.attributes('tabindex')).toBe('0')
  })

  it('enter 与空格都能进入编辑态', async () => {
    const wrapper = mount(ToggleInput, { props: { value: '文本' } })

    await wrapper.find('div').trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.find('input').exists()).toBe(true)

    const second = mount(ToggleInput, { props: { value: '文本' } })
    await second.find('div').trigger('keydown', { key: ' ' })
    await nextTick()
    expect(second.emitted('trigger')).toHaveLength(1)
  })

  it('disabled 时不可聚焦也不响应点击', async () => {
    const wrapper = mount(ToggleInput, { props: { value: '文本', disabled: true } })

    const root = wrapper.find('div')
    expect(root.attributes('tabindex')).toBe('-1')
    expect(root.attributes('aria-disabled')).toBe('true')

    await root.trigger('click')
    await nextTick()
    expect(wrapper.emitted('trigger')).toBeUndefined()
    expect(wrapper.find('input').exists()).toBe(false)
  })

  it('编辑态不再重复声明按钮语义', async () => {
    const wrapper = mount(ToggleInput, { props: { value: '文本' } })

    await wrapper.find('div').trigger('click')
    await nextTick()

    expect(wrapper.find('div').attributes('role')).toBeUndefined()
    expect(wrapper.find('div').attributes('tabindex')).toBeUndefined()
  })

  it('编辑态的空格不会被外层拦截，能正常输入空格', async () => {
    const wrapper = mount(ToggleInput, { props: { value: '文本' } })

    await wrapper.find('div').trigger('click')
    await nextTick()

    const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    wrapper.find('input').element.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('escape 退出编辑态并丢弃本次输入', async () => {
    const wrapper = mount(ToggleInput, { props: { value: '原文' } })

    await wrapper.find('div').trigger('click')
    await nextTick()

    await wrapper.find('input').setValue('改了一半')
    wrapper.find('input').element.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    )
    await nextTick()

    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.emitted('updateValue')).toBeUndefined()
    expect(wrapper.find('div').text()).toBe('原文')
  })
})
