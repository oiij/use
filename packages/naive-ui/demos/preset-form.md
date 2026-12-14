# PresetForm 配置表单

## 功能描述

**PresetForm** 是一个基于 options 配置的动态表单组件，提供了表单生成、字段校验、折叠区（collapsed）、栅格布局、自定义渲染等能力。底层基于 [useNaiveForm] (#usenaiveform-表单) 组合式 API，继承其全部方法与事件，额外暴露 `collapsed` ref 支持外部控制折叠区展开/收起。

## 安装

```bash
pnpm add @oiij/naive-ui
# or
npm install @oiij/naive-ui
# or
yarn add @oiij/naive-ui
```

## 依赖

- `vue`: ^3.0.0
- `naive-ui`: ^2.0.0

## 基本使用

<demo vue="./preset-form.vue" title="PresetForm" />

## API

### `<PresetForm />`

#### Props

| 属性         | 类型                                          | 说明                                                                     |
| ------------ | --------------------------------------------- | ------------------------------------------------------------------------ |
| `values`     | `V`                                           | 表单值，支持 `v-model:values`；外部变化会同步到内部 formValues           |
| `syncValues` | `boolean`                                     | 是否将表单值回写到 `values` 对象（原地深度同步），默认关闭               |
| `options`    | `PresetFormOptions<V>`                        | 表单项配置数组                                                           |
| `rules`      | `UseNaiveFormRules<V>`                        | Naive UI 点路径规则（`FormRules & Partial<Record<keyof V, ...>>`）       |
| `clearRules` | `MaybeRefOrGetter<UseNaiveFormClearRules<V>>` | 清空规则：支持类型默认值与按字段名指定，字段选项的 clearValue 会合并进来 |
| `formProps`  | `PresetFormNativeProps`                       | 透传给 `<n-form>` 的配置；不能覆盖 model / rules                         |
| `gridProps`  | `GridProps & ClassStyle`                      | 透传给 `<n-grid>` 的配置                                                 |

#### Events

| 事件            | 参数         | 说明                                                |
| --------------- | ------------ | --------------------------------------------------- |
| `validated`     | `(value: V)` | 校验成功时触发                                      |
| `update:values` | `(value: V)` | 表单值发生变化时触发，配合 `v-model:values`         |
| `updateValues`  | `(value: V)` | 表单值发生变化时触发（与 `update:values` 同时触发） |

#### Expose（通过 ref 访问，继承自 `UseNaiveFormReturns<V>`）

| 属性/方法             | 类型                                              | 说明                                                                                         |
| --------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `formValues`          | `Ref<V>`                                          | 当前表单值                                                                                   |
| `formRules`           | `Ref<FormRules>`                                  | 当前校验规则                                                                                 |
| `formProps`           | `ComputedRef<FormProps>`                          | useNaiveForm 计算的 NForm 绑定（`{ model, rules }`），与组件 prop `formProps` 同名但含义不同 |
| `formInst`            | `Ref<FormInst \| null>`                           | Naive UI Form 原生实例                                                                       |
| `dirty`               | `ComputedRef<boolean>`                            | 当前值与快照（上次 updateCache / resetForm 前）是否不同                                      |
| `setValue(next)`      | `(next: Partial<V>) => void`                      | 合并设置表单值                                                                               |
| `validate()`          | `() => Promise<{ warnings?: ValidateError[][] }>` | 整体校验（失败 reject），成功后触发 validated 事件                                           |
| `validateField(path)` | `(path: string \| string[]) => Promise<void>`     | 单字段 / 点路径 / 多字段数组校验                                                             |
| `resetForm()`         | `() => void`                                      | 恢复快照值（不清校验态），同时清空折叠区 filters / sorters（见 Demo）                        |
| `resetValidation()`   | `() => void`                                      | 仅恢复 Naive UI 校验态                                                                       |
| `reset()`             | `() => void`                                      | resetValidation + resetForm                                                                  |
| `clear()`             | `() => void`                                      | 按 clearRules 把所有字段清零                                                                 |
| `updateCache()`       | `() => void`                                      | 把当前 formValues 拍为新快照，后续 resetForm() 恢复此快照                                    |
| `onValidated`         | `(cb: (v: V) => void) => () => void`              | 订阅校验成功事件                                                                             |
| `onUpdateValue`       | `(cb: (v: V) => void) => () => void`              | 订阅表单值变化事件                                                                           |
| `collapsed`           | `Ref<boolean>`                                    | **PresetForm 特有**：折叠区是否展开，可从外部读写（`ref.value = true`）                      |

> 注意：Expose 里的 `formProps` 是 useNaiveForm 的计算属性（`{ model, rules }`），与组件 prop `formProps`（透传给 NForm 的配置）同名但含义不同。

#### Slots（作用域 v-bind 为组件内部解包后的纯值）

| 名称     | 作用域 v-bind      | 说明                                         |
| -------- | ------------------ | -------------------------------------------- |
| `header` | 同 Expose 全部字段 | 表单头部（只有用户传入才渲染，空容器不生成） |
| `footer` | 同 Expose 全部字段 | 表单底部操作区（空容器不生成）               |
| 默认     | 同 Expose 全部字段 | 表单项区域                                   |

> `header` / `footer` / 默认 slot 的参数是 PresetForm.vue 内部 `slotProps` 解包后的纯值（`formValues` / `dirty` / `collapsed` 等直接是值，不再是 ref）。而 `render` 的入参仍是 `PresetFormExpose<V> & { overflow: boolean }`（ref 形态），需要用 `.value` 访问。

## PresetFormOptionItem 配置

| 属性         | 类型                                          | 说明                                                                                                              |
| ------------ | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `key`        | `keyof V \| number`                           | 字段键名（支持数字）                                                                                              |
| `label`      | `MaybeRefOrGetter<string>`                    | 标签                                                                                                              |
| `required`   | `MaybeRefOrGetter<boolean>`                   | 是否必填（会被 mergeRule 合入 FormItemRule.required）                                                             |
| `collapsed`  | `MaybeRefOrGetter<boolean>`                   | 是否折叠（为 true 的字段会被移到展开区）                                                                          |
| `span`       | `MaybeRefOrGetter<string \| number>`          | 栅格占位                                                                                                          |
| `hidden`     | `MaybeRefOrGetter<boolean>`                   | 是否隐藏                                                                                                          |
| `rule`       | `FormRules \| FormItemRule \| FormItemRule[]` | 校验规则（和 required 一起传给 mergeRule 合成）                                                                   |
| `itemProps`  | `PresetFormItemProps`                         | 透传给 `<n-form-item>` / `<n-gi>` 的配置；不能覆盖 label / path / rule；`offset` / `suffix` 会被拆出来传给 `n-gi` |
| `render`     | `(params) => VNode \| null`                   | 自定义渲染函数，params 为 `PresetFormExpose<V> & { overflow: boolean }`                                           |
| `emptyValue` | `PresetFieldValueMap[K]`                      | 字段空值：值为 undefined 时用于 NPresetField 展示，不参与表单 clear                                               |
| `clearValue` | `V[key]`                                      | 表单清空值：仅在 clear / resetForm 时用于重置该字段，类型精确到对应 key 的字段类型                                |
| `type`       | `keyof PresetFieldType`                       | 输入类型；明确指定后可精确推导 `props`（含 `onUpdate:value` 回调）的类型                                          |
| _...其余_    | `PresetFieldOption<K>` 展开                   | 透传给 `<n-preset-field>` 的配置（`props` / `slots`），`K` 随 `type` 精准关联                                     |

## 类型定义

```ts
export type PresetFormOptionItem<V extends DataObject = DataObject> = PresetFormKeylessOptionItem<V> | {
  [P in keyof V]: PresetFormValueOptionItem<V, P>
}[keyof V]

/** 无值字段选项项，不绑定表单值 */
type PresetFormKeylessOptionItem<V extends DataObject = DataObject> = {
  [K in 'button' | 'divider' | 'label']: PresetFormOptionItemBase<V> & PresetFieldOption<K> & {
    type?: K
    key?: never
    emptyValue?: never
    clearValue?: never
  }
}['button' | 'divider' | 'label']

/** 绑定表单值的选项项，clearValue 类型精确到当前 key 对应的字段 */
type PresetFormValueOptionItem<V extends DataObject, P extends keyof V> = {
  [K in Exclude<keyof PresetFieldType, 'button' | 'divider' | 'label'>]: PresetFormOptionItemBase<V> & PresetFieldOption<K> & {
    type?: K
    /** 字段键名 */
    key: P
    /** 字段空值，值为 undefined 时用于 PresetField 展示，不参与表单 clear */
    emptyValue?: PresetFieldValueMap[K]
    /** 表单清空值，仅在 deep clear / resetForm 时用于重置该字段 */
    clearValue?: V[P]
  }
}[Exclude<keyof PresetFieldType, 'button' | 'divider' | 'label'>]

type PresetFormOptionItemBase<V extends DataObject = DataObject> = {
  /** 标签 */
  label?: MaybeRefOrGetter<string>
  /** 是否必填（被 mergeRule 合入 rule.required，不直接透传给 NFormItem） */
  required?: MaybeRefOrGetter<boolean>
  /** 是否折叠（为 true 时移到展开区） */
  collapsed?: MaybeRefOrGetter<boolean>
  /** 栅格占位 */
  span?: MaybeRefOrGetter<string | number>
  /** 是否隐藏 */
  hidden?: MaybeRefOrGetter<boolean>
  /** 校验规则 */
  rule?: FormRules | FormItemRule | FormItemRule[]
  /** 表单项属性（受控的 label / path / rule 不可覆盖；offset / suffix 会拆出传给 NGi，其余传给 NFormItem） */
  itemProps?: PresetFormItemProps
  /** 自定义渲染函数 */
  render?: (params: PresetFormExpose<V> & { overflow: boolean }) => VNode | null
}

export type PresetFormOptions<V extends DataObject = DataObject> = PresetFormOptionItem<V>[]

export type PresetFormExpose<V extends DataObject = DataObject> = UseNaiveFormReturns<V> & {
  /** 折叠区是否展开（可从外部读写） */
  collapsed: Ref<boolean>
}

/** 表单透传属性：已排除受控的 model / rules */
export type PresetFormNativeProps = Omit<FormProps, 'model' | 'rules'> & ClassStyle

/** 表单项透传属性：已排除受控的 label / path / rule */
export type PresetFormItemProps = Omit<FormItemProps & GridItemProps, 'label' | 'path' | 'rule'> & ClassStyle

export type PresetFormProps<V extends DataObject = DataObject> = {
  /** 表单选项 */
  options?: PresetFormOptions<V>
  /** 表单值，支持 v-model:values */
  values?: V
  /** 校验规则（支持 keyof V 和点路径） */
  rules?: UseNaiveFormRules<V>
  /** 清空规则（类型默认值 + 按字段名） */
  clearRules?: MaybeRefOrGetter<UseNaiveFormClearRules<V>>
  /** 表单属性（受控的 model / rules 不可覆盖） */
  formProps?: PresetFormNativeProps
  /** 网格属性 */
  gridProps?: GridProps & ClassStyle
}
```

## 内部行为说明

| 行为               | 实现                                                                                                                                       | 说明                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| **collapsed 合并** | 所有 `collapsed: true` 的 option 移到底部展开区，用 `NDivider + NCollapseTransition` 包裹；默认展开（`collapsed` ref 初始 false → 展开态） | 外部 `presetFormRef.value.collapsed = true` 可强制收起                           |
| **itemProps 拆分** | `offset` / `suffix` 提取出来传给 NGi；其余（labelPlacement / labelWidth / showFeedback 等）传给 NFormItem                                  | 用 PresetFormItem 的 itemProps 就能同时控制栅格和表单项                          |
| **required 处理**  | **只**传给 mergeRule 合成 FormItemRule.required，不直接透传给 NFormItem（Naive UI NFormItem 没有 required prop，是个易踩的坑）             | 最终效果：`required: true` → `rule: { required: true }`                          |
| **dirty 计算**     | `computed(() => !isEqual(formValues, cacheValue))`，cacheValue 在初始化和 updateCache 时更新                                               | updateCache 后 dirty 立刻变 false；resetForm 恢复 cacheValue 后 dirty 也变 false |
| **slot 懒渲染**    | header / footer slot 加了 `v-if="$slots.header"`，用户不传 slot 时不渲染空容器                                                             |                                                                                  |

## 使用示例

### 基础用法

```vue
<script setup>
import { NPresetForm } from '@oiij/naive-ui'
import { ref } from 'vue'

const values = ref({
  name: '',
  age: null,
  email: ''
})

const options = [
  { key: 'name', label: '姓名', type: 'input' },
  { key: 'age', label: '年龄', type: 'input-number' },
  { key: 'email', label: '邮箱', type: 'input' }
]

function handleValidated(value) {
  console.log('表单数据:', value)
}
</script>

<template>
  <NPresetForm
    :values="values"
    :options="options"
    @validated="handleValidated"
  />
</template>
```

### 带校验规则 + 折叠区

```vue
<script setup>
import { NPresetForm } from '@oiij/naive-ui'
import { ref } from 'vue'

const values = ref({ name: '', email: '', extra: '' })

const options = [
  { key: 'name', label: '姓名', type: 'input', required: true },
  { key: 'email', label: '邮箱', type: 'input', rule: { type: 'email', message: '请输入正确的邮箱' } },
  // collapsed 字段会被自动移到底部展开区
  { key: 'extra', label: '补充信息', type: 'textarea', collapsed: true },
]

const rules = {
  // 支持点路径（Naive UI 原生能力）
  'profile.bio': { required: false },
}
</script>

<template>
  <NPresetForm :values="values" :options="options" :rules="rules" />
</template>
```

### dirty + 保存快照 + 外部控制折叠

```vue
<script setup>
import { NPresetForm } from '@oiij/naive-ui'
import { NButton } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

const formRef = useTemplateRef('form')

function handleSave() {
  // 把当前值拍为新快照，后续 resetForm() 恢复这个状态
  formRef.value?.updateCache()
}

function handleSubmit() {
  formRef.value?.validate()
    .then(v => console.log('提交:', v))
    .catch(err => console.warn('校验失败'))
}

function handleCollapse() {
  // 外部控制折叠区
  if (formRef.value) {
    formRef.value.collapsed = !formRef.value.collapsed
  }
}
</script>

<template>
  <NPresetForm ref="form" :options="options">
    <template #footer>
      <NButton @click="handleSave">
        保存快照
      </NButton>
      <NButton type="primary" @click="handleSubmit">
        提交
      </NButton>
      <NButton @click="handleCollapse">
        折叠状态: {{ formRef?.collapsed ? '收起' : '展开' }}
      </NButton>
      <span style="margin-left: auto">dirty: {{ formRef?.dirty }}</span>
    </template>
  </NPresetForm>
</template>
```

### 自定义 render + overflow

```vue
<script setup>
import { NPresetForm } from '@oiij/naive-ui'
import { NButton, NSpace } from 'naive-ui'
import { ref } from 'vue'

const values = ref({ name: '' })

const options = [
  { key: 'name', label: '姓名', type: 'input' },
  // overflow 参数在内容溢出时为 true，可用于做省略号等 UI
  {
    label: '提示',
    itemProps: { suffix: true },
    render: ({ overflow }) => {
      return h('span', {}, overflow ? '（溢出）' : '')
    }
  },
]
</script>

<template>
  <NPresetForm :values="values" :options="options" />
</template>
```

### 字段值联动（透传 onUpdate:value）

`options.props` 中的 `onUpdate:value` / `onUpdateValue` 会与字段内部更新回调合并触发；其返回值（非 `undefined`）会作为字段 `update:value` 的值，可用于联动其他字段或做值转换（两者同时存在时 `onUpdate:value` 优先）。

> 指定 `type` 后 `val` 会精确推断为该字段的值类型（如 `select` → `string | number | Array<string | number> | null`），仍需按需收窄后再赋给具体字段。

```vue
<script setup>
import { NPresetForm } from '@oiij/naive-ui'
import { ref } from 'vue'

const plans = [
  { label: '基础版 - 100 元/年', value: 'basic', price: 100 },
  { label: '专业版 - 300 元/年', value: 'pro', price: 300 },
]

const values = ref({ plan: null, price: 0, code: '' })

const options = [
  {
    key: 'plan',
    label: '套餐',
    type: 'select',
    props: {
      'options': plans.map(({ label, value }) => ({ label, value })),
      'onUpdate:value': (val) => {
        // 返回值会作为字段 update:value 的值；同步外部 values 以联动其它字段
        const plan = typeof val === 'string' ? val : null
        values.value.plan = plan
        values.value.price = plans.find(p => p.value === plan)?.price ?? 0
        return plan
      },
    },
  },
  {
    key: 'price',
    label: '价格',
    type: 'input-number',
    props: { disabled: true },
  },
  {
    key: 'code',
    label: '编码',
    type: 'input',
    props: {
      // 返回值会回写到字段值：自动去除首尾空格并转为大写
      'onUpdate:value': (val) => {
        const next = typeof val === 'string' ? val.trim().toUpperCase() : ''
        values.value.code = next
        return next
      },
    },
  },
]
</script>

<template>
  <NPresetForm :values="values" :options="options" />
</template>
```

### 双向绑定与 update 事件

受控值为 `values`，更新事件为 `update:values`，配合 `v-model:values` 即可双向绑定；`updateValues` 与 `update:values` 同时触发，保留给需要具名监听（`@update-values`）的场景。

也可以只传 `:values` 并开启 `sync-values`：内部修改会原地回写到 `values` 对象，保持外部引用不变。

> `values` 需要是响应式对象（`ref` / `reactive`），否则数据会更新但视图不会响应。

```vue
<script setup>
import { NPresetForm } from '@oiij/naive-ui'
import { ref } from 'vue'

const values = ref({ name: '', age: 18 })

const options = [
  { key: 'name', label: '姓名', type: 'input' },
  { key: 'age', label: '年龄', type: 'input-number' },
]
</script>

<template>
  <NPresetForm
    v-model:values="values"
    :options="options"
    @update:values="(v) => console.log('表单值变化', v)"
  />
</template>
```
