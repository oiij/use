<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { GlassTempo } from '../../engine/engine'
import type { GlassPopupSide } from '../glass-popup/popup-position'
import type { GlassSelectOption } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, ref, useId } from 'vue'
import GlassPopup from '../glass-popup/GlassPopup.vue'
import { cName, glassSelectCssr } from './glass-select.cssr'

defineOptions({ name: 'GlassSelect' })

const props = withDefaults(defineProps<{
  /** 选项列表 */
  options: GlassSelectOption[]
  /** 字段标签 */
  label?: string
  /** 未选中时显示的文字 */
  placeholder?: string
  /** 非受控时的初始值 */
  defaultValue?: string | null
  /** 禁用整个选择器 */
  disabled?: boolean
  /** 选中值随表单以该名字提交 */
  name?: string
  /** 列表相对触发器的方位，默认 `bottom` */
  placement?: GlassPopupSide
  /** 列表与触发器的间距（px），默认 12 */
  sideOffset?: number
  /** 局部快慢，不传时跟随页面 */
  tempo?: GlassTempo
  /** 列表容器的附加类名 */
  contentClass?: string
}>(), {
  placeholder: '',
  defaultValue: null,
  placement: 'bottom',
  sideOffset: 12,
})

const emit = defineEmits<{
  /** 选中值变化后 */
  change: [value: string | null]
  /** 选中值变化后（与 v-model:value 同步） */
  updateValue: [value: string | null]
}>()

const model = defineModel<string | null>('value')
const inner = ref<string | null>(props.defaultValue)
const current = computed<string | null>(() => model.value === undefined ? inner.value : model.value)
const selected = computed(() => props.options.find(option => option.value === current.value) ?? null)

const open = ref(false)
const labelId = useId()
const listEl = ref<HTMLElement | null>(null)
const activeIndex = ref(0)
let typed = ''
let typedAt = 0

function optionEls(): HTMLButtonElement[] {
  const list = listEl.value?.querySelectorAll<HTMLButtonElement>('[role=option]')
  return [...(list ?? [])]
}

function firstEnabled(): number {
  const index = props.options.findIndex(option => !option.disabled)
  return index < 0 ? 0 : index
}

function setActive(index: number) {
  const count = props.options.length
  if (!count)
    return
  activeIndex.value = ((index % count) + count) % count
}

function focusActive() {
  optionEls()[activeIndex.value]?.focus()
}

function setList(el: Element | ComponentPublicInstance | null) {
  listEl.value = el as HTMLElement | null
  if (!el)
    return
  const index = props.options.findIndex(option => option.value === current.value && !option.disabled)
  setActive(index < 0 ? firstEnabled() : index)
  focusActive()
}

function move(step: number) {
  const count = props.options.length
  if (!count)
    return
  let index = activeIndex.value
  for (let n = 0; n < count; n++) {
    index = (index + step + count) % count
    if (!props.options[index]?.disabled) {
      setActive(index)
      focusActive()
      return
    }
  }
}

function typeahead(event: KeyboardEvent) {
  const now = performance.now()
  if (now - typedAt > 600)
    typed = ''
  typedAt = now
  typed += event.key.toLowerCase()
  const count = props.options.length
  for (let n = 1; n <= count; n++) {
    const index = (activeIndex.value + n) % count
    const option = props.options[index]
    if (!option || option.disabled || !option.label.toLowerCase().startsWith(typed))
      continue
    setActive(index)
    focusActive()
    return
  }
}

function onListKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    move(1)
  }
  else if (event.key === 'ArrowUp') {
    event.preventDefault()
    move(-1)
  }
  else if (event.key === 'Home') {
    event.preventDefault()
    setActive(0)
    focusActive()
  }
  else if (event.key === 'End') {
    event.preventDefault()
    setActive(props.options.length - 1)
    focusActive()
  }
  else if (event.key === 'Tab') {
    open.value = false
  }
  else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
    typeahead(event)
  }
}

function onListFocusIn(event: FocusEvent) {
  const index = optionEls().indexOf(event.target as HTMLButtonElement)
  if (index >= 0)
    activeIndex.value = index
}

function pick(option: GlassSelectOption, close: () => void) {
  if (option.disabled)
    return
  inner.value = option.value
  model.value = option.value
  emit('updateValue', option.value)
  emit('change', option.value)
  close()
}

useStyle(cName, glassSelectCssr())
</script>

<template>
  <div class="lg-select">
    <span v-if="label" :id="labelId" class="lg-select__label">{{ label }}</span>

    <GlassPopup
      v-model:open="open"
      class="lg-select__anchor"
      opening="stretch"
      match-width
      haspopup="listbox"
      :placement="placement"
      :side-offset="sideOffset"
      :tempo="tempo"
      :disabled="disabled"
      :content-class="contentClass"
    >
      <template #trigger="{ attrs }">
        <button
          v-bind="attrs"
          type="button"
          class="lg-select__trigger"
          :aria-labelledby="label ? labelId : undefined"
        >
          <span
            class="lg-select__value"
            :class="{ 'lg-select__value--placeholder': !selected }"
          >{{ selected?.label ?? placeholder }}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="lg-select__chevron"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </template>

      <template #content="{ close }">
        <div
          :ref="setList"
          role="listbox"
          tabindex="-1"
          class="lg-select__list"
          :aria-labelledby="label ? labelId : undefined"
          @keydown="onListKeydown"
          @focusin="onListFocusIn"
        >
          <button
            v-for="(option, index) in options"
            :key="option.value"
            type="button"
            role="option"
            tabindex="-1"
            class="lg-popup__item lg-select__option"
            :aria-selected="option.value === current"
            :data-highlighted="activeIndex === index ? '' : undefined"
            :disabled="option.disabled"
            :data-disabled="option.disabled ? '' : undefined"
            :style="{ '--glass-i': index }"
            @click="pick(option, close)"
          >
            <span>{{ option.label }}</span>
            <svg
              v-if="option.value === current"
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="lg-select__check"
            >
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </button>
        </div>
      </template>
    </GlassPopup>

    <input v-if="name" type="hidden" :name="name" :value="current ?? ''">
  </div>
</template>
