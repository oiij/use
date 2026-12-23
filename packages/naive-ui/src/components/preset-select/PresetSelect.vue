<script setup lang='ts' generic="V extends PresetSelectValue, P extends DataObject, D extends DataObject, R extends DataObject">
import type { SelectInst } from 'naive-ui'
import type { DataObject } from '../../composables/use-data-request'
import type { PresetSelectEmits, PresetSelectProps, PresetSelectValue } from './index'
import { useStyle } from '@oiij/css-render'
import { NPagination, NSelect } from 'naive-ui'
import { computed, useSlots, useTemplateRef } from 'vue'
import { cName, presetSelectCssr } from './preset-select.cssr'
import { usePresetSelect } from './use-preset-select'

const props = defineProps<PresetSelectProps<V, P, D, R>>()
const emit = defineEmits<PresetSelectEmits<V, P, D, R>>()
const selectInstRef = useTemplateRef<SelectInst>('select-ref')
const slots = useSlots()

useStyle(cName, presetSelectCssr())

const { options, fallbackOption, handlers, paginationBindings, paginationHandlers, expose, slotProps, loading } = usePresetSelect<V, P, D, R>(props, emit, selectInstRef)

// footer / footer-extra / 分页器都未提供时不渲染底部区域，避免下拉里留一条空白（提供任一则渲染）
const hasAction = computed(() => Boolean(slots.footer || slots['footer-extra'] || props.pagination))

defineExpose(expose)
</script>

<template>
  <NSelect
    ref="select-ref"
    v-bind="props.selectProps"
    remote
    filterable
    :multiple="props.multiple ?? false"
    :disabled="props.disabled"
    :clearable="props.clearable"
    :options="options"
    :value="props.value"
    :fallback-option="fallbackOption"
    :loading="loading"
    @search="handlers.onSearch"
    @update:show="handlers.onUpdateShow"
    @update:value="handlers.onUpdateValue"
  >
    <template #header>
      <slot name="header" v-bind="slotProps" />
    </template>
    <!-- footer 插槽替换整个 action 区域（与 NSelect 原生插槽语义一致）；未传时渲染 footer-extra + 分页器 -->
    <template v-if="hasAction" #action>
      <div v-if="slots.footer" :class="`${cName}__action`">
        <slot name="footer" v-bind="slotProps" />
      </div>
      <div v-else :class="`${cName}__action`">
        <slot name="footer-extra" v-bind="slotProps" />
        <NPagination
          v-if="props.pagination"
          simple
          size="small"
          :class="`${cName}__pagination`"
          :disabled="loading"
          v-bind="paginationBindings"
          @update:page="paginationHandlers.onUpdatePage"
          @update:page-size="paginationHandlers.onUpdatePageSize"
        />
      </div>
    </template>
    <template #empty>
      <slot name="empty" v-bind="slotProps" />
    </template>
    <template #arrow>
      <slot name="arrow" v-bind="slotProps" />
    </template>
  </NSelect>
</template>
