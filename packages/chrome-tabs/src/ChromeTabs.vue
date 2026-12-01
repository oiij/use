<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { TabItemKey, TabsEmits, TabsProps } from './types'
import { useStyle } from '@oiij/css-render'
import { useScrollView } from '@oiij/use'
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { tabsCssName, tabsCssr, tabsItemCssName } from './chrome-tabs.cssr'
import ChromeTabItem from './ChromeTabItem.vue'
import RiAddLine from './icons/RiAddLine.vue'
import RiArrowDropDownLine from './icons/RiArrowDropDownLine.vue'
import { createTabsPalette } from './theme'
import {
  resolveActiveIndex,
  resolveBoolean,
  resolveFirstEnabledIndex,
  resolveLastEnabledIndex,
  resolveNextEnabledIndex,
  resolveShowLine,
} from './utils'

const {
  value,
  options = [],
  colors,
  darkColors,
  theme = 'light',
  dropdown = false,
  dropdownAriaLabel = 'Show all tabs',
  addable = false,
  addAriaLabel = 'Add tab',
  loadingValue,
  iconSize = 20,
  contentClass,
  contentStyle,
} = defineProps<TabsProps>()

const emit = defineEmits<TabsEmits>()

useStyle('n-chrome-tabs', tabsCssr())

const scrollRef = useTemplateRef<HTMLElement>('scroll-ref')
const { scrollToView } = useScrollView(() => scrollRef.value ?? undefined, {
  activeClassName: `.${tabsItemCssName}--active`,
  direction: 'horizontal',
  edgeGap: 24,
})

const activeIndex = computed(() => resolveActiveIndex(options, value))
const focusIndex = computed(() => activeIndex.value >= 0 ? activeIndex.value : resolveFirstEnabledIndex(options))
const palette = computed(() => createTabsPalette(theme, colors, darkColors))
const cssVars = computed<CSSProperties>(() => ({
  '--ct-bg': palette.value.background,
  '--ct-active-bg': palette.value.active,
  '--ct-primary': palette.value.primary,
  '--ct-text': palette.value.text,
}))

watch([() => value, () => options.length], () => {
  void scrollToView()
}, { immediate: true })

function setValue(next: TabItemKey | null) {
  if (value !== next)
    emit('update:value', next)
}

function onSelect(index: number, ev: MouseEvent) {
  const option = options[index]
  if (!option || resolveBoolean(option.disabled, option.key, index))
    return
  setValue(option.key)
  emit('click', option.key, index, ev)
  option.onClick?.(option.key, index, ev)
}

function onContextMenu(index: number, ev: MouseEvent) {
  const option = options[index]
  if (!option)
    return
  emit('contextmenu', option.key, index, ev)
  option.onContextMenu?.(option.key, index, ev)
}

function onClose(index: number, ev: Event) {
  const option = options[index]
  if (!option || !resolveBoolean(option.closable, option.key, index))
    return
  emit('close', option.key, index, ev)
  option.onClose?.(option.key, index, ev)
}

function focusTab(index: number) {
  scrollRef.value?.querySelector<HTMLElement>(`[data-tab-index="${index}"]`)?.focus()
}

function getKeyboardIndex(ev: KeyboardEvent) {
  const target = ev.target as HTMLElement | null
  const tab = target?.closest<HTMLElement>('[data-tab-index]')
  const index = tab ? Number(tab.dataset.tabIndex) : Number.NaN
  return Number.isNaN(index) ? focusIndex.value : index
}

function onKeydown(ev: KeyboardEvent) {
  const current = getKeyboardIndex(ev)
  if (current < 0)
    return

  let next = -1
  switch (ev.key) {
    case 'ArrowRight':
      next = resolveNextEnabledIndex(options, current, 1)
      break
    case 'ArrowLeft':
      next = resolveNextEnabledIndex(options, current, -1)
      break
    case 'Home':
      next = resolveFirstEnabledIndex(options)
      break
    case 'End':
      next = resolveLastEnabledIndex(options)
      break
    case 'Enter':
    case ' ': {
      ev.preventDefault()
      const option = options[current]
      if (option && !resolveBoolean(option.disabled, option.key, current))
        setValue(option.key)
      return
    }
    case 'Delete':
    case 'Backspace':
      ev.preventDefault()
      onClose(current, ev)
      return
    default:
      return
  }

  const nextOption = options[next]
  if (next < 0 || next === current || !nextOption)
    return

  ev.preventDefault()
  setValue(nextOption.key)
  nextTick(() => focusTab(next))
}

defineExpose({
  activeIndex,
  scrollToView,
})
</script>

<template>
  <div
    :class="[tabsCssName, `${tabsCssName}--${theme}`]"
    :style="cssVars"
  >
    <button
      v-if="dropdown"
      type="button"
      :class="`${tabsCssName}__icon`"
      :aria-label="dropdownAriaLabel"
      @click="emit('dropdown', $event)"
    >
      <RiArrowDropDownLine />
    </button>
    <slot name="prefix" />
    <div ref="scroll-ref" :class="[`${tabsCssName}__content`, contentClass]" :style="contentStyle">
      <transition-group
        name="group"
        tag="div"
        :class="`${tabsCssName}__scroll`"
        role="tablist"
        aria-orientation="horizontal"
        @keydown="onKeydown"
      >
        <ChromeTabItem
          v-for="(option, index) in options"
          :key="option.key"
          :option="option"
          :item-key="option.key"
          :item-index="index"
          :active="index === activeIndex"
          :show-line="resolveShowLine(activeIndex, index)"
          :loading="loadingValue === option.key || resolveBoolean(option.loading, option.key, index)"
          :focusable="index === focusIndex"
          :icon-size="iconSize"
          @select="onSelect(index, $event)"
          @contextmenu="onContextMenu(index, $event)"
          @close="onClose(index, $event)"
        />
      </transition-group>
    </div>
    <slot name="suffix" />
    <button
      v-if="addable"
      type="button"
      :class="`${tabsCssName}__icon`"
      :aria-label="addAriaLabel"
      @click="emit('add')"
    >
      <RiAddLine />
    </button>
  </div>
</template>

<style scoped>

</style>
