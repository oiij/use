// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { NButton, NTooltip } from 'naive-ui'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import TooltipButton from './TooltipButton.vue'

describe('tooltipButton 渲染', () => {
  it('默认渲染 NButton，提示文案走 tooltip prop', () => {
    const wrapper = mount(TooltipButton, { props: { tooltip: '提示内容' }, slots: { default: '按钮' } })

    expect(wrapper.findComponent(NButton).exists()).toBe(true)
    expect(wrapper.find('button').text()).toBe('按钮')
    expect(wrapper.findComponent(NTooltip).exists()).toBe(true)
  })

  it('tooltipProps 透传给 NTooltip', () => {
    const wrapper = mount(TooltipButton, {
      props: { tooltip: '提示', tooltipProps: { placement: 'bottom', disabled: true } },
    })

    const tooltip = wrapper.findComponent(NTooltip)
    expect(tooltip.props('placement')).toBe('bottom')
    expect(tooltip.props('disabled')).toBe(true)
  })

  it('buttonProps 透传给 NButton', () => {
    const wrapper = mount(TooltipButton, {
      props: { tooltip: '提示', buttonProps: { type: 'primary', secondary: true, circle: true } },
    })

    const button = wrapper.findComponent(NButton)
    expect(button.props('type')).toBe('primary')
    expect(button.props('secondary')).toBe(true)
    expect(button.props('circle')).toBe(true)
  })

  it('#trigger 插槽替换默认按钮', () => {
    const wrapper = mount(TooltipButton, {
      props: { tooltip: '提示' },
      slots: { trigger: '<span class="custom-trigger">触发器</span>' },
    })

    expect(wrapper.find('.custom-trigger').exists()).toBe(true)
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('#tooltip 插槽替换默认提示内容', async () => {
    const wrapper = mount(TooltipButton, {
      props: { tooltip: '提示', tooltipProps: { show: true } },
      slots: { tooltip: '<b class="custom-tooltip">自定义</b>' },
      attachTo: document.body,
    })

    // 提示内容走 teleport，show 为 true 时才真正渲染到 body
    await nextTick()
    await nextTick()

    expect(document.body.querySelector('.custom-tooltip')?.textContent).toBe('自定义')
    expect(document.body.textContent).not.toContain('提示')
    wrapper.unmount()
  })
})

describe('tooltipButton 事件', () => {
  it('点击按钮派发 click 事件并带上原生事件对象', async () => {
    const wrapper = mount(TooltipButton, { props: { tooltip: '提示' } })

    await wrapper.find('button').trigger('click')

    const payload = wrapper.emitted('click')?.[0]?.[0] as MouseEvent | undefined
    expect(payload).toBeInstanceOf(MouseEvent)
  })

  it('#icon 插槽渲染到按钮图标区', () => {
    const wrapper = mount(TooltipButton, {
      props: { tooltip: '提示' },
      slots: { icon: '<i class="custom-icon" />' },
    })

    expect(wrapper.find('.custom-icon').exists()).toBe(true)
  })
})
