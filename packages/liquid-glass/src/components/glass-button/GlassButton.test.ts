// @vitest-environment happy-dom
import type { Component } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import GlassButton from './GlassButton.vue'

const Button = GlassButton as unknown as Component

function make(props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}, slots: Record<string, unknown> = { default: () => '按钮' }) {
  return mount(Button, { props, attrs, slots, attachTo: document.body })
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('glassButton —— 根节点与类名', () => {
  it('默认是一个 type=button 的按钮，带玻璃宿主标记', () => {
    const wrapper = make()
    const el = wrapper.element as HTMLElement
    expect(el.tagName).toBe('BUTTON')
    expect(el.getAttribute('type')).toBe('button')
    expect(el.hasAttribute('data-glass-host')).toBe(true)
    wrapper.unmount()
  })

  it('材质、尺寸、圆角拼成语义类名', () => {
    const wrapper = make({ material: 'tinted', size: 'sm' })
    expect(wrapper.classes()).toContain('lg-button--tinted')
    expect(wrapper.classes()).toContain('lg-button--sm')
    expect(wrapper.classes()).toContain('lg-button--pill')
    wrapper.unmount()
  })

  it('自己给了圆角类就不套药丸；明确去掉边框时 tinted 也不描边', () => {
    const rounded = make({ material: 'tinted' }, { class: '!rounded-md' })
    expect(rounded.classes()).not.toContain('lg-button--pill')
    rounded.unmount()

    const borderless = make({ material: 'tinted' }, { class: '!border-none' })
    expect(borderless.classes()).not.toContain('lg-button--bordered')
    borderless.unmount()
  })

  it('tag="a" 就渲染锚点，且不再下发 type', () => {
    const wrapper = make({ tag: 'a' }, { href: '#x' })
    const el = wrapper.element as HTMLElement
    expect(el.tagName).toBe('A')
    expect(el.getAttribute('href')).toBe('#x')
    expect(el.hasAttribute('type')).toBe(false)
    wrapper.unmount()
  })
})

describe('glassButton —— asChild', () => {
  it('玻璃挂到自己的元素上：href 留着，内容照常渲染', () => {
    const wrapper = mount(Button, {
      props: { asChild: true },
      slots: { default: () => h('a', { href: '#anchor' }, '锚点链接') },
      attachTo: document.body,
    })
    const el = wrapper.element as HTMLElement
    expect(el.tagName).toBe('A')
    expect(el.getAttribute('href')).toBe('#anchor')
    expect(el.hasAttribute('data-glass-host')).toBe(true)
    expect(el.textContent).toContain('锚点链接')
    expect(el.textContent).not.toContain('object')
    // 玻璃本体（canvas 层）应该在被劫持的元素里面
    expect(el.querySelector('canvas, .lg-button__fill, [class*="glass"]')).not.toBeNull()
    wrapper.unmount()
  })

  it('子元素不止一个就退回 tag，并提醒', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Button, {
      props: { asChild: true },
      slots: { default: () => [h('a', { href: '#a' }, 'A'), h('a', { href: '#b' }, 'B')] },
      attachTo: document.body,
    })
    expect((wrapper.element as HTMLElement).tagName).toBe('BUTTON')
    expect(warn.mock.calls[0]?.[0]).toContain('asChild')
    wrapper.unmount()
  })
})

describe('glassButton —— pending', () => {
  it('onClick 返回 Promise 就悬挂：aria-busy、aria-disabled、呼吸点、播报都在', async () => {
    let settle: () => void = () => {}
    const onClick = vi.fn(() => new Promise<void>((resolve) => {
      settle = resolve
    }))
    const wrapper = make({ pendingAnnouncement: '正在保存' }, { onClick })
    const el = wrapper.element as HTMLElement

    el.click()
    await nextTick()
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(el.getAttribute('aria-busy')).toBe('true')
    expect(el.getAttribute('aria-disabled')).toBe('true')
    expect(el.hasAttribute('disabled')).toBe(false)
    expect(el.hasAttribute('data-glass-pending')).toBe(true)
    expect(el.querySelector('.lg-button__pending')).not.toBeNull()
    expect(el.querySelector('[aria-live="polite"]')?.textContent).toBe('正在保存')

    // 悬挂期间的第二次按压被丢掉
    el.click()
    await nextTick()
    expect(onClick).toHaveBeenCalledTimes(1)

    settle()
    await nextTick()
    await Promise.resolve()
    await nextTick()
    expect(el.getAttribute('aria-busy')).toBeNull()
    expect(el.hasAttribute('data-glass-pending')).toBe(false)
    expect(el.querySelector('.lg-button__pending')).toBeNull()
    wrapper.unmount()
  })

  it('同步 onClick 不进悬挂态', async () => {
    const onClick = vi.fn()
    const wrapper = make({}, { onClick })
    const el = wrapper.element as HTMLElement
    el.click()
    await nextTick()
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(el.getAttribute('aria-busy')).toBeNull()
    wrapper.unmount()
  })
})

describe('glassButton —— 可访问名称', () => {
  it('只有图标又没给 aria-label 就在开发期提醒', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Button, {
      props: {},
      slots: { icon: () => h('svg') },
      attachTo: document.body,
    })
    expect(warn.mock.calls.some(call => String(call[0]).includes('aria-label'))).toBe(true)
    wrapper.unmount()
  })

  it('给了 aria-label 就透传到根节点，也不再提醒', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Button, {
      props: {},
      attrs: { 'aria-label': '收藏' },
      slots: { icon: () => h('svg') },
      attachTo: document.body,
    })
    expect((wrapper.element as HTMLElement).getAttribute('aria-label')).toBe('收藏')
    expect(warn).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
