// @vitest-environment happy-dom
import type { Component } from 'vue'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import GlassPopupSurface from './GlassPopupSurface.vue'
import { ensureGlassPopupStyles } from './popup-morph'

const Surface = GlassPopupSurface as unknown as Component

function fakePopup() {
  return { setPanel: vi.fn(() => () => {}) }
}

describe('glassPopupSurface', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('把三块东西交给 popup：画布、hold 和卡片的 CSS 阴影', () => {
    const popup = fakePopup()
    mount(Surface, { props: { popup }, attachTo: document.body })
    const canvas = document.body.querySelector('canvas.lg-popup__canvas')
    const hold = document.body.querySelector('[data-glass-hold]')
    const shadow = document.body.querySelector('[data-glass-card-shadow]')
    expect(canvas).not.toBeNull()
    expect(hold).not.toBeNull()
    expect(shadow).not.toBeNull()
    expect(shadow!.getAttribute('aria-hidden')).toBe('true')
    expect(popup.setPanel).toHaveBeenCalledWith(canvas, hold, shadow)
  })

  it('弹出层样式带卡片的投影、暗色加强和玻璃关掉时的兜底', async () => {
    ensureGlassPopupStyles()
    const css = document.head.querySelector<HTMLStyleElement>('style[data-liquid-glass-popup]')!.textContent ?? ''
    expect(css).toContain('[data-glass-card-shadow]{position:absolute;inset:0;z-index:-2')
    expect(css).toContain('box-shadow:0 20px 48px rgb(0 0 0 / .105),0 3px 10px rgb(0 0 0 / .045)')
    expect(css).toContain('[data-glass-popup][data-glass-tone=dark]>[data-glass-card-shadow]{box-shadow:0 22px 55px rgb(0 0 0 / .34)}')
    expect(css).toContain('[data-glass-popup][data-glass-off]>[data-glass-card-shadow]{opacity:1!important}')
    await nextTick()
    expect(document.head.querySelectorAll('style[data-liquid-glass-popup]').length).toBe(1)
  })

  it('卸载时把 popup 的订阅断掉', () => {
    const stop = vi.fn()
    const popup = { setPanel: vi.fn(() => stop) }
    const wrapper = mount(Surface, { props: { popup }, attachTo: document.body })
    wrapper.unmount()
    expect(stop).toHaveBeenCalledTimes(1)
  })
})
