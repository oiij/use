import type { AutoCompleteDefaultSlotProps, AutoCompleteProps, ButtonProps, CheckboxGroupProps, CheckboxProps, ColorPickerProps, DatePickerProps, DividerProps, DynamicTagsOption, DynamicTagsProps, InputGroupLabelProps, InputNumberProps, InputProps, MentionProps, RadioGroupProps, RadioProps, RateProps, SelectProps, SliderProps, SwitchProps, TimePickerProps } from 'naive-ui'
import type { VNode, VNodeArrayChildren } from 'vue'
import type { ClassStyle } from '../_utils/types'
import type { SearchInputProps } from '../search-input/index'

export { default as NPresetField } from './PresetField.vue'

type RawChildren = string | number | boolean | VNode | VNodeArrayChildren | (() => any)

/**
 * 预设字段类型
 */
export type PresetFieldType = {
  /** 按钮 */
  'button': {
    /** 属性 */
    props?: ButtonProps & { content?: RawChildren }
    /** 插槽 */
    slots?: {
      default?: () => RawChildren
      icon?: () => RawChildren
    }
  }
  /** 自动填充 */
  'auto-complete': {
    props?: AutoCompleteProps
    slots?: {
      default?: (info: AutoCompleteDefaultSlotProps) => RawChildren
      empty?: () => RawChildren
      prefix?: () => RawChildren
      suffix?: () => RawChildren
    }
  }
  /** 颜色选择器 */
  'color-picker': {
    props?: ColorPickerProps
    slots?: {
      label?: (color: string | null) => RawChildren
      action?: () => RawChildren
    }
  }
  /** 复选框 */
  'checkbox': {
    props?: CheckboxGroupProps & { options?: CheckboxProps[] }
    slots?: {
      default?: () => RawChildren
    }
  }
  /** 分割线 */
  'divider': {
    props?: DividerProps & { content?: RawChildren }
    slots?: {
      default?: () => RawChildren
    }
  }
  /** 日期选择器 */
  'date-picker': {
    props?: DatePickerProps
    slots?: undefined
  }
  /** 动态标签 */
  'dynamic-tags': {
    props?: DynamicTagsProps
    slots?: {
      input?: (info: { submit: (value: any) => void, deactivate: () => void }) => RawChildren
      trigger?: (info: { activate: () => void, disabled: boolean }) => RawChildren
    }
  }
  /** 输入框 */
  'input': {
    props?: InputProps
    slots?: {
      clearIcon?: () => RawChildren
      count?: (props: { value: string }) => RawChildren
      passwordInvisibleIcon?: () => RawChildren
      passwordVisibleIcon?: () => RawChildren
      prefix?: () => RawChildren
      separator?: () => RawChildren
      suffix?: () => RawChildren
    }
  }
  /** 数字输入框 */
  'input-number': {
    props?: InputNumberProps
    slots?: {
      addIcon?: () => RawChildren
      minusIcon?: () => RawChildren
      prefix?: () => RawChildren
      suffix?: () => RawChildren
    }
  }
  /** 提及 */
  'mention': {
    props?: MentionProps
    slots?: {
      default?: () => RawChildren
      empty?: () => RawChildren
    }
  }
  /** 搜索框 */
  'search': {
    props?: SearchInputProps
    slots?: {
      prefix?: () => RawChildren
      prefixIcon?: () => RawChildren
      button?: (props: { value: string, loading: boolean }) => RawChildren
      buttonIcon?: () => RawChildren
    }
  }
  /** 单选框 */
  'radio': {
    props?: RadioGroupProps & { options?: RadioProps[] }
    slots?: {
      default?: () => RawChildren
    }
  }
  /** 评分 */
  'rate': {
    props?: RateProps
    slots?: {
      default?: (info: { index: number }) => RawChildren
    }
  }
  /** 选择器 */
  'select': {
    props?: SelectProps
    slots?: {
      header?: () => RawChildren
      action?: () => RawChildren
      empty?: () => RawChildren
      arrow?: () => RawChildren
    }
  }
  /** 滑块 */
  'slider': {
    props?: SliderProps
    slots?: {
      thumb?: () => RawChildren
    }
  }
  /** 开关 */
  'switch': {
    props?: SwitchProps
    slots?: {
      checked?: () => RawChildren
      checkedIcon?: () => RawChildren
      icon?: () => RawChildren
      unchecked?: () => RawChildren
      uncheckedIcon?: () => RawChildren
    }
  }
  /** 时间选择器 */
  'time-picker': {
    props?: TimePickerProps
    slots?: {
      icon?: () => RawChildren
    }
  }
  /** 文字标签 */
  'label': {
    props?: InputGroupLabelProps & { content?: RawChildren }
    slots?: {
      default?: () => RawChildren
    }
  }
}

