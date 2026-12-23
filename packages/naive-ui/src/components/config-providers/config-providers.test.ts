// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { NConfigProvider, NGlobalStyle, NMessageProvider } from 'naive-ui'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import ConfigProviders from './ConfigProviders.vue'

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).$message
  delete (window as unknown as Record<string, unknown>).$dialog
  delete (window as unknown as Record<string, unknown>).$loadingBar
  delete (window as unknown as Record<string, unknown>).$modal
  delete (window as unknown as Record<string, unknown>).$notification
  delete (window as unknown as Record<string, unknown>).$loading
  vi.restoreAllMocks()
})

describe('configProviders 结构与挂载', () => {
  it('渲染默认插槽内容', () => {
    const wrapper = mount(ConfigProviders, { slots: { default: '<i class="page" />' } })

    expect(wrapper.find('.page').exists()).toBe(true)
    expect(wrapper.findComponent(NConfigProvider).exists()).toBe(true)
  })

  it('挂载后把 naive-ui 的调用方法挂到 window 上', async () => {
    mount(ConfigProviders, { slots: { default: '<i />' } })
    await nextTick()

    const globals = window as unknown as Record<string, unknown>
    expect(typeof globals.$message).toBe('object')
    expect(typeof globals.$dialog).toBe('object')
    expect(typeof globals.$notification).toBe('object')
    expect(globals.$loadingBar).toBeTruthy()
    expect(globals.$loading).toBeTruthy()
  })

  it('providers 属性透传给对应的 Provider', () => {
    const wrapper = mount(ConfigProviders, {
      props: { messageProviderProps: { placement: 'bottom', max: 3 } },
      slots: { default: '<i />' },
    })

    const messageProvider = wrapper.findComponent(NMessageProvider)
    expect(messageProvider.props('placement')).toBe('bottom')
    expect(messageProvider.props('max')).toBe(3)
  })

  it('configProviderProps 透传给 NConfigProvider', () => {
    const wrapper = mount(ConfigProviders, {
      props: { configProviderProps: { themeOverrides: { common: { primaryColor: '#ff0000' } } } },
      slots: { default: '<i />' },
    })

    const configProvider = wrapper.findComponent(NConfigProvider)
    expect(configProvider.props('themeOverrides')).toEqual({ common: { primaryColor: '#ff0000' } })
  })

  it('globalStyle 为 true 时渲染 NGlobalStyle，默认不渲染', () => {
    expect(mount(ConfigProviders).findComponent(NGlobalStyle).exists()).toBe(false)

    const withGlobal = mount(ConfigProviders, { props: { globalStyle: true } })
    expect(withGlobal.findComponent(NGlobalStyle).exists()).toBe(true)
  })
})
