<!-- eslint-disable no-console -->
<script setup lang='ts'>
import type { FormInst } from 'naive-ui'
import { useNaiveForm } from '@oiij/naive-ui'
import { NButton, NCard, NDynamicInput, NDynamicTags, NFlex, NForm, NFormItem, NInput, NInputNumber, NSwitch } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

const _formValues = ref({
  foo: {
    bar: 'bar',
  },
  bar: 1,
  args: [
    'a',
  ],
  boolean: false,
  argObjs: [{
    key: '1',
    value: '一',
  }],
})

const { validate, validateField, updateCache, dirty, formValues, formProps, resetValidation, onValidated, resetForm, reset, clear, onUpdateValue } = useNaiveForm(useTemplateRef<FormInst>('form-ref'), {
  values: _formValues,
  // 显式开启内部 → 外部回写（values 传入 Ref 时生效）
  syncValues: true,
  rules: {
    foo: {
      bar: {
        required: true,
      },
    },
    bar: {
      required: true,
      type: 'number',
    },
  },
  clearRules: {
    string: null,
    number: null,
    boolean: null,
  },
})
onUpdateValue((values) => {
  console.log(values)
})
onValidated((res) => {
  console.log(res)
})
</script>

<template>
  <NCard>
    <NForm v-bind="formProps" ref="form-ref">
      <NFormItem label="foo.bar" path="foo.bar">
        <NInput v-model:value="formValues.foo.bar" placeholder="输入foo" />
      </NFormItem>
      <NFormItem label="bar" path="bar">
        <NInputNumber v-model:value="_formValues.bar" placeholder="输入bar" />
      </NFormItem>
      <NFormItem label="args" path="args">
        <NDynamicTags v-model:value="formValues.args" />
      </NFormItem>
      <NFormItem label="boolean" path="boolean">
        <NSwitch v-model:value="formValues.boolean" />
      </NFormItem>
      <NFormItem label="argObjs" path="argObjs">
        <NDynamicInput v-model:value="formValues.argObjs" preset="pair" />
      </NFormItem>
      <NFlex>
        <NButton @click="validate">
          验证表单
        </NButton>
        <NButton @click="validateField('foo.bar')">
          验证 foo.bar
        </NButton>
        <NButton @click="resetValidation">
          重置验证
        </NButton>
        <NButton @click="updateCache">
          保存快照
        </NButton>
        <NButton @click="resetForm">
          重置表单
        </NButton>
        <NButton @click="reset">
          重置所有
        </NButton>
        <NButton @click="clear">
          清除表单
        </NButton>
      </NFlex>
      <div>dirty: {{ dirty }}</div>
      <pre>{{ JSON.stringify(formValues, null, 2) }}</pre>
      <pre>{{ JSON.stringify(_formValues, null, 2) }}</pre>
    </NForm>
  </NCard>
</template>

<style scoped lang='less'>

</style>
