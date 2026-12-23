// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { NTooltipButton } from '../tooltip-button'
import { NCopyButton } from './index'

const clipboard = vi.hoisted(() => ({
  copied: null as unknown as { value: boolean },
  copy: vi.fn(),
  options: null as unknown as { source?: unknown },
}))

vi.mock('@vueuse/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@vueuse/core')>()
  const { ref } = await import('vue')
  const copied = ref(false)
  clipboard.copied = copied as unknown as { value: boolean }
  clipboard.copy.mockImplementation(() => {
    copied.value = true
  })
  return {
    ...actual,
    useClipboard: (options: { source?: unknown } = {}) => {
      clipboard.options = options
      return { copied, copy: clipboard.copy, isSupported: ref(true) }
    },
  }
})

async function clickButton(wrapper: ReturnType<typeof mount>) {
  await wrapper.find('button').trigger('click')
  await nextTick()
}

beforeEach(() => {
  clipboard.copied.value = false
  clipboard.copy.mockClear()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('nCopyButton 复制成功反馈', () => {
  it('复制成功后图标切换为对勾，到达 successDuration 后还原', async () => {
    vi.useFakeTimers()
    const wrapper = mount(NCopyButton, { props: { value: 'hello' } })

    expect(wrapper.find('.n-copy-button__icon--success').exists()).toBe(false)

    await clickButton(wrapper)
    expect(wrapper.find('.n-copy-button__icon--success').exists()).toBe(true)

    vi.advanceTimersByTime(1500)
    await nextTick()
    expect(wrapper.find('.n-copy-button__icon--success').exists()).toBe(false)
  })

  it('successDuration 为 0 时对勾保持到下一次复制', async () => {
    vi.useFakeTimers()
    const wrapper = mount(NCopyButton, { props: { value: 'hello', successDuration: 0 } })

    await clickButton(wrapper)
    vi.advanceTimersByTime(60_000)
    await nextTick()

    expect(wrapper.find('.n-copy-button__icon--success').exists()).toBe(true)
  })

  it('successIcon 为 false 时不切换图标，仅提示文案变化', async () => {
    vi.useFakeTimers()
    const wrapper = mount(NCopyButton, {
      props: { value: 'hello', successIcon: false, successTooltip: '已复制' },
    })

    await clickButton(wrapper)

    expect(wrapper.find('.n-copy-button__icon--success').exists()).toBe(false)
    expect(wrapper.findComponent(NTooltipButton).props('tooltip')).toBe('已复制')
  })

  it('showTooltip 为 false 时禁用提示层', async () => {
    const wrapper = mount(NCopyButton, { props: { value: 'hello', showTooltip: false } })

    expect(wrapper.findComponent(NTooltipButton).props('tooltipProps')?.disabled).toBe(true)

    const enabled = mount(NCopyButton, { props: { value: 'hello' } })
    expect(enabled.findComponent(NTooltipButton).props('tooltipProps')?.disabled).toBe(false)
  })

  it('自定义 tooltip 与 successTooltip 文案生效', async () => {
    const wrapper = mount(NCopyButton, {
      props: { value: 'hello', tooltip: '复制这段文本', successTooltip: '已复制' },
    })

    expect(wrapper.findComponent(NTooltipButton).props('tooltip')).toBe('复制这段文本')

    await clickButton(wrapper)
    expect(wrapper.findComponent(NTooltipButton).props('tooltip')).toBe('已复制')
  })

  it('支持 #success-icon 自定义对勾图标', async () => {
    const wrapper = mount(NCopyButton, {
      props: { value: 'hello' },
      slots: { 'success-icon': '<i class="custom-check" />' },
    })

    await clickButton(wrapper)
    expect(wrapper.find('.n-copy-button__icon--success .custom-check').exists()).toBe(true)
  })

  it('点击按钮调用 copy 并派发 copied 事件', async () => {
    const wrapper = mount(NCopyButton, { props: { value: 'hello' } })

    await clickButton(wrapper)

    expect(clipboard.copy).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('copied')?.[0]).toEqual(['hello'])
  })

  it('剪贴板 source 是 getter，父级更新 value 后复制的是新值', async () => {
    const wrapper = mount(NCopyButton, { props: { value: 'a' } })

    const source = clipboard.options.source
    expect(typeof source).toBe('function')

    await wrapper.setProps({ value: 'b' })
    expect((source as () => string)()).toBe('b')
  })

  it('按钮带 aria-label，读屏能读出用途', () => {
    const wrapper = mount(NCopyButton, { props: { value: 'hello', tooltip: '复制链接' } })

    expect(wrapper.find('button').attributes('aria-label')).toBe('复制链接')
  })
})

describe('nCopyButton 按钮样式变体', () => {
  it('默认注入 quaternary + tiny', () => {
    const wrapper = mount(NCopyButton, { props: { value: 'hello' } })
    const props = wrapper.findComponent(NTooltipButton).props('buttonProps') as Record<string, unknown>

    expect(props.quaternary).toBe(true)
    expect(props.size).toBe('tiny')
  })

  it('用户传 text 时不再注入 quaternary，避免触发 naive-ui 互斥告警', () => {
    const wrapper = mount(NCopyButton, {
      props: { value: 'hello', buttonProps: { text: true } },
    })
    const props = wrapper.findComponent(NTooltipButton).props('buttonProps') as Record<string, unknown>

    expect(props.text).toBe(true)
    expect('quaternary' in props).toBe(false)
    expect(props.size).toBe('tiny')
  })

  it('用户传 secondary 时同样以用户为准', () => {
    const wrapper = mount(NCopyButton, {
      props: { value: 'hello', buttonProps: { secondary: true, type: 'primary' } },
    })
    const props = wrapper.findComponent(NTooltipButton).props('buttonProps') as Record<string, unknown>

    expect(props.secondary).toBe(true)
    expect(props.type).toBe('primary')
    expect('quaternary' in props).toBe(false)
  })

  it('渲染时不产生 naive-ui 样式互斥警告', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    mount(NCopyButton, { props: { value: 'hello', buttonProps: { text: true } } })
    await nextTick()

    const messages = warn.mock.calls.map(args => String(args[0])).join('\n')
    expect(messages).not.toContain('[naive/button]')
    warn.mockRestore()
  })
})
