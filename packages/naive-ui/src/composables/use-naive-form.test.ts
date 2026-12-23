import type { FormInst } from 'naive-ui'
import type { TemplateRef } from 'vue'
import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import { useNaiveForm } from './use-naive-form'

function createFormInstRef() {
  return ref(null) as unknown as TemplateRef<FormInst>
}

describe('useNaiveForm clearRules', () => {
  it('clear 优先使用字段级默认值，嵌套同名字段使用类型默认值', () => {
    const { formValues, clear } = useNaiveForm(createFormInstRef(), {
      values: {
        name: '张三',
        age: 18,
        enabled: true,
        nested: { name: '李四', count: 2 },
      },
      clearRules: { name: '默认' },
    })

    clear()

    expect(formValues.value).toEqual({
      name: '默认',
      age: null,
      enabled: null,
      nested: { name: null, count: null },
    })
  })

  it('resetForm 会为快照中不存在的字段使用字段级默认值', () => {
    const { formValues, setValue, resetForm } = useNaiveForm<Record<string, any>>(createFormInstRef(), {
      values: { name: '张三' },
      clearRules: { string: '', extra: '新增字段默认值' },
    })

    setValue({ extra: '临时值' })
    resetForm()

    expect(formValues.value.name).toBe('张三')
    expect(formValues.value.extra).toBe('新增字段默认值')
  })
})

describe('useNaiveForm dirty', () => {
  it('初始为 false，修改字段后变 true', () => {
    const { formValues, dirty } = useNaiveForm(createFormInstRef(), {
      values: { name: '', nested: { age: 0, tags: [] as string[] } },
    })

    expect(dirty.value).toBe(false)

    formValues.value.name = '张三'

    expect(dirty.value).toBe(true)
  })

  it('reset 后回到快照状态且 dirty 为 false', () => {
    const { formValues, dirty, reset } = useNaiveForm(createFormInstRef(), {
      values: { name: '', nested: { age: 0, tags: [] as string[] } },
    })

    formValues.value.nested.age = 18
    expect(dirty.value).toBe(true)

    reset()

    expect(formValues.value.nested.age).toBe(0)
    expect(dirty.value).toBe(false)
  })

  it('updateCache 后 dirty 重新变为 false', () => {
    const { dirty, setValue, updateCache } = useNaiveForm(createFormInstRef(), {
      values: { name: '' },
    })

    setValue({ name: '李四' })
    expect(dirty.value).toBe(true)

    updateCache()

    expect(dirty.value).toBe(false)
  })

  it('空数组与空对象不参与 dirty 比较', () => {
    const { formValues, dirty } = useNaiveForm(createFormInstRef(), {
      values: { name: '', nested: { age: 0, tags: [] as string[] } },
    })

    formValues.value.nested.tags = []

    expect(dirty.value).toBe(false)
  })
})

describe('useNaiveForm syncValues', () => {
  it('开启后内部变更回写外部 Ref，并保持引用隔离', async () => {
    const values = ref({ name: '张三', tags: ['a'], nested: { age: 1 } })
    const { formValues, setValue, clear } = useNaiveForm(createFormInstRef(), { values, syncValues: true })

    setValue({ name: '李四' })
    await nextTick()
    expect(values.value.name).toBe('李四')

    formValues.value.tags.push('b')
    await nextTick()
    expect(values.value.tags).toEqual(['a', 'b'])
    expect(values.value.tags).not.toBe(formValues.value.tags)

    clear()
    await nextTick()
    expect(values.value).toEqual({ name: null, tags: [], nested: { age: null } })
  })

  it('未开启时内部变更不回写', async () => {
    const values = ref({ name: '张三' })
    useNaiveForm(createFormInstRef(), { values }).setValue({ name: '李四' })
    await nextTick()
    expect(values.value.name).toBe('张三')
  })

  it('同一 tick 内先改外部 values 再 setValue，两者都生效', async () => {
    const values = ref({ childProjectId: null as number | null, num: null as number | null })
    const { formValues, setValue } = useNaiveForm(createFormInstRef(), { values })

    // 模拟字段透传回调里改外部 values，紧接着由 update:value 触发内部 setValue
    values.value.num = 5
    setValue({ childProjectId: 42 })
    await nextTick()

    expect(formValues.value).toEqual({ childProjectId: 42, num: 5 })
    expect(values.value).toEqual({ childProjectId: null, num: 5 })
  })

  it('外部 values 内容未变化时不触发 onUpdateValue', async () => {
    const values = ref({ name: '张三' })
    const { formValues, onUpdateValue } = useNaiveForm(createFormInstRef(), { values })
    const received: string[] = []
    onUpdateValue(v => received.push(v.name))

    values.value.name = '李四'
    await nextTick()
    expect(formValues.value.name).toBe('李四')

    values.value = { name: '李四' }
    await nextTick()
    expect(received).toEqual(['李四'])
  })
})
