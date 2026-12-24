// @vitest-environment happy-dom
import type { Component } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import GlassInput from './GlassInput.vue'

const Input = GlassInput as unknown as Component

function make(props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  return mount(Input, { props: { clearLabel: '清除', ...props }, attrs, attachTo: document.body })
}

const field = (wrapper: ReturnType<typeof make>) => wrapper.find('input').element as HTMLInputElement
const clearBtn = (wrapper: ReturnType<typeof make>) => wrapper.find('.lg-input__clear')

beforeEach(() => {
  // happy-dom 没有 WAAPI，抖动动画必须兜住，否则校验相关的用例会炸在 animate 上
  if (!('animate' in Element.prototype))
    Object.defineProperty(Element.prototype, 'animate', { value: () => ({ playState: 'idle', currentTime: 0, cancel() {}, startTime: 0 }), configurable: true })
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('glassInput —— 清除液滴', () => {
  it('空的时候按钮藏着：aria-hidden、不在 Tab 序列', () => {
    const wrapper = make()
    const btn = clearBtn(wrapper)
    expect(btn.attributes('aria-hidden')).toBe('true')
    expect(btn.attributes('tabindex')).toBe('-1')
    expect(btn.attributes('aria-label')).toBe('清除')
    wrapper.unmount()
  })

  it('有值就露出来，成为可聚焦的按钮', async () => {
    const wrapper = make({ defaultValue: 'hi' })
    await nextTick()
    const btn = clearBtn(wrapper)
    expect(btn.attributes('aria-hidden')).toBeUndefined()
    expect(btn.attributes('tabindex')).toBe('0')
    wrapper.unmount()
  })

  it('点它清空并 emit clear / updateValue，焦点回到输入框', async () => {
    const wrapper = make({ defaultValue: 'hi' })
    await nextTick()
    await clearBtn(wrapper).trigger('click')
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('updateValue')?.at(-1)).toEqual([''])
    expect(field(wrapper).value).toBe('')
    expect(document.activeElement).toBe(field(wrapper))
    wrapper.unmount()
  })

  it('clearable 关掉就没有这个按钮', () => {
    const wrapper = make({ clearable: false })
    expect(wrapper.find('.lg-input__clear').exists()).toBe(false)
    wrapper.unmount()
  })

  it('禁用或只读时有值也不给清', async () => {
    const disabled = make({ defaultValue: 'hi', disabled: true })
    await nextTick()
    expect(clearBtn(disabled).attributes('aria-hidden')).toBe('true')
    disabled.unmount()

    const readonly = make({ defaultValue: 'hi', readonly: true })
    await nextTick()
    expect(clearBtn(readonly).attributes('aria-hidden')).toBe('true')
    readonly.unmount()
  })
})

describe('glassInput —— 尺寸与透传', () => {
  it('三档尺寸给对应高度', () => {
    const sm = make({ size: 'sm' })
    expect(sm.attributes('style')).toContain('32px')
    sm.unmount()
    const lg = make({ size: 'lg' })
    expect(lg.attributes('style')).toContain('48px')
    lg.unmount()
  })

  it('除 class / style 外的属性都落到内部 input 上', () => {
    const wrapper = make({}, { placeholder: '说点什么', maxlength: 12, class: 'w-full' })
    const input = wrapper.find('input')
    expect(input.attributes('placeholder')).toBe('说点什么')
    expect(input.attributes('maxlength')).toBe('12')
    // 自己的宽度由 class 决定时不再套默认宽度
    expect(wrapper.classes()).not.toContain('lg-input--default-width')
    wrapper.unmount()
  })

  it('没给宽度类时套默认宽度', () => {
    const wrapper = make()
    expect(wrapper.classes()).toContain('lg-input--default-width')
    wrapper.unmount()
  })
})

describe('glassInput —— 校验提示', () => {
  it('没给 match 就没有提示节点', () => {
    const wrapper = make()
    expect(wrapper.find('.lg-input__error').exists()).toBe(false)
    expect(wrapper.find('input').attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
  })

  it('给了 match 就有一个挂在 aria-describedby 上的提示节点，且默认不显示', () => {
    const wrapper = mount(Input, {
      props: { match: 'valueMissing' },
      slots: { error: '这项必填' },
      attachTo: document.body,
    })
    const error = wrapper.find('.lg-input__error')
    expect(error.exists()).toBe(true)
    expect(error.attributes('role')).toBe('alert')
    expect(error.attributes('aria-live')).toBe('polite')
    expect(error.classes()).not.toContain('lg-input__error--shown')
    const described = wrapper.find('input').attributes('aria-describedby')
    expect(described).toBe(error.attributes('id'))
    wrapper.unmount()
  })

  it('失焦时值不合法才浮出来，改对了立刻收', async () => {
    const wrapper = mount(Input, {
      props: { match: true, required: true },
      slots: { error: '这项必填' },
      attachTo: document.body,
    })
    const input = wrapper.find('input')
    await input.trigger('blur')
    await nextTick()
    const shown = wrapper.find('.lg-input__error').classes().includes('lg-input__error--shown')
    expect(shown).toBe(true)
    await input.setValue('x')
    await input.trigger('input')
    await nextTick()
    expect(wrapper.find('.lg-input__error').classes()).not.toContain('lg-input__error--shown')
    wrapper.unmount()
  })

  it('hideAfter 到点收起，但文字仍在无障碍树上', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Input, {
      props: { match: true, required: true, hideAfter: 300 },
      slots: { error: '这项必填' },
      attachTo: document.body,
    })
    const input = wrapper.find('input')
    await input.trigger('blur')
    await nextTick()
    expect(wrapper.find('.lg-input__error').classes()).toContain('lg-input__error--shown')
    vi.advanceTimersByTime(400)
    await nextTick()
    expect(wrapper.find('.lg-input__error').classes()).not.toContain('lg-input__error--shown')
    // 视觉消失，节点还在，读屏随时读得到
    expect(wrapper.find('.lg-input__error').text()).toBe('这项必填')
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('hideAfter 为 0 就一直留着', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Input, {
      props: { match: true, required: true, hideAfter: 0 },
      slots: { error: '这项必填' },
      attachTo: document.body,
    })
    await wrapper.find('input').trigger('blur')
    await nextTick()
    vi.advanceTimersByTime(60_000)
    await nextTick()
    expect(wrapper.find('.lg-input__error').classes()).toContain('lg-input__error--shown')
    wrapper.unmount()
    vi.useRealTimers()
  })
})
