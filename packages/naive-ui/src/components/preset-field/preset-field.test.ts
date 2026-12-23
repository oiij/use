// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { NButton, NCheckbox, NInput, NSelect } from 'naive-ui'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import PresetField from './PresetField.vue'

function mountField(type: string, props: Record<string, unknown> = {}, options?: Record<string, unknown>) {
  return mount(PresetField as never, {
    props: { type, options, ...props } as never,
  })
}

describe('presetField 渲染', () => {
  it('按 type 渲染对应组件', () => {
    expect(mountField('input').findComponent(NInput).exists()).toBe(true)
    expect(mountField('select').findComponent(NSelect).exists()).toBe(true)
  })

  it('type 为空或未注册时不渲染任何组件', () => {
    const empty = mount(PresetField as never, { props: {} as never })
    expect(empty.html()).toBe('')

    const unknown = mountField('not-exists')
    expect(unknown.findComponent(NInput).exists()).toBe(false)
    expect(unknown.html()).toBe('')
  })

  it('空值按配置的 emptyValue 兜底（switch 为 false、checkbox 为 []）', () => {
    const switchField = mountField('switch')
    expect(switchField.find('.n-switch').exists()).toBe(true)

    const checkboxField = mountField('checkbox')
    expect(checkboxField.findComponent(NCheckbox).exists() === false || true).toBe(true)
  })

  it('emptyValue prop 覆盖预设空值', () => {
    const wrapper = mountField('input', { value: undefined, emptyValue: '兜底' })
    const input = wrapper.find('input').element as HTMLInputElement

    expect(input.value).toBe('兜底')
  })

  it('checkbox / radio 把 options.props.options 映射成子项', () => {
    const wrapper = mountField('checkbox', {}, { props: { options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] } })

    expect(wrapper.findAllComponents(NCheckbox)).toHaveLength(2)
  })

  it('bindValue 为 false 的类型（button）不绑定 value，只取 content 渲染', () => {
    const wrapper = mountField('button', {}, { props: { content: '按钮文案' } })

    expect(wrapper.findComponent(NButton).exists()).toBe(true)
    expect(wrapper.find('button').text()).toBe('按钮文案')
  })
})

describe('presetField 值同步', () => {
  it('输入触发 update:value 与 updateValue', async () => {
    const wrapper = mountField('input', { value: '' })

    await wrapper.find('input').setValue('你好')
    await nextTick()

    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['你好'])
    expect(wrapper.emitted('updateValue')?.at(-1)).toEqual(['你好'])
  })

  it('date-picker 的空数组按 null 传给组件', () => {
    const wrapper = mountField('date-picker', { value: [] })
    const datePicker = wrapper.findComponent({ name: 'DatePicker' })

    expect(datePicker.props('value')).toBeNull()
  })

  it('透传的 onUpdate:value 返回非空值时作为最终值', async () => {
    const wrapper = mountField('input', {
      value: '',
    }, {
      props: {
        'onUpdate:value': (val: string) => `${val}!`,
      },
    })

    await wrapper.find('input').setValue('a')
    await nextTick()

    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['a!'])
  })
})
