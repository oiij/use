// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { darkTheme, NConfigProvider } from 'naive-ui'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { bubbleCssr, cName } from './bubble.cssr'
import { NBubble } from './index'

/**
 * 读取气泡上的 CSS 变量
 * @param wrapper 挂载结果
 * @param variable 变量名
 * @returns 变量值
 */
function readVariable(wrapper: ReturnType<typeof mount>, variable: string): string {
  const element = wrapper.find('.n-bubble').element as HTMLElement
  return element.style.getPropertyValue(variable).trim()
}

/**
 * 在自定义主题下渲染 end 气泡
 * @param primaryColor 主题主色
 * @param dark 是否使用暗色主题
 * @returns 挂载结果
 */
function mountWithPrimary(primaryColor: string, dark = false) {
  const Host = defineComponent({
    render: () => h(NConfigProvider, {
      theme: dark ? darkTheme : null,
      themeOverrides: { common: { primaryColor } },
    }, {
      default: () => h(NBubble, { placement: 'end', content: 'hi' }),
    }),
  })
  return mount(Host)
}

describe('nBubble 文字对比度', () => {
  it('默认深色主色下 end 气泡用白字', () => {
    const wrapper = mount(NBubble, { props: { placement: 'end', content: 'hi' } })

    expect(readVariable(wrapper, '--n-bubble-text-color')).toBe('#fff')
  })

  it('浅色主色下 end 气泡改用固定墨色，避免白底白字', () => {
    const wrapper = mountWithPrimary('#f2f3f5')

    expect(readVariable(wrapper, '--n-bubble-text-color')).not.toBe('#fff')
    expect(readVariable(wrapper, '--n-bubble-text-color')).toBe('rgba(0, 0, 0, 0.9)')
  })

  it('暗色主题 + 浅色 primary（#63e2b7）仍用墨色，不能跟着 textColor1 变白', () => {
    // 回归：文字色原先取主题 textColor1，暗色主题下它是近白色，浅色气泡上对比度只有 1.2
    const wrapper = mountWithPrimary('#63e2b7', true)

    expect(readVariable(wrapper, '--n-bubble-text-color')).toBe('rgba(0, 0, 0, 0.9)')
    expect(readVariable(wrapper, '--n-bubble-meta-color')).toBe(darkTheme.common.textColor3)
  })

  it('meta 色（header / footer）跟随主题 textColor3，不跟着 primary 变白', () => {
    // 回归：header / footer 渲染在彩色气泡外面，白色 meta 落在浅色页面上对比度只有 1.06
    const wrapper = mount(NBubble, { props: { placement: 'end', content: 'hi' } })

    expect(readVariable(wrapper, '--n-bubble-meta-color')).toBe('rgb(118, 124, 130)')
  })

  it('非 end 气泡始终使用正文色', () => {
    const wrapper = mount(NBubble, { props: { placement: 'start', content: 'hi' } })

    expect(readVariable(wrapper, '--n-bubble-text-color')).toBe('rgb(31, 34, 37)')
  })

  it('非法主色不会抛错，退回白字', () => {
    const wrapper = mountWithPrimary('not-a-color')

    expect(readVariable(wrapper, '--n-bubble-text-color')).toBe('#fff')
  })
})

describe('nBubble 样式', () => {
  it('关键帧名由 cName 派生，animation 引用与 @keyframes 定义一致', () => {
    const css = bubbleCssr().render()

    expect(css).toContain(`@keyframes ${cName}-bounce`)
    expect(css).toContain(`@keyframes ${cName}-blink`)
    expect(css).toContain(`${cName}-bounce 1.2s`)
    expect(css).toContain(`${cName}-blink 1s`)
  })
})
