import type { EventHookOn } from '@vueuse/core'
import type { ValidateError } from 'async-validator'
import type { FormInst, FormItemRule, FormRules } from 'naive-ui'
import type { ComputedRef, MaybeRefOrGetter, Ref, TemplateRef } from 'vue'
import type { DataObject } from './use-data-request'
import { createEventHook } from '@vueuse/core'
import { cloneDeep } from 'es-toolkit/object'
import { isEqual, isPlainObject } from 'es-toolkit/predicate'
import { computed, isReadonly, isRef, ref, shallowRef, toRaw, toValue, watch } from 'vue'

/**
 * 表单清空规则配置
 * 用于指定不同类型值或指定字段清空后的默认值
 * @template T 表单值类型
 */
export type UseNaiveFormClearRules<T extends DataObject = DataObject> = {
  /** 字符串类型的默认值，默认 null */
  string?: string | null
  /** 数字类型的默认值，默认 null */
  number?: number | null
  /** 布尔类型的默认值，默认 null */
  boolean?: boolean | null
  /** 数组类型的默认值，默认清空原数组 */
  array?: JSONValue[]
  /** 对象类型的默认值，默认递归清空原对象 */
  object?: { [x: string]: JSONValue }
} & {
  /** 按字段名指定的清空值，优先级高于类型默认值（string/number/boolean/array/object 为类型保留键） */
  [K in Exclude<keyof T, 'string' | 'number' | 'boolean' | 'array' | 'object'>]?: unknown
}

type JSONValue = string | number | boolean | null | { [x: string]: JSONValue } | JSONValue[]

/**
 * 递归清空 JSON 兼容对象的每个字段
 * 遍历 plain object 的自有键，优先使用按字段名指定的清空值，其余按 string/number/boolean/array/object 类型默认值重置
 * 字段级规则只匹配当前对象层级的键，更深层对象使用类型默认值；未指定 array/object 默认值时数组原地清空、对象递归清空
 * Date / Map / Set / File 等非 JSON 兼容值保持原样不处理
 * @template T 仅支持 JSON 兼容值（string | number | boolean | null | 数组 | 普通对象）
 * @param obj 要清空的目标对象，会被原地修改
 * @param rules 可选的类型默认值与字段级清空值，不传则使用内置默认值（string=null / number=null / boolean=null / array=清空 / object=递归清空）
 */
function clearObjectValues<T extends JSONValue>(obj: T, rules?: UseNaiveFormClearRules): T {
  const { string: _string = null, number: _number = null, boolean: _boolean = null, array: _array, object: _object, ...fieldRules } = rules ?? {}
  const typeRules = { string: _string, number: _number, boolean: _boolean, array: _array, object: _object } as UseNaiveFormClearRules

  if (Array.isArray(obj)) {
    if (_array !== undefined)
      return cloneDeep(_array) as T
    obj.length = 0
    return obj
  }

  if (isPlainObject(obj)) {
    const record = obj as Record<string, unknown>
    for (const key in record) {
      if (fieldRules[key] !== undefined) {
        record[key] = cloneDeep(fieldRules[key])
        continue
      }
      const val = record[key]
      if (val === undefined || val === null)
        continue
      if (_array !== undefined && Array.isArray(val)) {
        record[key] = cloneDeep(_array)
        continue
      }
      if (_object !== undefined && isPlainObject(val)) {
        record[key] = cloneDeep(_object)
        continue
      }
      record[key] = clearObjectValues(val as JSONValue, typeRules)
    }
    return obj
  }

  if (typeof obj === 'string')
    return _string as T
  if (typeof obj === 'number')
    return _number as T
  if (typeof obj === 'boolean')
    return _boolean as T

  return obj
}

function normalizeUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    const list = value as unknown[]
    for (let i = 0; i < list.length; i++)
      list[i] = normalizeUndefined(list[i])
    return value
  }

  if (isPlainObject(value)) {
    const record = value as Record<string, unknown>
    for (const key in record)
      record[key] = normalizeUndefined(record[key])
    return value
  }

  return (value === undefined ? null : value) as T
}

