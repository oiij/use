<script setup lang='ts'>
import type { FormInst } from 'naive-ui'
import { useNaiveForm } from '@oiij/naive-ui'
import { NAlert, NButton, NCard, NDynamicInput, NDynamicTags, NFlex, NForm, NFormItem, NInput, NInputNumber, NSwitch, NTag } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

type DemoForm = {
  foo: {
    bar: string
  }
  bar: number | null
  args: string[]
  boolean: boolean
  argObjs: Array<{ key: string, value: string }>
}

const _formValues = ref<DemoForm>({
  foo: { bar: 'bar' },
  bar: 1,
  args: ['a'],
  boolean: false,
  argObjs: [{ key: '1', value: '一' }],
})

const logs = ref<string[]>([])

function log(text: string) {
  logs.value.unshift(`${new Date().toLocaleTimeString('zh-CN')} ${text}`)
  logs.value = logs.value.slice(0, 6)
}

const {
  validate,
  validateField,
  updateCache,
  dirty,
  formValues,
  formProps,
  resetValidation,
  onValidated,
  resetForm,
  reset,
  clear,
  setValue,
  onUpdateValue,
} = useNaiveForm(useTemplateRef<FormInst>('form-ref'), {
  values: _formValues,
  // values 传入 Ref 时生效：内部改动会回写到外部 ref
  syncValues: true,
  rules: {
    foo: {
      bar: [
        { required: true, message: 'foo.bar 必填' },
        { min: 2, max: 10, message: '长度 2-10' },
      ],
    },
    bar: {
      required: true,
      type: 'number',
    },
  },
  // 按类型清空的默认值
  clearRules: {
    string: null,
    number: null,
    boolean: null,
  },
})

onUpdateValue((values) => {
  log(`onUpdateValue → bar=${values.bar}`)
})
onValidated((res) => {
  log(`onValidated → ${typeof res === 'object' ? '通过' : res}`)
})
</script>

<template>
  <NCard title="useNaiveForm">
    <NFlex vertical size="medium">
      <NAlert type="info" :bordered="false">
        formProps 已包含 model 与 rules，直接 v-bind 到 NForm 即可；dirty 无分配计算，字段上百时也不会每次读都深遍历。
      </NAlert>

      <NForm v-bind="formProps" ref="form-ref">
        <NFormItem label="foo.bar" path="foo.bar">
          <NInput v-model:value="formValues.foo.bar" placeholder="嵌套字段，必填 2-10 字" />
        </NFormItem>
        <NFormItem label="bar" path="bar">
          <NInputNumber v-model:value="formValues.bar" placeholder="必填数字" style="width: 200px" />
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

        <NFlex size="small" wrap>
          <NButton type="primary" @click="validate().then(() => log('validate 通过')).catch(() => log('validate 失败'))">
            validate()
          </NButton>
          <NButton @click="validateField('foo.bar').then(() => log('validateField 通过')).catch(() => log('validateField 失败'))">
            validateField('foo.bar')
          </NButton>
          <NButton @click="resetValidation(); log('resetValidation()')">
            resetValidation()
          </NButton>
          <NButton @click="updateCache(); log('updateCache() 存快照')">
            updateCache()
          </NButton>
          <NButton @click="resetForm(); log('resetForm() 回快照')">
            resetForm()
          </NButton>
          <NButton @click="reset(); log('reset() 回快照 + 清校验')">
            reset()
          </NButton>
          <NButton @click="clear(); log('clear() 按 clearRules 清空')">
            clear()
          </NButton>
          <NButton dashed @click="setValue({ bar: 99 }); log('setValue({ bar: 99 })')">
            setValue({ bar: 99 })
          </NButton>
          <NButton dashed @click="setValue({ foo: { bar: 'setValue 写入' } }); log('setValue 嵌套')">
            setValue 嵌套
          </NButton>
        </NFlex>

        <NFlex align="center" size="small">
          <NTag :type="dirty ? 'warning' : 'success'" :bordered="false">
            dirty: {{ dirty }}
          </NTag>
          <span class="demo-naive-form-hint">与快照比较，omitEmpty 后判断，不产生临时对象</span>
        </NFlex>

        <NFlex size="small">
          <pre class="demo-naive-form-code">formValues（内部回写）：
{{ JSON.stringify(formValues, null, 2) }}</pre>
          <pre class="demo-naive-form-code">_formValues（外部 ref）：
          {{ JSON.stringify(_formValues, null, 2) }}</pre>
        </NFlex>

        <pre class="demo-naive-form-code">事件日志：
        {{ logs.join('\n') || '暂无' }}</pre>
      </NForm>
    </NFlex>
  </NCard>
</template>

<style scoped>
.demo-naive-form-hint {
  font-size: 12px;
  opacity: 0.55;
}

.demo-naive-form-code {
  flex: 1;
  padding: 12px;
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>
