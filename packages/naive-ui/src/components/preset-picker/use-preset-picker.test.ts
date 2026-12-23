// @vitest-environment happy-dom
import type { PresetPickerEmits, PresetPickerProps, PresetPickerValue } from './index'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import { usePresetPicker } from './use-preset-picker'

type Row = { value: number, label: string }

const rows: Row[] = [
  { value: 1, label: 'A' },
  { value: 2, label: 'B' },
  { value: 3, label: 'C' },
]

function mountPicker(extra: Partial<PresetPickerProps<PresetPickerValue, Row>> = {}) {
  let instance: ReturnType<typeof usePresetPicker<PresetPickerValue, Row>> | undefined
  const emitted: unknown[][] = []

  const Host = defineComponent({
    setup() {
      const props = { value: [], multiple: true, ...extra } as PresetPickerProps<PresetPickerValue, Row>
      const emit = ((...args: unknown[]) => {
        emitted.push(args)
      }) as unknown as PresetPickerEmits<PresetPickerValue, Row>
      instance = usePresetPicker<PresetPickerValue, Row>(props, emit)
      return () => h('div')
    },
  })

  mount(Host)
  if (!instance)
    throw new Error('usePresetPicker 未初始化')
  return { picker: instance, emitted }
}

describe('usePresetPicker 跨页勾选合并', () => {
  it('checkAll 只补新增项，不会产生重复 key 与重复行', () => {
    const { picker } = mountPicker()
    picker.setCheckedRowKeys([1])
    picker.setCheckedRows([rows[0]!])

    picker.updateCheckedRowKeysEffect(
      [1, 2, 3],
      rows,
      { row: undefined, action: 'checkAll' },
      rows,
    )

    expect(picker.checkedRowKeys.value).toEqual([1, 2, 3])
    expect(picker.checkedRows.value).toHaveLength(3)
    expect(picker.checkedRows.value.map(row => row.value)).toEqual([1, 2, 3])
  })

  it('uncheckAll 只移除当前页的 key，其它页保持选中', () => {
    const { picker } = mountPicker()
    picker.setCheckedRowKeys([1, 2, 3])
    picker.setCheckedRows(rows)

    picker.updateCheckedRowKeysEffect(
      [2, 3],
      [rows[1]!, rows[2]!],
      { row: undefined, action: 'uncheckAll' },
      [rows[0]!],
    )

    expect(picker.checkedRowKeys.value).toEqual([2, 3])
    expect(picker.checkedRows.value.map(row => row.value)).toEqual([2, 3])
  })

  it('pruneSelection 移除指定 key 对应的行', () => {
    const { picker } = mountPicker()
    picker.setCheckedRowKeys([1, 2])
    picker.setCheckedRows([rows[0]!, rows[1]!])

    picker.pruneSelection([1])

    expect(picker.checkedRowKeys.value).toEqual([2])
    expect(picker.checkedRows.value.map(row => row.value)).toEqual([2])
  })

  it('handleLoadedRows 只补缺失的已选行', () => {
    const { picker } = mountPicker()
    picker.setCheckedRowKeys([1, 2])
    picker.setCheckedRows([rows[0]!])

    picker.handleLoadedRows([rows[0]!, rows[1]!])

    expect(picker.checkedRows.value.map(row => row.value)).toEqual([1, 2])
  })

  it('label 从已选行还原，多选按 value 顺序拼接', () => {
    const { picker } = mountPicker({ value: [2, 1] })
    picker.setCheckedRows([rows[0]!, rows[1]!])

    expect(picker.label.value).toBe('B,A')
  })

  it('确认时把已选行按 key 顺序回传', () => {
    const { picker, emitted } = mountPicker({ value: [2, 1] })
    picker.setCheckedRowKeys([2, 1])
    picker.setCheckedRows([rows[0]!, rows[1]!])

    picker.onPositiveClick()

    expect(emitted.at(-2)).toEqual(['update:value', [2, 1], [rows[1], rows[0]]])
  })

  it('value 为 null 时展示占位符、不显示清空按钮', () => {
    const { picker } = mountPicker({ value: null, multiple: false })

    expect(picker.label.value).toBe('请选择')
    expect(picker.showClearButton.value).toBe(false)
    expect(picker.checkedRowKeys.value).toEqual([])
  })

  it('value 从有值变为 null 时同步清空已选 key', async () => {
    let instance: ReturnType<typeof usePresetPicker<PresetPickerValue, Row>> | undefined
    const props = reactive<PresetPickerProps<PresetPickerValue, Row>>({ value: 1, multiple: false })
    const emit = (() => {}) as unknown as PresetPickerEmits<PresetPickerValue, Row>

    mount(defineComponent({
      setup() {
        instance = usePresetPicker<PresetPickerValue, Row>(props, emit)
        return () => h('div')
      },
    }))
    await nextTick()

    expect(instance!.checkedRowKeys.value).toEqual([1])

    props.value = null
    await nextTick()

    expect(instance!.checkedRowKeys.value).toEqual([])
    expect(instance!.label.value).toBe('请选择')
  })

  it('单选 clearValue 派发 null，并清空本地勾选', () => {
    const { picker, emitted } = mountPicker({ value: 1, multiple: false })
    picker.setCheckedRowKeys([1])
    picker.setCheckedRows([rows[0]!])

    picker.clearValue()

    expect(emitted.at(-2)).toEqual(['update:value', null, null])
    expect(emitted.at(-1)).toEqual(['updateValue', null, null])
    expect(picker.checkedRowKeys.value).toEqual([])
    expect(picker.checkedRows.value).toEqual([])
  })

  it('多选 clearValue 派发空数组，避免 v-model 拿到 null 后取 length 报错', () => {
    const { picker, emitted } = mountPicker({ value: [1, 2] })
    picker.setCheckedRowKeys([1, 2])
    picker.setCheckedRows([rows[0]!, rows[1]!])

    picker.clearValue()

    expect(emitted.at(-2)).toEqual(['update:value', [], null])
    expect(emitted.at(-1)).toEqual(['updateValue', [], null])
    expect(picker.checkedRowKeys.value).toEqual([])
    expect(picker.checkedRows.value).toEqual([])
  })
})