function assignDeep(target: Record<string, unknown>, source: Record<string, unknown>) {
  for (const key in source) {
    const sourceValue = source[key]
    const targetValue = target[key]
    if (isPlainObject(sourceValue) && isPlainObject(targetValue))
      assignDeep(targetValue as Record<string, unknown>, sourceValue as Record<string, unknown>)
    else
      target[key] = sourceValue
  }
}

function patchDeep(target: Record<string, unknown>, next: Record<string, unknown>, prev: Record<string, unknown>) {
  for (const key in target) {
    if (!(key in next))
      delete target[key]
  }
  for (const key in next) {
    const nextValue = next[key]
    if (isEqual(nextValue, prev[key]))
      continue
    const targetValue = target[key]
    if (isPlainObject(nextValue) && isPlainObject(prev[key]) && isPlainObject(targetValue))
      patchDeep(targetValue as Record<string, unknown>, nextValue as Record<string, unknown>, prev[key] as Record<string, unknown>)
    else
      target[key] = nextValue
  }
}

function syncDeep(target: Record<string, unknown>, source: Record<string, unknown>) {
  for (const key in target) {
    if (!(key in source))
      delete target[key]
  }
  for (const key in source) {
    const sourceValue = source[key]
    const targetValue = target[key]
    if (isPlainObject(sourceValue) && isPlainObject(targetValue))
      syncDeep(targetValue as Record<string, unknown>, sourceValue as Record<string, unknown>)
    else
      target[key] = sourceValue
  }
}

/** 判断值在「忽略空值」语义下是否为空：null / undefined / 空数组 / 全空对象 */
function isEmptyLike(value: unknown): boolean {
  if (value === null || value === undefined)
    return true
  if (Array.isArray(value))
    return value.length === 0
  if (isPlainObject(value))
    return Object.keys(value).length === 0
  return false
}

/**
 * 忽略空值的深度比较
 * 与「各自 omitEmpty 后再 isEqual」等价（对象上为空的键不参与比较），但不构造副本，
 * 适合 dirty 这类高频读取的场景：一次遍历即可，避免每帧都产生两份深层拷贝。
 * @param left 左值
 * @param right 右值
 */
function isEqualOmitEmpty(left: unknown, right: unknown): boolean {
  const leftEmpty = isEmptyLike(left)
  const rightEmpty = isEmptyLike(right)
  if (leftEmpty || rightEmpty)
    return leftEmpty === rightEmpty

  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length)
      return false
    return left.every((item, index) => isEqualOmitEmpty(item, right[index]))
  }

  if (isPlainObject(left) && isPlainObject(right)) {
    const leftRecord = left as Record<string, unknown>
    const rightRecord = right as Record<string, unknown>
    let leftCount = 0
    for (const key in leftRecord) {
      if (isEmptyLike(leftRecord[key]))
        continue
      leftCount += 1
      if (!(key in rightRecord) || !isEqualOmitEmpty(leftRecord[key], rightRecord[key]))
        return false
    }
    let rightCount = 0
    for (const key in rightRecord) {
      if (!isEmptyLike(rightRecord[key]))
        rightCount += 1
    }
    return leftCount === rightCount
  }

  return isEqual(left, right)
}

/**
 * 表单规则类型
 * 支持两种写法：
 * 1. 字段键直接写 T 的 key（类型安全）：`{ name: [{ required: true }] }`
 * 2. Naive UI 点路径（兼容深层嵌套）：`{ 'user.name': [{ required: true }] }`
 * @template T 表单值类型
 */
export type UseNaiveFormRules<T extends DataObject> = FormRules & Partial<Record<keyof T, FormItemRule | FormItemRule[] | FormRules>>

/**
 * 表单配置选项
 * @template T 表单值类型
 */
export type UseNaiveFormOptions<T extends DataObject> = {
  /** 表单初始值，支持响应式引用或普通值 */
  values?: MaybeRefOrGetter<T>
  /** 表单验证规则，支持响应式引用或普通值 */
  rules?: MaybeRefOrGetter<UseNaiveFormRules<T>>
  /** 表单清空规则，支持按类型默认值或按字段名指定，支持响应式引用或普通值 */
  clearRules?: MaybeRefOrGetter<UseNaiveFormClearRules<T>>
  /**
   * 是否将内部表单值回写到外部 values，默认 false
   * 仅在 values 传入 Ref 时生效，回写采用原地深度同步，保持外部引用稳定
   * 回写会把 undefined 归一化为 null，外部对象会与 formValues 保持同构
   */
  syncValues?: boolean
}

