<script setup lang='ts' generic="V extends PresetPickerValue, R extends DataObject">
import type { ButtonProps } from 'naive-ui'
import type { DataObject } from '../../composables/use-data-request'
import type { PresetPickerEmits, PresetPickerProps, PresetPickerValue } from './index'
import { useStyle } from '@oiij/css-render'
import { NBadge, NButton, NButtonGroup, NModal, NTooltip } from 'naive-ui'
import { computed, useSlots } from 'vue'
import MageMultiplyCircleFill from '../icons/MageMultiplyCircleFill.vue'
import { cName, modalClass, presetPickerCssr } from './preset-picker.cssr'
import { usePresetPicker } from './use-preset-picker'

const props = defineProps<PresetPickerProps<V, R>>()
const emit = defineEmits<PresetPickerEmits<V, R>>()

useStyle(cName, presetPickerCssr())

const { label, showClearButton, checkedCount, showModalFlag, showModal, clearValue, onPositiveClick, onNegativeClick, expose, slotProps } = usePresetPicker<V, R>(props, emit)

// 多选且有选中项时按钮固定文案，清空后要回落到 placeholder，不能显示「已选择」配 0 徽标
const hasCheckedValue = computed(() => Array.isArray(props.value) && props.value.length > 0)

const slots = useSlots()

/**
 * 弹窗底部「取消 / 确认」的文案与按钮配置
 * 统一从 `modalProps` 取，避免出现两份文案来源（NModal 自带的 positive-text 在 action 插槽覆盖后不生效）
 */
const actionBindings = computed(() => {
  const modalProps = props.modalProps as {
    positiveText?: string
    negativeText?: string
    positiveButtonProps?: ButtonProps
    negativeButtonProps?: ButtonProps
  } | undefined
  return {
    positiveText: modalProps?.positiveText ?? '确认',
    negativeText: modalProps?.negativeText ?? '取消',
    positiveButtonProps: modalProps?.positiveButtonProps,
    negativeButtonProps: modalProps?.negativeButtonProps,
  }
})

defineExpose(expose)
</script>

<template>
  <NBadge :value="checkedCount" v-bind="props.badgeProps" :class="cName">
    <NButtonGroup>
      <NTooltip :disabled="!(props.tooltip ?? true) || !Array.isArray(props.value)" :trigger="Array.isArray(props.value) ? 'hover' : 'manual'">
        <template #trigger>
          <NButton v-bind="props.buttonProps" :type="props.type" :disabled="props.disabled" @click="showModal">
            <template #icon>
              <slot name="button-icon" />
            </template>
            <slot name="button">
              <span>{{ hasCheckedValue ? '已选择' : label }}</span>
            </slot>
          </NButton>
        </template>
        <div>{{ Array.isArray(props.value) ? label : '' }}</div>
      </NTooltip>
      <slot name="clear-button">
        <NButton v-if="showClearButton" v-bind="props.clearButtonProps" circle :type="props.type" @click.stop="clearValue">
          <template #icon>
            <slot name="clear-icon">
              <MageMultiplyCircleFill />
            </slot>
          </template>
        </NButton>
      </slot>
      <NModal
        v-model:show="showModalFlag"
        :class="modalClass"
        preset="dialog"
        v-bind="props.modalProps"
        :title="props.placeholder ?? '请选择'"
      >
        <slot v-bind="slotProps" />
        <!--
          modal-action 替换整个底部操作区（语义与 PresetSelect 的 #footer 一致）；
          未传时渲染 modal-action-extra + 取消 / 确认，避免加了自定义按钮就丢掉确认入口
        -->
        <template #action>
          <slot v-if="slots['modal-action']" name="modal-action" v-bind="slotProps" />
          <template v-else>
            <span :class="`${cName}__modal-action-extra`">
              <slot name="modal-action-extra" v-bind="slotProps" />
            </span>
            <NButton v-bind="actionBindings.negativeButtonProps" @click="onNegativeClick">
              {{ actionBindings.negativeText }}
            </NButton>
            <NButton type="primary" v-bind="actionBindings.positiveButtonProps" @click="onPositiveClick">
              {{ actionBindings.positiveText }}
            </NButton>
          </template>
        </template>
        <template #header>
          <slot name="modal-header" />
        </template>
        <template #icon>
          <slot name="modal-icon" />
        </template>
        <template #close>
          <slot name="modal-close" />
        </template>
      </NModal>
    </NButtonGroup>
  </NBadge>
</template>