describe('usePresetPicker 单行勾选', () => {
  it('check 直接以表格回传的 keys / rows 对齐，不依赖行点击', () => {
    const { picker } = mountPicker()
    picker.setCheckedRowKeys([1])
    picker.setCheckedRows([rows[0]!])

    picker.updateCheckedRowKeysEffect(
      [1, 2],
      [rows[0]!, rows[1]!],
      { row: rows[1]!, action: 'check' },
      rows,
    )

    expect(picker.checkedRowKeys.value).toEqual([1, 2])
    expect(picker.checkedRows.value.map(row => row.value)).toEqual([1, 2])
  })

  it('uncheck 同步从 keys 与 rows 中移除', () => {
    const { picker } = mountPicker()
    picker.setCheckedRowKeys([1, 2])
    picker.setCheckedRows([rows[0]!, rows[1]!])

    picker.updateCheckedRowKeysEffect(
      [2],
      [rows[1]!],
      { row: rows[0]!, action: 'uncheck' },
      rows,
    )

    expect(picker.checkedRowKeys.value).toEqual([2])
    expect(picker.checkedRows.value.map(row => row.value)).toEqual([2])
  })

  it('clickRowEffect 会忽略来自复选框 / 单选列的点击，避免与勾选事件互相抵消', () => {
    const { picker, emitted } = mountPicker()
    const checkbox = document.createElement('span')
    checkbox.className = 'n-checkbox'
    const event = { target: checkbox } as unknown as MouseEvent

    picker.clickRowEffect(rows[0]!, 0, event)

    expect(emitted).toHaveLength(0)
  })
})

describe('usePresetPicker 列配置解耦', () => {
  it('内部列对象与父级不共享引用，写排序状态不会污染父级 columns', () => {
    const columns = [{ key: 'label', title: '名称' }]
    const { picker } = mountPicker({ columns } as Partial<PresetPickerProps<PresetPickerValue, Row>>)

    const inner = picker.columns[1] as { sortOrder?: boolean | string }
    inner.sortOrder = 'ascend'

    expect((columns[0] as { sortOrder?: string }).sortOrder).toBeUndefined()
  })

  it('slotProps 暴露 handleLoadedRows，无需依赖 slot 属性透传', () => {
    const { picker } = mountPicker()

    expect(typeof picker.slotProps.value.handleLoadedRows).toBe('function')
  })
})
