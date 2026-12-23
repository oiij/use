import type { DataTableColumns } from 'naive-ui'
import type { TableColumn } from 'naive-ui/lib/data-table/src/interface'
import type { Ref } from 'vue'
import type { DataObject } from '../../composables/use-data-request'
import type { PresetPickerEmits, PresetPickerExpose, PresetPickerProps, PresetPickerValue } from './index'
import { computed, reactive, ref, toRaw, watch, watchEffect } from 'vue'
import { cloneColumns } from '../_utils/columns'
import { createExpose } from '../_utils/expose'
import { mergeFields } from '../_utils/fields'

/**
 * PresetPicker 的选择器逻辑
 * 负责选中行状态、值同步、表格列、标签展示与弹窗确认
 * @template V 值类型
 * @template R 列表项类型
 * @param props 组件属性
 * @param emit 组件事件
 * @returns 选择器状态、事件处理器与暴露对象
 * @example
 * ```ts
 * const { label, expose, slotProps } = usePresetPicker(props, emit)
 * defineExpose(expose)
 * ```
 */
export function usePresetPicker<V extends PresetPickerValue, R extends DataObject>(
  props: PresetPickerProps<V, R>,
  emit: PresetPickerEmits<V, R>,
) {
  const fields = mergeFields<{ label: string, value: string }>({
    label: 'label',
    value: 'value',
  }, props.fields)

  const checkedRowKeys = ref<(string | number)[]>([])
  const checkedRows: Ref<R[]> = ref([])

  function syncKeysFromValue() {
    const current = props.value
    const keys = Array.isArray(current)
      ? [...current]
      : current === null || current === undefined
        ? []
        : [current]
    const keySet = new Set(keys)
    checkedRowKeys.value = keys as (string | number)[]
    checkedRows.value = checkedRows.value.filter(row => keySet.has(row?.[fields.value]))
  }

  // value 由调用方整体替换（数组增删都是新数组），无需深监听，避免长数组的深度遍历开销
  watch(() => props.value, syncKeysFromValue, { immediate: true })

  const selectionColumn = computed<TableColumn<R>>(() => ({
    type: 'selection',
    width: 60,
    fixed: 'left',
    ...props.selectionOptions,
    multiple: props.multiple,
  }))

  const columns = reactive<DataTableColumns<R>>([])

  // 每次同步都克隆列对象：n-data-table 会往列上写 sortOrder / filterOptionValue，
  // 共享父级引用会让同一份 columns 在多个表格间串台，冻结列对象还会直接抛错
  watchEffect(() => {
    columns.splice(0, columns.length, selectionColumn.value, ...cloneColumns(props.columns))
  })

  const showModalFlag = ref(false)

  function showModal() {
    syncKeysFromValue()
    showModalFlag.value = true
  }

  function clickRowEffect(row: R, _index?: number, event?: MouseEvent) {
    // 复选框 / 单选列自己会派发 update:checked-row-keys，这里必须跳过，
    // 否则「点复选框」会同时走 select 事件和行点击，把刚勾上的行又切回去
    const target = event?.target
    if (target instanceof Element && target.closest('.n-data-table-td--selection, .n-checkbox, .n-radio'))
      return
    const rowValue = row?.[fields.value]
    if (props.multiple) {
      const index = checkedRowKeys.value.indexOf(rowValue)
      if (index > -1) {
        checkedRowKeys.value.splice(index, 1)
        checkedRows.value = checkedRows.value.filter(item => item?.[fields.value] !== rowValue)
      }
      else {
        checkedRowKeys.value.push(rowValue)
        checkedRows.value.push(row)
      }
    }
    else {
      checkedRowKeys.value = [rowValue]
      checkedRows.value = [row]
    }
  }

  function updateCheckedRowKeysEffect(
    keys: (string | number)[],
    rows: (R | undefined)[],
    meta: { row: R | undefined, action: 'check' | 'uncheck' | 'checkAll' | 'uncheckAll' },
    currentData: R[],
  ) {
    if (meta.action === 'checkAll') {
      const keySet = new Set(checkedRowKeys.value)
      const allKeys = keys.filter(key => !keySet.has(key))
      checkedRowKeys.value.push(...allKeys)
      const rowKeySet = new Set(checkedRows.value.map(row => row?.[fields.value]))
      const allRows = rows.filter(row => row && !rowKeySet.has(row?.[fields.value]))
      checkedRows.value.push(...allRows as R[])
      return
    }
    if (meta.action === 'uncheckAll') {
      const currentKeySet = new Set((currentData ?? []).map(item => item?.[fields.value]))
      checkedRowKeys.value = checkedRowKeys.value.filter(key => !currentKeySet.has(key))
      checkedRows.value = checkedRows.value.filter(row => !currentKeySet.has(row?.[fields.value]))
      return
    }
    // 单行 check / uncheck：以表格回传的 keys + rows 为准，
    // 这样父级只接 @update:checked-row-keys（不接 @click-row）也能正常勾选
    const nextRows = rows.filter((row): row is R => !!row)
    const keySet = new Set(keys)
    // 跨页选中且本页未加载的行，保留本地已缓存的原始行
    const keptRows = checkedRows.value.filter(row => keySet.has(row?.[fields.value]))
    const keptKeys = new Set(keptRows.map(row => row?.[fields.value]))
    checkedRowKeys.value = [...keys]
    checkedRows.value = [...keptRows, ...nextRows.filter(row => !keptKeys.has(row?.[fields.value])).map(row => toRaw(row))]
  }

  function onNegativeClick() {
    emit('negativeClick')
    showModalFlag.value = false
  }

  function onPositiveClick() {
    emit('positiveClick')
    if (props.multiple) {
      const keys = [...checkedRowKeys.value]
      const rows = keys
        .map(key => checkedRows.value.find(row => row?.[fields.value] === key))
        .filter((row): row is R => !!row)
        .map(row => toRaw(row))
      emit('update:value', keys as V | null, rows)
      emit('updateValue', keys as V | null, rows)
    }
    else {
      const key = checkedRowKeys.value[0] ?? null
      const row = checkedRows.value.find(item => item?.[fields.value] === key)
      emit('update:value', key as V | null, row ? toRaw(row) : null)
      emit('updateValue', key as V | null, row ? toRaw(row) : null)
    }
    showModalFlag.value = false
  }

  /**
   * 清空值
   * 多选回传空数组（与 `number[]` 的 v-model 类型保持一致），单选回传 `null`
   */
  function clearValue() {
    checkedRowKeys.value = []
    checkedRows.value = []
    const empty = (props.multiple ? [] : null) as V | null
    emit('update:value', empty, null)
    emit('updateValue', empty, null)
  }

  /**
   * 数据加载完成后补齐已选行的原始数据
   * 已选但当前页未加载的行无法直接取到 label，把列表组件派发的 `loadedRows` 接到这里即可回填
   * @param rows 刚加载完成的行数据
   * @example
   * ```vue
   * <NDataTablePlus v-bind="slotProps" @loaded-rows="handleLoadedRows" />
   * ```
   */
  function handleLoadedRows(rows: R[]) {
    const keySet = new Set(checkedRowKeys.value)
    const loadedKeySet = new Set(checkedRows.value.map(item => item?.[fields.value]))
    const newRows = rows.filter(row => keySet.has(row?.[fields.value]) && !loadedKeySet.has(row?.[fields.value]))
    checkedRows.value.push(...newRows.map(row => toRaw(row)))
  }

  const checkedRowMap = computed(() => {
    const map = new Map<string | number | undefined, R>()
    for (const row of checkedRows.value)
      map.set(row?.[fields.value], row)
    return map
  })

  const label = computed(() => {
    const { placeholder = '请选择', fallbackLabel, value } = props
    if (Array.isArray(value)) {
      if (value.length === 0)
        return placeholder
      if (typeof fallbackLabel === 'string')
        return fallbackLabel
      return value.map((item) => {
        const row = checkedRowMap.value.get(item)
        return row?.[fields.label] ?? (typeof fallbackLabel === 'function' ? fallbackLabel(item) : item)
      }).join(',')
    }
    if (value !== undefined && value !== null) {
      const row = checkedRowMap.value.get(value)
      return row?.[fields.label] ?? (typeof fallbackLabel === 'function' ? fallbackLabel(value as string | number) : (fallbackLabel ?? value))
    }
    return placeholder
  })

  const showClearButton = computed(() => {
    return !!props.clearable && (Array.isArray(props.value) ? props.value.length > 0 : !!props.value)
  })

  const checkedCount = computed(() => Array.isArray(props.value) ? props.value.length : undefined)

  /**
   * 移除本地的指定选中项（不触发 value 更新）
   * 行被删除后调用，可避免 checkedRows / checkedRowKeys 继续保留已删除数据
   */
  function pruneSelection(keys: (string | number)[]) {
    if (!keys.length)
      return
    const keySet = new Set(keys)
    checkedRowKeys.value = checkedRowKeys.value.filter(key => !keySet.has(key))
    checkedRows.value = checkedRows.value.filter(row => !keySet.has(row?.[fields.value]))
  }

  const expose: PresetPickerExpose<R> = {
    showModalFlag,
    checkedRowKeys,
    checkedRows,
    columns,
    showModal,
    updateCheckedRowKeysEffect,
    clickRowEffect,
    clearValue,
    setCheckedRowKeys: (keys: (string | number)[]) => {
      checkedRowKeys.value = keys
    },
    setCheckedRows: (rows: R[]) => {
      checkedRows.value = rows
    },
    handleLoadedRows,
    pruneSelection,
    runPositiveClick: onPositiveClick,
  }

  const { slotProps } = createExpose(expose)

  return {
    ...expose,
    expose,
    label,
    showClearButton,
    checkedCount,
    onPositiveClick,
    onNegativeClick,
    handleLoadedRows,
    slotProps,
  }
}
