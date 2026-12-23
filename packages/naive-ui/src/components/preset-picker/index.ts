import type { BadgeProps, ButtonProps, DataTableColumns, ModalProps } from 'naive-ui'
import type { TableSelectionColumn } from 'naive-ui/es/data-table/src/interface'
import type { Ref } from 'vue'
import type { ComponentExposed } from 'vue-component-type-helpers'
import type { DataObject } from '../../composables/use-data-request'
import type { ClassStyle, PresetValue } from '../_utils/types'
import type PresetPicker from './PresetPicker.vue'

export { default as NPresetPicker } from './PresetPicker.vue'

/**
 * 预设选择器值类型
 */
export type PresetPickerValue = PresetValue

/**
 * 预设选择器暴露的方法
 * @template R 列表项类型
 */
export type PresetPickerExpose<R extends DataObject = DataObject> = {
  /** 显示模态框标志 */
  showModalFlag: Ref<boolean, boolean>
  /** 选中行键 */
  checkedRowKeys: Ref<(string | number)[], (string | number)[]>
  /** 选中行数据 */
  checkedRows: Ref<R[], R[]>
  /** 表格列配置 */
  columns: DataTableColumns<any>
  /** 显示模态框 */
  showModal: () => void
  /** 更新选中行键效果 */
  updateCheckedRowKeysEffect: (keys: (string | number)[], rows: (R | undefined)[], meta: { row: R | undefined, action: 'check' | 'uncheck' | 'checkAll' | 'uncheckAll' }, currentData: R[]) => void
  /** 点击行效果（自动跳过复选框 / 单选列，避免与选择事件互相抵消） */
  clickRowEffect: (row: R, index?: number, event?: MouseEvent) => void
  /** 清空值 */
  clearValue: () => void
  /** 数据加载完成后补齐已选行原始数据（接到列表组件的 `loaded-rows` 事件） */
  handleLoadedRows: (rows: R[]) => void
  /** 设置选中行键 */
  setCheckedRowKeys: (keys: (string | number)[]) => void
  /** 设置选中行数据 */
  setCheckedRows: (rows: R[]) => void
  /** 移除本地指定选中项（不触发 value 更新），行被删除后调用 */
  pruneSelection: (keys: (string | number)[]) => void
  /** 运行确认点击事件 */
  runPositiveClick: () => void
}

/**
 * 预设选择器属性
 * @template V 值类型
 * @template R 列表项类型
 */
export type PresetPickerProps<V extends PresetPickerValue, R extends DataObject = DataObject> = {
  /**
   * 值，`null` 表示未选择 / 已清空
   * 单选为 `string | number`，多选为数组，与 `v-model:value` 的初始 `null` 直接兼容
   */
  value?: V | null
  /** 回退标签 */
  fallbackLabel?: string | ((val: string | number) => string)
  /** 是否多选 */
  multiple?: boolean
  /** 是否禁用 */
  disabled?: boolean
  /** 是否可清空 */
  clearable?: boolean
  /** 是否显示提示 */
  tooltip?: boolean
  /** 占位符 */
  placeholder?: string
  /** 按钮类型 */
  type?: ButtonProps['type']
  /** 表格列配置 */
  columns?: DataTableColumns<R>
  /** 选择列选项 */
  selectionOptions?: TableSelectionColumn
  /** 字段映射 */
  fields?: { label?: string, value?: string }
  /** 按钮属性 */
  buttonProps?: ButtonProps & ClassStyle
  /** 清空按钮属性 */
  clearButtonProps?: ButtonProps & ClassStyle
  /** 徽标属性 */
  badgeProps?: BadgeProps & ClassStyle
  /** 模态框属性 */
  modalProps?: ModalProps & ClassStyle
}

/**
 * 预设选择器事件
 * @template V 值类型
 * @template R 列表项类型
 */
export type PresetPickerEmits<V extends PresetPickerValue, R extends DataObject = DataObject> = {
  /** 更新值事件，多选时 raw 仅包含已加载到的行，数量可能少于 keys */
  (e: 'update:value', val: V | null, raw: R | R[] | null): void
  /** 更新值事件（与 update:value 同时触发） */
  (e: 'updateValue', val: V | null, raw: R | R[] | null): void
  /** 点击取消按钮事件 */
  (e: 'negativeClick'): void
  /** 点击确认按钮事件 */
  (e: 'positiveClick'): void
}

/**
 * 预设选择器实例类型
 */
export type PresetPickerInst = ComponentExposed<typeof PresetPicker>
