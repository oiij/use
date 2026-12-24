<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { computed, inject, ref } from 'vue'
import { glassPopupListKey } from '../glass-popup/list-context'
import { cName, glassMenuCssr } from './glass-menu.cssr'

defineOptions({ name: 'GlassMenuCheckboxItem' })

const props = withDefaults(defineProps<{
  /** `v-model:value` 绑定值 */
  value?: boolean
  /** 非受控时的初始状态 */
  defaultChecked?: boolean
  /** 出场队列里的位置，从 0 开始 */
  index?: number
  /** 禁用该项 */
  disabled?: boolean
  /** 勾选后保持菜单展开，默认开启 */
  keepOpen?: boolean
}>(), {
  defaultChecked: false,
  disabled: false,
  keepOpen: true,
})

const emit = defineEmits<{
  /** 勾选状态变化后 */
  change: [checked: boolean]
  /** 勾选状态变化后（与 v-model:value 同步） */
  updateValue: [value: boolean]
}>()

defineSlots<{
  /** 条目内容 */
  default?: () => VNodeChild
}>()

useStyle(cName, glassMenuCssr())

const model = defineModel<boolean>('value', { default: undefined as unknown as boolean })
const inner = ref(props.defaultChecked)
const checked = computed(() => model.value ?? inner.value)
const list = inject(glassPopupListKey, null)

function onClick() {
  if (props.disabled)
    return
  const next = !checked.value
  inner.value = next
  model.value = next
  emit('updateValue', next)
  emit('change', next)
  if (!props.keepOpen)
    list?.close?.()
}
</script>

<template>
  <button
    type="button"
    role="menuitemcheckbox"
    class="lg-popup__item lg-menu__row"
    :style="index === undefined ? undefined : { '--glass-i': index }"
    :aria-checked="checked"
    :data-state="checked ? 'checked' : 'unchecked'"
    :disabled="disabled"
    :data-disabled="disabled ? '' : undefined"
    @click="onClick"
  >
    <slot />
    <span class="lg-menu__indicator" aria-hidden="true">
      <svg
        v-if="checked"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.4"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  </button>
</template>
