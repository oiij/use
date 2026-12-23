<script setup lang='ts' generic=" V extends DataObject">
import type { FormInst, FormRules } from 'naive-ui'
import type { DataObject } from '../../composables/use-data-request'
import type { UseNaiveFormClearRules } from '../../composables/use-naive-form'
import type { PresetFormExpose, PresetFormProps } from './index'
import { NForm, NFormItem, NGi, NGrid } from 'naive-ui'
import { computed, toValue, useTemplateRef } from 'vue'
import { useNaiveForm } from '../../composables/use-naive-form'
import { createExpose } from '../_utils/expose'
import { NPresetField } from '../preset-field/index'
import { mergeRule } from './_utils'
import { usePresetFormOptions } from './use-preset-form-options'

const { options, values, rules, clearRules, syncValues, formProps, gridProps } = defineProps<PresetFormProps<V>>()
const emit = defineEmits<{
  (e: 'validated', val: V): void
  (e: 'update:values', val: V): void
  (e: 'updateValues', val: V): void
}>()

const mergedClearRules = computed<UseNaiveFormClearRules<V>>(() => {
  const rules = { ...toValue(clearRules) } as Record<string, unknown>
  for (const option of options ?? []) {
    if (typeof option.key === 'string' && option.clearValue !== undefined)
      rules[option.key] = option.clearValue
  }
  return rules as UseNaiveFormClearRules<V>
})

const _values = computed<V>({
  get: () => values as V,
  // props 只读，回写由 useNaiveForm 对 values 对象原地深度同步完成
  set: () => {},
})

const { formValues, formRules, formInst, formProps: _formProps, dirty, setValue, validate, validateField, updateCache, resetValidation, resetForm, reset, clear, onValidated, onUpdateValue } = useNaiveForm(useTemplateRef<FormInst>('form-ref'), {
  values: _values,
  rules,
  clearRules: mergedClearRules,
  syncValues,
})
onValidated((value) => {
  emit('validated', value)
})
onUpdateValue((value) => {
  emit('update:values', value)
  emit('updateValues', value)
})

const { renderProps } = usePresetFormOptions<V>(() => options)

const expose: PresetFormExpose<V> = {
  // 状态
  formInst,
  formValues,
  formRules,
  formProps: _formProps,
  dirty,
  // 方法
  setValue,
  validate,
  validateField,
  updateCache,
  resetValidation,
  resetForm,
  reset,
  clear,
  // 事件
  onValidated,
  onUpdateValue,
}

const { slotProps } = createExpose(expose)

function createRenderArgs(overflow: any) {
  return { ...expose, overflow }
}

function onPresetFieldUpdate(val: any, key?: keyof V) {
  // key 为 0 / '' 的字段也是合法字段名，必须用 != null 判断，不能用真值判断
  if (key !== undefined && key !== null) {
    setValue({ [key]: val } as V)
  }
}

defineExpose(expose)
</script>

<template>
  <NForm ref="form-ref" v-bind="formProps" :model="formValues" :rules="formRules as FormRules">
    <slot v-if="$slots.header" name="header" v-bind="slotProps" />
    <slot v-bind="slotProps">
      <NGrid v-bind="gridProps">
        <NGi
          v-for="({ span, offset, suffix, label, key, rule, itemProps, render, inputOption, rawKey, optionIndex, required, type, emptyValue }) in renderProps"
          :key="rawKey == null ? `preset-option-${optionIndex}` : String(rawKey)"
          :span="span"
          v-bind="{ offset, suffix }"
        >
          <template #default="{ overflow }">
            <NFormItem
              v-bind="itemProps"
              :label="label"
              :path="key"
              :rule="mergeRule({ key, label, required, rule })"
            >
              <component :is="render(createRenderArgs(overflow))" v-if="render" />
              <NPresetField v-else :type="type" :empty-value="emptyValue" :options="inputOption" :value="rawKey === undefined || rawKey === null ? undefined : formValues[rawKey as keyof V]" @update:value="(val?: unknown) => onPresetFieldUpdate(val, rawKey as keyof V)" />
            </NFormItem>
          </template>
        </NGi>
      </NGrid>
    </slot>
    <slot v-if="$slots.footer" name="footer" v-bind="slotProps" />
  </NForm>
</template>
