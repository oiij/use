// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import NConversationList from './ConversationList.vue'

describe('conversationList 渲染', () => {
  it('system 消息独立渲染，其余消息走气泡', async () => {
    const wrapper = mount(NConversationList, {
      props: {
        messages: [
          { role: 'system', content: '提示' },
          { role: 'user', content: '你好' },
          { role: 'assistant', content: '在的' },
        ],
      },
    })
    await nextTick()

    expect(wrapper.find('.n-conversation-list__system').text()).toBe('提示')
    expect(wrapper.findAll('.n-bubble')).toHaveLength(2)
    expect(wrapper.text()).toContain('你好')
    expect(wrapper.text()).toContain('在的')
  })

  it('空列表渲染 emptyText', () => {
    const wrapper = mount(NConversationList, {
      props: { messages: [], emptyText: '暂无消息' },
    })

    expect(wrapper.find('.n-conversation-list__empty').text()).toBe('暂无消息')
  })

  it('默认插槽按消息透出，可替换正文', async () => {
    const wrapper = mount(NConversationList, {
      props: { messages: [{ id: 'm1', role: 'user', content: '原始内容' }] },
      slots: {
        default: ({ message }: { message: { content?: string } }) => h('b', { class: 'custom-content' }, message.content),
      },
    })
    await nextTick()

    expect(wrapper.find('.custom-content').text()).toBe('原始内容')
  })

  it('消息变化后仍按 key 复用条目，不重复渲染', async () => {
    const messages = [
      { id: 'a', role: 'user' as const, content: '1' },
      { id: 'b', role: 'assistant' as const, content: '2' },
    ]
    const wrapper = mount(NConversationList, { props: { messages } })
    await nextTick()
    expect(wrapper.findAll('.n-bubble')).toHaveLength(2)

    await wrapper.setProps({
      messages: [
        { id: 'a', role: 'user' as const, content: '1' },
        { id: 'b', role: 'assistant' as const, content: '2-更新' },
      ],
    })
    await nextTick()

    expect(wrapper.findAll('.n-bubble')).toHaveLength(2)
    expect(wrapper.text()).toContain('2-更新')
  })
})