/**
 * 预设字段值类型映射
 * 描述每种输入类型对应的 value 类型，用于让 value 与 type 自动关联
 */
export type PresetFieldValueMap = {
  /** 按钮，无值 */
  'button': never
  /** 自动填充值 */
  'auto-complete': string | null
  /** 颜色选择器值 */
  'color-picker': string | null
  /** 复选框值 */
  'checkbox': Array<string | number> | null
  /** 分割线，无值 */
  'divider': never
  /** 日期选择器值：单日期时间戳或范围元组 */
  'date-picker': number | [number, number] | null
  /** 动态标签值 */
  'dynamic-tags': Array<string | DynamicTagsOption>
  /** 输入框值 */
  'input': string | null
  /** 数字输入框值 */
  'input-number': number | null
  /** 提及值 */
  'mention': string | null
  /** 搜索框值 */
  'search': string | null
  /** 单选框值 */
  'radio': string | number | boolean | null
  /** 评分值 */
  'rate': number
  /** 选择器值 */
  'select': string | number | Array<string | number> | null
  /** 滑块值 */
  'slider': number | number[]
  /** 开关值 */
  'switch': boolean
  /** 时间选择器值 */
  'time-picker': number | null
  /** 文字标签，无值 */
  'label': never
}

type DistributiveOmit<T, K extends PropertyKey> = T extends any ? Omit<T, K> : never

type MaybeArray<T> = T | T[]

/** 透传更新回调，value / 返回值类型随字段类型精确关联 */

/**
 * 透传更新回调，返回值（非 undefined）会作为字段 update:value 的值
 * 透传更新回调，返回值（非 undefined）会作为字段 update:value 的值
 */
type PresetFieldUpdateProps<K extends keyof PresetFieldType> = {
  /** naive-ui 风格回调，优先于 onUpdateValue */
  'onUpdate:value'?: MaybeArray<(value: PresetFieldValueMap[K], ...args: any[]) => PresetFieldValueMap[K] | void>
  /** 驼峰兼容回调，onUpdate:value 优先 */
  'onUpdateValue'?: MaybeArray<(value: PresetFieldValueMap[K], ...args: any[]) => PresetFieldValueMap[K] | void>
}

/**
 * 预设字段选项配置
 * @template K 预设字段类型
 */
export type PresetFieldOption<K extends keyof PresetFieldType = keyof PresetFieldType> = {
  /** 透传属性，value 受控不可透传；onUpdate:value / onUpdateValue 与内部更新回调合并触发，其返回值（非 undefined）会作为字段 update:value 的值，同时存在时 onUpdate:value 优先，默认 undefined */
  props?: K extends keyof PresetFieldType
    ? DistributiveOmit<NonNullable<PresetFieldType[K]['props']>, 'value' | 'onUpdate:value' | 'onUpdateValue'> & ClassStyle & PresetFieldUpdateProps<K>
    : never
  /** 插槽，默认 undefined */
  slots?: PresetFieldType[K]['slots']
}

/**
 * 预设字段选项
 */
export type PresetFieldOptions = {
  [K in keyof PresetFieldType]: PresetFieldOption<K>
}[keyof PresetFieldType]

/**
 * 预设字段属性
 * @template K 预设字段类型，value 类型会随 type 自动关联
 */
export type PresetFieldProps<K extends keyof PresetFieldType = keyof PresetFieldType> = {
  /** 输入类型 */
  type?: K
  /** 值，类型由 type 决定 */
  value?: PresetFieldValueMap[K]
  /** 值为 undefined 时使用的空值，优先于该类型的内置空值 */
  emptyValue?: PresetFieldValueMap[K]
  /** 选项 */
  options?: PresetFieldOption<K>
}
