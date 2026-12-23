// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Sender from './Sender.vue'

describe('sender 提交清空策略', () => {
  it('默认提交后清空内部值并派发 update:value("")', async () => {
    const wrapper = mount(Sender)
    const textarea = wrapper.find('textarea')

    await textarea.setValue('hello')
    await textarea.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('submit')).toEqual([['hello']])
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([''])
    expect((textarea.element as HTMLTextAreaElement).value).toBe('')
  })

  it('clearOnSubmit 为 false 时保留输入，由父级决定清空时机', async () => {
    const wrapper = mount(Sender, { props: { clearOnSubmit: false } })
    const textarea = wrapper.find('textarea')

    await textarea.setValue('hello')
    await textarea.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('submit')).toEqual([['hello']])
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['hello'])
    expect(wrapper.emitted('update:value')?.some(args => args[0] === '')).toBe(false)
    expect((textarea.element as HTMLTextAreaElement).value).toBe('hello')
  })

  it('父级回写 value 时同步内部值', async () => {
    const wrapper = mount(Sender, { props: { value: '' } })
    const textarea = wrapper.find('textarea')

    await wrapper.setProps({ value: '同步内容' })
    await nextTick()

    expect((textarea.element as HTMLTextAreaElement).value).toBe('同步内容')
  })

  it('空白内容不会触发提交', async () => {
    const wrapper = mount(Sender)
    const textarea = wrapper.find('textarea')

    await textarea.setValue('   ')
    await textarea.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('submit')).toBeUndefined()
  })
})