/**
 * 用于处理 Naive UI 表单的组合式 API
 * @template T 表单值类型
 * @param formInstRef 表单实例引用
 * @param options 配置选项
 * @returns 表单操作对象
 * @example
 * ```ts
 * const formRef = ref<FormInst>()
 * const { formValues, formRules, formProps, validate, reset, clear } = useNaiveForm(formRef, {
 *   values: { name: '', age: 0 },
 *   rules: { name: { required: true, message: '请输入姓名' } }
 * })
 * ```
 */
export function useNaiveForm<T extends DataObject = DataObject>(formInstRef: TemplateRef<FormInst>, options?: UseNaiveFormOptions<T>): UseNaiveFormReturns<T> {
  const { values, rules, clearRules, syncValues = false } = options ?? {}

  // 快照用 shallowRef 持有：updateCache / resetForm 更新后 dirty 能立即失效重算
  const cacheValue = shallowRef(normalizeUndefined(cloneDeep(toValue(values) ?? {}))) as Ref<T>

  const onUpdateValueEvent = createEventHook<[T]>()
  const onValidatedEvent = createEventHook<[T]>()

  const formValuesRef = ref(cloneDeep(cacheValue.value)) as Ref<T>

  // 记录上一次外部 values 的内容快照，用于区分「内容真的变了」与「只是引用变了」
  let lastExternalValue = cloneDeep(cacheValue.value) as T

  watch(() => toValue(values), (newValues) => {
    const next = normalizeUndefined(cloneDeep(newValues) ?? {}) as T
    const prev = lastExternalValue
    // 模板内联对象字面量等场景会传入内容相同的新引用，此时不覆盖用户正在编辑的表单值
    if (isEqual(next, prev))
      return
    // next 已是全新深拷贝，直接作为新快照，避免重复 cloneDeep
    lastExternalValue = next
    if (isEqual(next, formValuesRef.value))
      return
    // 只回填外部真正变更的字段，避免用外部快照整体替换内部值，
    // 覆盖掉同一 tick 内表单内部刚写入的值（如字段回调里直接改外部 values 后紧跟 update:value）
    patchDeep(formValuesRef.value as Record<string, unknown>, next as Record<string, unknown>, prev as Record<string, unknown>)
  }, { deep: true })

  watch(formValuesRef, (value) => {
    onUpdateValueEvent.trigger(toRaw(value))
    if (!syncValues || !isRef(values) || isReadonly(values))
      return
    const valuesRef = values as Ref<T>
    const source = normalizeUndefined(cloneDeep(toRaw(value))) as Record<string, unknown>
    const target = valuesRef.value as unknown
    if (!isPlainObject(target)) {
      valuesRef.value = source as T
      return
    }
    if (isEqual(target, source))
      return
    syncDeep(target as Record<string, unknown>, source)
  }, { deep: true })

  const formRulesRef = ref(toValue(rules)) as Ref<UseNaiveFormRules<T>>
  watch(() => toValue(rules), (newRules) => {
    formRulesRef.value = newRules ?? {} as UseNaiveFormRules<T>
  }, { deep: true })

  const formProps = computed(() => ({
    model: formValuesRef.value,
    rules: formRulesRef.value,
  }))

  /**
   * 设置表单值
   * @param value - 要设置的值
   * @example
   * ```ts
   * setValue({ name: '张三' })
   * ```
   */
  function setValue(value: Partial<T>): void {
    Object.assign(formValuesRef.value, normalizeUndefined(cloneDeep(value)))
  }

  /**
   * 验证表单
   * @returns 验证结果 Promise
   * @example
   * ```ts
   * try {
   *   await validate()
   * } catch (errors) {
   *   console.log(errors)
   * }
   * ```
   */
  async function validate(): Promise<{ warnings?: ValidateError[][] }> {
    if (!formInstRef.value)
      throw new Error('useNaiveForm: formInstRef is not found.')
    const res = await formInstRef.value.validate()
    onValidatedEvent.trigger(toRaw(formValuesRef.value))
    return res
  }

  /**
   * 验证指定字段
   * 封装 Naive UI FormInst 的局部校验能力，支持单字段或点路径校验嵌套字段
   * @param path 字段路径，支持 keyof T 或 Naive UI 点路径字符串；传数组同时校验多字段
   * @returns 验证结果 Promise
   * @example
   * ```ts
   * // 校验单字段
   * await validateField('name')
   * // 校验嵌套字段
   * await validateField('user.name')
   * // 同时校验多字段
   * await validateField(['name', 'age'])
   * ```
   */
  function validateField(path: string | string[]): Promise<{ warnings?: ValidateError[][] }> {
    if (!formInstRef.value)
      throw new Error('useNaiveForm: formInstRef is not found.')
    return formInstRef.value.validate(undefined, [path].flat())
  }

  /**
   * 重置表单验证状态
   * @example
   * ```ts
   * resetValidation()
   * ```
   */
  function resetValidation(): void {
    formInstRef.value?.restoreValidation()
  }

  /**
   * 清空表单值
   * 先按类型默认值清空，再用 clearRules 中按字段名配置的值覆盖
   * @example
   * ```ts
   * clear()
   * ```
   */
  function clear(): void {
    clearObjectValues(formValuesRef.value, toValue(clearRules))
  }

  /**
   * 重新保存表单快照
   * 将当前 formValues 深拷贝覆盖 cacheValue，让后续 resetForm / reset 恢复到最新快照
   * @example
   * ```ts
   * const { resetForm, updateCache, setValue } = useNaiveForm(formRef, {
   *   values: { name: '', age: 0 }
   * })
   * setValue({ name: '张三' })
   * updateCache()
   * // 之后 resetForm 会恢复 { name: '张三', age: 0 }
   * ```
   */
  function updateCache(): void {
    cacheValue.value = normalizeUndefined(cloneDeep(formValuesRef.value))
  }

  /**
   * 重置表单值到快照状态
   * 先把当前所有字段按 clearRules 清空（数组清空、对象递归清空），再用快照深度覆盖
   * 这样快照中不存在的新增字段会被清成 null 而不是 undefined，避免 Naive UI 受控组件把 undefined 视为非受控值导致不更新
   * @example
   * ```ts
   * resetForm()
   * ```
   */
  function resetForm(): void {
    clearObjectValues(formValuesRef.value, toValue(clearRules))
    assignDeep(formValuesRef.value, cloneDeep(cacheValue.value) as Record<string, unknown>)
    normalizeUndefined(formValuesRef.value)
  }

  /**
   * 重置表单验证状态和值
   * @example
   * ```ts
   * reset()
   * ```
   */
  function reset(): void {
    resetValidation()
    resetForm()
  }

  const dirty = computed(() => !isEqualOmitEmpty(formValuesRef.value, cacheValue.value))

  return {
    formInst: formInstRef,
    formValues: formValuesRef,
    formRules: formRulesRef,
    formProps,
    dirty,
    setValue,
    validate,
    validateField,
    updateCache,
    resetValidation,
    resetForm,
    reset,
    clear,
    onValidated: onValidatedEvent.on,
    onUpdateValue: onUpdateValueEvent.on,
  }
}

/**
 * useNaiveForm 返回类型
 * @template T 表单值类型
 */
export type UseNaiveFormReturns<T extends DataObject = DataObject> = {
  formInst: TemplateRef<FormInst>
  formValues: Ref<T>
  formRules: Ref<UseNaiveFormRules<T>>
  formProps: ComputedRef<{
    model: T
    rules: UseNaiveFormRules<T>
  }>
  dirty: ComputedRef<boolean>
  setValue: (value: Partial<T>) => void
  validate: () => Promise<{ warnings?: ValidateError[][] }>
  validateField: (path: string | string[]) => Promise<{ warnings?: ValidateError[][] }>
  updateCache: () => void
  resetValidation: () => void
  resetForm: () => void
  reset: () => void
  clear: () => void
  onValidated: EventHookOn<[T]>
  onUpdateValue: EventHookOn<[T]>
}
