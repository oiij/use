// @vitest-environment happy-dom
import type { Component } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import GlassCard from './GlassCard.vue'

const Card = GlassCard as unknown as Component
const Layer = GlassLayer as unknown as Component

function make(props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  return mount(Card, { props, attrs, slots: { default: () => '卡片' }, attachTo: document.body })
}

/** 卡片交给玻璃层的 `look`（`tintAmount` / `tintColor` / `adaptive` 合并后的结果）。 */
function propsOf(wrapper: ReturnType<typeof make>) {
  return wrapper.findComponent(Layer).props() as Record<string, unknown>
}

function lookOf(wrapper: ReturnType<typeof make>) {
  return propsOf(wrapper).look as Record<string, unknown>
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('glassCard —— 根节点与外观变量', () => {
  it('宿主标记齐全，内容照常渲染', () => {
    const wrapper = make()
    const el = wrapper.element as HTMLElement
    expect(el.hasAttribute('data-glass-host')).toBe(true)
    expect(el.hasAttribute('data-glass-card')).toBe(true)
    expect(el.getAttribute('data-glass-material')).toBe('clear')
    expect(wrapper.text()).toBe('卡片')
    wrapper.unmount()
  })

  it('默认圆角类；自己给了 rounded-* 就不加', () => {
    const plain = make()
    expect(plain.classes()).toContain('lg-card--round')
    plain.unmount()

    const rounded = make({}, { class: 'rounded-xl' })
    expect(rounded.classes()).toContain('lg-card')
    expect(rounded.classes()).not.toContain('lg-card--round')
    rounded.unmount()
  })

  it('底色、暗色底色与磨砂量写成 CSS 变量', () => {
    const wrapper = make()
    const el = wrapper.element as HTMLElement
    expect(el.style.getPropertyValue('--glass-card-tint')).toBe('85%')
    expect(el.style.getPropertyValue('--glass-card-tint-dark')).toBe('62%')
    expect(el.style.getPropertyValue('--glass-card-blur')).toBe('3px')
    wrapper.unmount()

    const own = make({ tint: 0.4, blur: 0 })
    const ownEl = own.element as HTMLElement
    expect(ownEl.style.getPropertyValue('--glass-card-tint')).toBe('40%')
    expect(ownEl.style.getPropertyValue('--glass-card-tint-dark')).toBe('40%')
    expect(ownEl.style.getPropertyValue('--glass-card-blur')).toBe('0px')
    own.unmount()
  })
})

describe('glassCard —— 磨砂与清透玻璃的 look', () => {
  it('tintAmount 的名字换算成 0 / 0.5 / 1，数字直接用', () => {
    const clear = make({ tintAmount: 'clear' })
    expect(lookOf(clear).amount).toBe(0)
    clear.unmount()

    const def = make()
    expect(lookOf(def).amount).toBe(0.5)
    def.unmount()

    const tinted = make({ tintAmount: 'tinted' })
    expect(lookOf(tinted).amount).toBe(1)
    tinted.unmount()

    const numeric = make({ tintAmount: 0.25 })
    expect(lookOf(numeric).amount).toBe(0.25)
    numeric.unmount()
  })

  it('tintColor 与 adaptive 一起下去，adaptive 默认开', () => {
    const wrapper = make({ tintColor: '#0088ff40' })
    const look = lookOf(wrapper)
    expect(look.color).toBe('#0088ff40')
    expect(look.adaptive).toBe(true)
    wrapper.unmount()

    const off = make({ adaptive: false })
    expect(lookOf(off).adaptive).toBe(false)
    off.unmount()
  })
})

describe('glassCard —— 表面与投影', () => {
  it('不给 surface 就是磨砂：面自己带投影，卡片不再叠一层', () => {
    const wrapper = make()
    expect(propsOf(wrapper).surface).toBe('frosted')
    expect(wrapper.find('.lg-card__shadow').exists()).toBe(false)
    wrapper.unmount()
  })

  it('给了 tint / blur / optics 就回到 liquid，并带上自己的投影', () => {
    const tinted = make({ tint: 0.4 })
    expect(propsOf(tinted).surface).toBe('liquid')
    expect(tinted.find('.lg-card__shadow').exists()).toBe(true)
    tinted.unmount()

    const blurred = make({ blur: 8 })
    expect(propsOf(blurred).surface).toBe('liquid')
    blurred.unmount()

    const optical = make({ optics: { saturation: 2 } })
    expect(propsOf(optical).surface).toBe('liquid')
    optical.unmount()
  })

  it('明说的 surface 优先，clear 与 liquid 的投影各自对', () => {
    const clear = make({ surface: 'clear' })
    expect(propsOf(clear).surface).toBe('clear')
    expect(clear.find('.lg-card__shadow').exists()).toBe(false)
    clear.unmount()

    const liquid = make({ surface: 'liquid' })
    expect(liquid.find('.lg-card__shadow').exists()).toBe(true)
    liquid.unmount()
  })

  it('hybrid 在深色页换成 liquid，投影按色调显隐', () => {
    const wrapper = make({ surface: 'hybrid' })
    expect(propsOf(wrapper).darkSurface).toBe('liquid')
    expect(wrapper.find('.lg-card__shadow--tone').exists()).toBe(true)
    wrapper.unmount()

    const frosted = make({ surface: 'frosted' })
    expect(propsOf(frosted).darkSurface).toBeUndefined()
    frosted.unmount()
  })

  it('tinted 材质不画玻璃，投影仍由卡片给', () => {
    const wrapper = make({ material: 'tinted', surface: 'liquid' })
    expect(wrapper.find('.lg-card__shadow').exists()).toBe(true)
    wrapper.unmount()

    const solid = make({ material: 'tinted', surface: 'frosted' })
    expect(solid.find('.lg-card__shadow').exists()).toBe(true)
    solid.unmount()
  })

  it('玻璃层不出现在无障碍树里，只读内容', () => {
    const wrapper = make()
    expect(wrapper.find('canvas').attributes('aria-hidden')).toBe('true')
    wrapper.unmount()
  })
})
