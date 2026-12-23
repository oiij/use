// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, reactive } from 'vue'
import { NPresetField } from '../preset-field/index'
import { NPresetForm } from './index'

describe('nPresetForm 字段回写', () => {
  it('数字 key（0）的字段也能回写，不会被真值判断吞掉', async () => {
    const values = reactive<Record<string, unknown>>({ 0: 'a' })
    const wrapper = mount(NPresetForm as never, {
      props: {
        values,
        options: [{ key: 0, type: 'input' }],
        syncValues: true,
      } as never,
    })
    await nextTick()

    wrapper.findComponent(NPresetField).vm.$emit('update:value', 'b')
    await nextTick()

    expect(values[0]).toBe('b')
  })

  it('字典 key 的字段回写正常', async () => {
    const values = reactive<Record<string, unknown>>({ name: '' })
    const wrapper = mount(NPresetForm as never, {
      props: {
        values,
        options: [{ key: 'name', type: 'input' }],
        syncValues: true,
      } as never,
    })
    await nextTick()

    wrapper.findComponent(NPresetField).vm.$emit('update:value', 'oiij')
    await nextTick()

    expect(values.name).toBe('oiij')
  })
})
