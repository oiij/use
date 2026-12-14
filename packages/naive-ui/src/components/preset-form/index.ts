import type { FormItemProps, FormItemRule, FormProps, FormRules, GridItemProps, GridProps } from 'naive-ui'
import type { MaybeRefOrGetter, Ref, VNode } from 'vue'
import type { ComponentExposed } from 'vue-component-type-helpers'
import type { DataObject } from '../../composables/use-data-request'
import type { UseNaiveFormClearRules, UseNaiveFormReturns, UseNaiveFormRules } from '../../composables/use-naive-form'
import type { ClassStyle } from '../_utils/types'
import type { PresetFieldOption, PresetFieldType, PresetFieldValueMap } from '../preset-field/index'
import type PresetForm from './PresetForm.vue'

export type { UseNaiveFormRules } from '../../composables/use-naive-form'

export { default as NPresetForm } from './PresetForm.vue'

/**
 * 预设表单暴露的方法
 * @template V 表单值类型
 */
export type PresetFormExpose<V extends DataObject = DataObject> = UseNaiveFormReturns<V> & {
  /** 折叠区是否展开（可从外部读写） */
  collapsed: Ref<boolean>
}

/**
 * 表单透传属性
 * 已排除受控的 model / rules，避免覆盖表单内部状态
 */
export type PresetFormNativeProps = Omit<FormProps, 'model' | 'rules'> & ClassStyle

/**
 * 表单项透传属性
 * 已排除受控的 label / path / rule，避免覆盖表单项内部绑定
 */
export type PresetFormItemProps = Omit<FormItemProps & GridItemProps, 'label' | 'path' | 'rule'> & ClassStyle

/**
 * 预设表单选项项
 * @template V 表单值类型
 */
export type PresetFormOptionItem<V extends DataObject = DataObject> = PresetFormKeylessOptionItem<V> | {
  [P in keyof V]: PresetFormValueOptionItem<V, P>
}[keyof V]

/** 无值字段类型，不绑定表单值，键名可省略 */
type PresetFormKeylessFieldType = 'button' | 'divider' | 'label'

/** 无值字段选项项，不绑定表单值 */
type PresetFormKeylessOptionItem<V extends DataObject = DataObject> = {
  [K in PresetFormKeylessFieldType]: PresetFormOptionItemBase<V> & PresetFieldOption<K> & {
    /** 输入类型，明确指定后可精确推导 props 中的回调类型 */
    type?: K
    /** 无值字段不绑定表单值，键名可省略 */
    key?: never
    /** 无值字段无空值 */
    emptyValue?: never
    /** 无值字段无清空值 */
    clearValue?: never
  }
}[PresetFormKeylessFieldType]

/** 绑定表单值的选项项，clearValue 类型精确到当前 key 对应的字段 */
type PresetFormValueOptionItem<V extends DataObject, P extends keyof V> = {
  [K in Exclude<keyof PresetFieldType, PresetFormKeylessFieldType>]: PresetFormOptionItemBase<V> & PresetFieldOption<K> & {
    /** 输入类型，明确指定后可精确推导 props 中的回调类型 */
    type?: K
    /** 字段键名 */
    key: P
    /** 字段空值，值为 undefined 时用于 PresetField 展示，不参与表单 clear */
    emptyValue?: PresetFieldValueMap[K]
    /** 表单清空值，仅在 deep clear / resetForm 时用于重置该字段 */
    clearValue?: V[P]
  }
}[Exclude<keyof PresetFieldType, PresetFormKeylessFieldType>]

type PresetFormOptionItemBase<V extends DataObject = DataObject> = {
  /** 标签 */
  label?: MaybeRefOrGetter<string>
  /** 是否必填 */
  required?: MaybeRefOrGetter<boolean>
  /** 是否折叠 */
  collapsed?: MaybeRefOrGetter<boolean>
  /** 跨度 */
  span?: MaybeRefOrGetter<string | number>
  /** 是否隐藏 */
  hidden?: MaybeRefOrGetter<boolean>
  /** 验证规则 */
  rule?: FormRules | FormItemRule | FormItemRule[]
  /** 表单项透传属性，受控字段不可覆盖 */
  itemProps?: PresetFormItemProps
  /** 自定义渲染函数 */
  render?: (params: PresetFormExpose<V> & { overflow: boolean }) => VNode | null
}

/**
 * 预设表单选项
 * @template V 表单值类型
 */
export type PresetFormOptions<V extends DataObject = DataObject> = PresetFormOptionItem<V>[]

/**
 * 预设表单属性
 * @template V 表单值类型
 */
export type PresetFormProps<V extends DataObject = DataObject> = {
  /** 表单选项 */
  options?: PresetFormOptions<V>
  /** 表单值，支持 `v-model:values` */
  values?: V
  /** 是否将内部表单值回写到 values 对象（原地深度同步），默认 false */
  syncValues?: boolean
  /** 验证规则 */
  rules?: UseNaiveFormRules<V>
  /** 清空规则，支持按类型默认值、按字段名指定，或由字段选项的 clearValue 汇总 */
  clearRules?: MaybeRefOrGetter<UseNaiveFormClearRules<V>>
  /** 表单透传属性，受控字段不可覆盖 */
  formProps?: PresetFormNativeProps
  /** 网格属性 */
  gridProps?: GridProps & ClassStyle
}

/**
 * 预设表单实例类型
 */
export type PresetFormInst = ComponentExposed<typeof PresetForm>
