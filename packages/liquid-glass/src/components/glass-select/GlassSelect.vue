<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { GlassTempo } from '../../engine/engine'
import type { GlassPopupSide } from '../glass-popup/popup-position'
import type { GlassSelectOption } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, nextTick, ref, useId, watch } from 'vue'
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
  /**
   * 传了就有一层可搜索：列表顶部出现一个输入框，边打字边按 `label` 收窄选项。
   * 这段文字同时是它的 placeholder 与无障碍名称（如 `'搜索城市'`）。长列表才需要。
   */
  search?: string
  /** 搜索没有命中时显示的文案，默认「无匹配项」。 */
  empty?: string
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
const listId = useId()
const listEl = ref<HTMLElement | null>(null)
const searchEl = ref<HTMLInputElement | null>(null)
const activeIndex = ref(0)
let typed = ''
let typedAt = 0

/** 搜索词，只在 `search` 打开时有用；每次打开清空。 */
const query = ref('')
/** 列表里此刻真正显示的选项：没搜索就是全部。下面所有按下标走的地方都用它。 */
const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q)
    return props.options
  return props.options.filter(option => option.label.toLowerCase().includes(q))
})

function optionEls(): HTMLButtonElement[] {
  const list = listEl.value?.querySelectorAll<HTMLButtonElement>('[role=option]')
  return [...(list ?? [])]
}

function firstEnabled(): number {
  const index = shown.value.findIndex(option => !option.disabled)
  return index < 0 ? 0 : index
}

function setActive(index: number) {
  const count = shown.value.length
  if (!count)
    return
  activeIndex.value = ((index % count) + count) % count
}

function focusActive() {
  optionEls()[activeIndex.value]?.focus()
}

function setList(el: Element | ComponentPublicInstance | null) {
  const next = (el as HTMLElement | null) ?? null
  // 函数 ref 每次 patch 都会回调，元素没换就别重置高亮：否则键盘移动一步、
  // 组件一重渲染，高亮就被打回当前选中项，方向键看起来像失灵。
  if (next === listEl.value)
    return
  listEl.value = next
  if (!next)
    return
  const index = shown.value.findIndex(option => option.value === current.value && !option.disabled)
  setActive(index < 0 ? firstEnabled() : index)
  // 有搜索框时焦点归搜索框（打开就想打字），不把焦点抢到选项上。
  if (!props.search)
    focusActive()
}

function move(step: number) {
  const count = shown.value.length
  if (!count)
    return
  let index = activeIndex.value
  for (let n = 0; n < count; n++) {
    index = (index + step + count) % count
    if (!shown.value[index]?.disabled) {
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
  const count = shown.value.length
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
    setActive(shown.value.length - 1)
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

/** 搜索框里按回车：选中当前高亮的那条（组合框惯例）。 */
function pickActive(close: () => void) {
  const option = shown.value[activeIndex.value]
  if (option)
    pick(option, close)
}

// 每次打开都从干净的搜索开始，并把焦点交给搜索框（有的话）。
watch(open, (isOpen) => {
  if (!isOpen)
    return
  query.value = ''
  if (props.search)
    nextTick(() => searchEl.value?.focus())
})

// 搜索词一变，候选集合就换了，高亮退回第一条（否则可能停在一个不存在的下标上）。
watch(query, () => {
  activeIndex.value = 0
})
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
          v-if="search"
          class="lg-select__search"
          data-glass-item
          :style="{ '--glass-i': 0 }"
        >
          <input
            ref="searchEl"
            v-model="query"
            type="search"
            class="lg-select__search-input"
            autocomplete="off"
            spellcheck="false"
            :placeholder="search"
            :aria-label="search"
            :aria-controls="listId"
            role="combobox"
            aria-autocomplete="list"
            :aria-expanded="true"
            @keydown.down.prevent="focusActive"
            @keydown.up.prevent="focusActive"
            @keydown.enter.prevent="pickActive(close)"
          >
        </div>
        <div
          :id="listId"
          :ref="setList"
          role="listbox"
          tabindex="-1"
          class="lg-select__list"
          :aria-labelledby="label ? labelId : undefined"
          @keydown="onListKeydown"
          @focusin="onListFocusIn"
        >
          <button
            v-for="(option, index) in shown"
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
          <div v-if="!shown.length" class="lg-select__empty" role="status">
            {{ empty ?? '无匹配项' }}
          </div>
        </div>
      </template>
    </GlassPopup>

    <input v-if="name" type="hidden" :name="name" :value="current ?? ''">
  </div>
</template>
