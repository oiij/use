// @vitest-environment happy-dom
import type { Component } from 'vue'
import type { GlassToastItem } from './types'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import GlassToast from './GlassToast.vue'
import GlassToastAction from './GlassToastAction.vue'
import GlassToastClose from './GlassToastClose.vue'
import GlassToastDescription from './GlassToastDescription.vue'
import GlassToastTitle from './GlassToastTitle.vue'

/**
 * 这一组只验结构与交互语义：环境里没有 WebGL2，引擎是 `null`，玻璃由浏览器走查覆盖。
 */
function stubEnv() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => null) as never)
  if (!globalThis.ResizeObserver) {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    })
  }
  if (!globalThis.requestAnimationFrame)
    vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => setTimeout(fn, 0, 0))
}

function item(patch: Partial<GlassToastItem> = {}): GlassToastItem {
  return { id: 'a', type: 'default', title: '已归档', description: '进了归档', duration: 0, leaving: false, ...patch }
}

function mountToast(patch: Partial<GlassToastItem> = {}, slots: Record<string, unknown> = {}) {
  return mount(GlassToast as unknown as Component, {
    props: { item: item(patch) },
    slots,
    attachTo: document.body,
  })
}

beforeEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  stubEnv()
})

describe('glassToast —— 默认那套内容', () => {
  it('标题与描述由部件从上下文里取出来', () => {
    const wrapper = mountToast()
    expect(wrapper.find('.lg-toast__title').text()).toBe('已归档')
    expect(wrapper.find('.lg-toast__desc').text()).toBe('进了归档')
    wrapper.unmount()
  })

  it('没有描述时整行不画', () => {
    const wrapper = mountToast({ description: undefined })
    expect(wrapper.find('.lg-toast__desc').exists()).toBe(false)
    wrapper.unmount()
  })

  it('给的默认插槽会整块替掉那套内容，但部件还能用', () => {
    const wrapper = mountToast({}, {
      default: () => h('span', { class: 'mine' }, [h(GlassToastTitle)]),
    })
    expect(wrapper.find('.mine').exists()).toBe(true)
    expect(wrapper.find('.lg-toast__title').text()).toBe('已归档')
    expect(wrapper.find('.lg-toast__corner').exists()).toBe(true)
    wrapper.unmount()
  })
})

describe('glassToast —— 动作与关闭', () => {
  it('动作同步返回时直接跑，不加 pending', async () => {
    const onClick = vi.fn()
    const wrapper = mountToast({ action: { label: '撤销', onClick } })
    const button = wrapper.find('.lg-toast__btn')
    expect(button.text()).toBe('撤销')
    await button.trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(button.attributes('aria-busy')).toBeUndefined()
    wrapper.unmount()
  })

  it('动作返回 Promise 时按钮 pending（aria-busy、透明度）并告停表，结束后放开', async () => {
    let finish: () => void = () => {}

    const onClick = vi.fn(() => new Promise<void>((resolve) => {
      finish = resolve
    }))
    const wrapper = mountToast({ action: { label: '发布', onClick } })
    const button = wrapper.find('.lg-toast__btn')

    await button.trigger('click')
    await nextTick()
    expect(button.attributes('aria-busy')).toBe('true')
    // 停表的通知是从 <GlassToast> 发出去的：true
    expect(wrapper.emitted('hold')?.at(-1)).toEqual(['a', true])
    // pending 时再点一下不放行
    await button.trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)

    finish()
    await nextTick()
    await nextTick()
    expect(button.attributes('aria-busy')).toBeUndefined()
    expect(wrapper.emitted('hold')?.at(-1)).toEqual(['a', false])
    wrapper.unmount()
  })

  it('关闭钮先跑 cancel 那件事，跑完再把自己请走', async () => {
    let finish: () => void = () => {}

    const onClick = vi.fn(() => new Promise<void>((resolve) => {
      finish = resolve
    }))
    const wrapper = mountToast({ cancel: { label: '知道了', onClick } })
    const button = wrapper.find('.lg-toast__btn--plain')
    expect(button.text()).toBe('知道了')

    await button.trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('dismiss')).toBeUndefined()

    finish()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('dismiss')?.at(-1)).toEqual(['a'])
    wrapper.unmount()
  })

  it('cancel 没给 onClick 就只关自己', async () => {
    const wrapper = mountToast({ cancel: { label: '知道了' } })
    await wrapper.find('.lg-toast__btn--plain').trigger('click')
    await nextTick()
    expect(wrapper.emitted('dismiss')?.at(-1)).toEqual(['a'])
    wrapper.unmount()
  })

  it('关闭钮排在动作左边（上游的次序：文字关闭 → 动作）', () => {
    const wrapper = mountToast({ action: { label: '撤销' }, cancel: { label: '知道了' } })
    const buttons = wrapper.findAll('.lg-toast__inner .lg-toast__btn')
    expect(buttons.map(button => button.classes().includes('lg-toast__btn--plain'))).toEqual([true, false])
    wrapper.unmount()
  })
})

describe('glassToast —— 部件单独用', () => {
  it('四个部件离开 <GlassToast> 都会抛错', () => {
    const parts = [GlassToastTitle, GlassToastDescription, GlassToastAction, GlassToastClose]
    for (const part of parts) {
      expect(() => mount(part as unknown as Component, { attachTo: document.body })).toThrow(/GlassToast/)
    }
  })
})
