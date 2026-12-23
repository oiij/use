// @vitest-environment happy-dom
import type { PresetPickerProps, PresetPickerValue } from './index'
import { flushPromises, mount } from '@vue/test-utils'
import { NBadge, NButton } from 'naive-ui'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import NPresetPicker from './PresetPicker.vue'

type Row = { id: number, name: string }

function mountPicker(
  props: Partial<PresetPickerProps<PresetPickerValue, Row>> = {},
  slots: Record<string, string> = {},
) {
  return mount(NPresetPicker as never, {
    props: {
      multiple: true,
      fields: { label: 'name', value: 'id' },
      columns: [{ key: 'name', title: '名称' }],
      fallbackLabel: '回退标签',
      ...props,
    } as never,
    slots,
    attachTo: document.body,
  })
}

/** 主按钮是 NButtonGroup 里的第一个（圆形按钮是清空按钮） */
function mainButton(wrapper: ReturnType<typeof mountPicker>) {
  return wrapper.findAllComponents(NButton)[0]!
}

function clearButton(wrapper: ReturnType<typeof mountPicker>) {
  return wrapper.findAllComponents(NButton).find(item => item.props('circle') === true)
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('nPresetPicker 按钮文案与状态', () => {
  it('多选 value 为 null 时回落到占位符，不读 length、不渲染徽标与清空按钮', () => {
    // 回归：value 为 null 时模板直接读 value.length 会抛 TypeError
    const wrapper = mountPicker({ value: null })

    expect(mainButton(wrapper).text()).toBe('请选择')
    expect(wrapper.findComponent(NBadge).props('value')).toBeUndefined()
    expect(clearButton(wrapper)).toBeUndefined()

    wrapper.unmount()
  })

  it('多选有值时按钮显示「已选择」，徽标显示数量', () => {
    const wrapper = mountPicker({ value: ['1', '2'] })

    expect(mainButton(wrapper).text()).toBe('已选择')
    expect(wrapper.findComponent(NBadge).props('value')).toBe(2)

    wrapper.unmount()
  })

  it('单选显示已选项 label，取不到行时用 fallbackLabel', () => {
    const wrapper = mountPicker({ multiple: false, value: 9 })

    expect(mainButton(wrapper).text()).toBe('回退标签')

    wrapper.unmount()
  })

  it('空数组多选显示占位符而不是「已选择」', () => {
    const wrapper = mountPicker({ value: [] })

    expect(mainButton(wrapper).text()).toBe('请选择')
    expect(wrapper.findComponent(NBadge).props('value')).toBe(0)

    wrapper.unmount()
  })

  it('placeholder 自定义后占位文案跟随', () => {
    const wrapper = mountPicker({ value: null, placeholder: '请选择成员' })

    expect(mainButton(wrapper).text()).toBe('请选择成员')

    wrapper.unmount()
  })

  it('disabled 时主按钮禁用', () => {
    const wrapper = mountPicker({ value: null, disabled: true })

    expect(mainButton(wrapper).props('disabled')).toBe(true)

    wrapper.unmount()
  })
})

describe('nPresetPicker 清空', () => {
  it('clearable 默认关闭，不渲染清空按钮', () => {
    const wrapper = mountPicker({ value: ['1'] })

    expect(clearButton(wrapper)).toBeUndefined()

    wrapper.unmount()
  })

  it('多选清空回传空数组，单选清空回传 null', async () => {
    const multipleWrapper = mountPicker({ value: ['1'], clearable: true })
    await clearButton(multipleWrapper)!.trigger('click')

    expect(multipleWrapper.emitted('update:value')?.at(-1)).toEqual([[], null])
    expect(multipleWrapper.emitted('updateValue')?.at(-1)).toEqual([[], null])
    multipleWrapper.unmount()

    const singleWrapper = mountPicker({ multiple: false, value: 1, clearable: true })
    await clearButton(singleWrapper)!.trigger('click')

    expect(singleWrapper.emitted('update:value')?.at(-1)).toEqual([null, null])
    singleWrapper.unmount()
  })
})

describe('nPresetPicker 弹窗', () => {
  it('点击主按钮打开弹窗，弹窗根节点带上 modalClass', async () => {
    const wrapper = mountPicker({ value: null })

    expect(document.body.querySelector('.n-preset-picker-modal')).toBeNull()

    await mainButton(wrapper).trigger('click')
    await flushPromises()
    await nextTick()

    const modal = document.body.querySelector('.n-preset-picker-modal')
    expect(modal).not.toBeNull()
    // 宽度自适应样式依赖该类与 .n-dialog 同时存在
    expect(modal?.classList.contains('n-dialog')).toBe(true)
    expect(modal?.textContent).toContain('请选择')

    wrapper.unmount()
  })

  it('弹窗标题取 placeholder，未传时用「请选择」', async () => {
    const wrapper = mountPicker({ value: null, placeholder: '选择成员' })
    await mainButton(wrapper).trigger('click')
    await flushPromises()
    await nextTick()

    expect(document.body.querySelector('.n-preset-picker-modal')?.textContent).toContain('选择成员')

    wrapper.unmount()
  })
})

/** 打开弹窗并返回弹窗根节点（Teleport 到 body） */
async function openModal(wrapper: ReturnType<typeof mountPicker>) {
  await mainButton(wrapper).trigger('click')
  await flushPromises()
  await nextTick()
  return document.body.querySelector('.n-preset-picker-modal') as HTMLElement
}

/** 弹窗底部操作区的按钮文案（按 DOM 顺序） */
function actionTexts() {
  return Array.from(document.body.querySelectorAll('.n-dialog__action .n-button'))
    .map(item => item.textContent?.trim())
}

describe('nPresetPicker 弹窗底部操作区', () => {
  it('默认渲染「取消 / 确认」，点确认回传已选值并关闭弹窗', async () => {
    const wrapper = mountPicker({ value: [] })
    const modal = await openModal(wrapper)

    expect(actionTexts()).toEqual(['取消', '确认'])

    const confirm = Array.from(modal.querySelectorAll('.n-dialog__action .n-button'))
      .find(item => item.textContent?.trim() === '确认') as HTMLElement
    confirm.click()
    await flushPromises()

    expect(wrapper.emitted('positiveClick')).toHaveLength(1)
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([[], []])

    wrapper.unmount()
  })

  it('点取消只派发 negativeClick，不改值', async () => {
    const wrapper = mountPicker({ value: ['1'] })
    const modal = await openModal(wrapper)

    const cancel = Array.from(modal.querySelectorAll('.n-dialog__action .n-button'))
      .find(item => item.textContent?.trim() === '取消') as HTMLElement
    cancel.click()
    await flushPromises()

    expect(wrapper.emitted('negativeClick')).toHaveLength(1)
    expect(wrapper.emitted('update:value')).toBeUndefined()

    wrapper.unmount()
  })

  it('modalAction 插槽替换整个操作区，不再渲染「取消 / 确认」', async () => {
    const wrapper = mountPicker({ value: [] }, { 'modal-action': '<button class="probe">自定义</button>' })
    const modal = await openModal(wrapper)

    expect(modal.querySelector('.probe')).not.toBeNull()
    expect(actionTexts()).toEqual([])

    wrapper.unmount()
  })

  it('modalActionExtra 插槽追加自定义按钮，且保留「取消 / 确认」', async () => {
    // 回归：只用替换语义时，多选弹窗一旦放自定义按钮就丢掉确认入口
    const wrapper = mountPicker({ value: [] }, { 'modal-action-extra': '<button class="probe">批量导入</button>' })
    const modal = await openModal(wrapper)

    const extra = modal.querySelector('.n-preset-picker__modal-action-extra')
    expect(extra?.querySelector('.probe')).not.toBeNull()
    expect(actionTexts()).toEqual(['取消', '确认'])

    wrapper.unmount()
  })

  it('modalProps 的 positiveText / negativeText 覆盖按钮文案', async () => {
    const wrapper = mountPicker({ value: [], modalProps: { positiveText: '保存', negativeText: '返回' } })
    await openModal(wrapper)

    expect(actionTexts()).toEqual(['返回', '保存'])

    wrapper.unmount()
  })
})
