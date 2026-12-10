<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { TabsEmits, TabsOption, TabsProps } from './types'
import { usePreferredReducedMotion } from '@vueuse/core'
import { motion } from 'motion-v'
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { tabsKey } from './context'
import { useTabsStyle } from './tabs.cssr'
import TabsTrigger from './TabsTrigger.vue'
import { resolveTabsTheme, usePageDark } from './theme'

defineOptions({
  name: 'Tabs',
})

const { options, theme = 'auto', value, variant = 'pill', icons = 'selected', beforeClose } = defineProps<TabsProps>()

const emit = defineEmits<TabsEmits>()

useTabsStyle()

const SPRING = { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 } as const

const listRef = ref<HTMLElement | null>(null)
const tabEls = new Map<string, HTMLElement>()
const placed = ref(false)
const box = ref({ x: 0, y: 0, width: 0, height: 0 })
const scrollState = ref({ overflow: false, canLeft: false, canRight: false })

const pageDark = usePageDark()
const resolvedTheme = computed(() => resolveTabsTheme(theme, pageDark.value))
const palette = computed(() => resolvedTheme.value.palette)
const reducedMotion = usePreferredReducedMotion()

const activeKey = computed(() => {
  if (value === undefined)
    return undefined
  return options.some(option => option.key === value) ? value : undefined
})

function isOptionDisabled(option: TabsOption): boolean {
  return typeof option.disabled === 'function' ? option.disabled(option) : Boolean(option.disabled)
}

function isOptionLoading(option: TabsOption): boolean {
  return typeof option.loading === 'function' ? option.loading(option) : Boolean(option.loading)
}

function isOptionBlocked(option: TabsOption): boolean {
  return isOptionDisabled(option) || isOptionLoading(option)
}

const tabStopKey = computed(() => {
  if (activeKey.value) {
    const active = options.find(option => option.key === activeKey.value)
    if (active && !isOptionBlocked(active))
      return activeKey.value
  }
  return options.find(option => !isOptionBlocked(option))?.key
})

const indicator = computed(() => {
  if (variant === 'underline') {
    return {
      x: box.value.x,
      y: box.value.y + box.value.height - 1,
      width: box.value.width,
      height: 1,
    }
  }
  return {
    x: box.value.x,
    y: box.value.y,
    width: box.value.width,
    height: box.value.height,
  }
})

const indicatorTransition = computed(() =>
  reducedMotion.value === 'reduce' ? { duration: 0 } : SPRING,
)

const FADE_SIZE = 40

const listMask = computed(() => {
  const { overflow, canLeft, canRight } = scrollState.value
  if (!overflow)
    return undefined
  const start = canLeft ? `transparent, black ${FADE_SIZE}px` : 'black, black 0px'
  const end = canRight ? `black calc(100% - ${FADE_SIZE}px), transparent` : 'black 100%'
  return `linear-gradient(to right, ${start}, ${end})`
})

const cssVars = computed(() => ({
  '--o-tabs-bg': palette.value.background,
  '--o-tabs-fg': palette.value.foreground,
  '--o-tabs-active-bg': palette.value.activeBackground,
  '--o-tabs-active-fg': palette.value.activeForeground,
  '--o-tabs-border': palette.value.border,
  '--o-tabs-hover-bg': palette.value.hoverBackground,
  '--o-tabs-close-color': palette.value.closeColor,
  '--o-tabs-shadow': palette.value.shadow,
}) as CSSProperties)

let observer: ResizeObserver | undefined
const observed = new Set<HTMLElement>()

function measure(): void {
  const key = activeKey.value
  const element = key ? tabEls.get(key) : undefined

  if (!key || !element) {
    placed.value = false
    return
  }

  box.value = {
    x: element.offsetLeft,
    y: element.offsetTop,
    width: element.offsetWidth,
    height: element.offsetHeight,
  }
  placed.value = true
}

function measureScroll(): void {
  const element = listRef.value
  if (!element)
    return

  const max = Math.max(0, element.scrollWidth - element.clientWidth)
  const rtl = getComputedStyle(element).direction === 'rtl'
  const fromLeft = Math.max(0, Math.min(max, rtl ? max + element.scrollLeft : element.scrollLeft))
  const next = {
    overflow: max > 1,
    canLeft: fromLeft > 1,
    canRight: fromLeft < max - 1,
  }
  const previous = scrollState.value

  if (previous.overflow !== next.overflow || previous.canLeft !== next.canLeft || previous.canRight !== next.canRight)
    scrollState.value = next
}

function scrollByPage(direction: -1 | 1): void {
  const element = listRef.value
  if (!element)
    return

  element.scrollBy({
    left: direction * element.clientWidth * 0.8,
    behavior: reducedMotion.value === 'reduce' ? 'auto' : 'smooth',
  })
}

function handleWheel(event: WheelEvent): void {
  const element = listRef.value
  if (!element || !scrollState.value.overflow)
    return

  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX))
    return

  const forward = event.deltaY > 0
  if (forward ? !scrollState.value.canRight : !scrollState.value.canLeft)
    return

  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1
  const delta = event.deltaY * unit
  const rtl = getComputedStyle(element).direction === 'rtl'

  event.preventDefault()
  element.scrollBy({
    left: rtl ? -delta : delta,
    behavior: reducedMotion.value === 'reduce' ? 'auto' : 'smooth',
  })
}

function revealTab(element: HTMLElement | null): void {
  const host = listRef.value
  if (!host || !element)
    return

  const bounds = host.getBoundingClientRect()
  const item = element.getBoundingClientRect()
  const max = Math.max(0, host.scrollWidth - host.clientWidth)
  const rtl = getComputedStyle(host).direction === 'rtl'
  const fromLeft = Math.max(0, Math.min(max, rtl ? max + host.scrollLeft : host.scrollLeft))
  const left = bounds.left + (fromLeft > 1 ? 36 : 0)
  const right = bounds.right - (fromLeft < max - 1 ? 36 : 0)
  const delta = item.left < left ? item.left - left : item.right > right ? item.right - right : 0

  if (delta) {
    host.scrollBy({
      left: delta,
      behavior: reducedMotion.value === 'reduce' ? 'auto' : 'smooth',
    })
  }
}

function revealActive(): void {
  const key = activeKey.value
  revealTab(key ? tabEls.get(key) ?? null : null)
}

function handleFocusin(event: FocusEvent): void {
  if (!(event.target instanceof HTMLElement))
    return
  const tab = event.target.closest<HTMLElement>('[data-tabs-key]')
  if (tab)
    revealTab(tab)
}

function registerTab(key: string, element: HTMLElement | null): void {
  const previous = tabEls.get(key)

  if (!element) {
    tabEls.delete(key)
    if (previous && observer) {
      observer.unobserve(previous)
      observed.delete(previous)
    }
    return
  }

  if (previous && previous !== element && observer) {
    observer.unobserve(previous)
    observed.delete(previous)
  }

  tabEls.set(key, element)

  if (observer && !observed.has(element)) {
    observer.observe(element)
    observed.add(element)
  }
}

function findEnabled(from: number, step: 1 | -1): number | undefined {
  const count = options.length
  for (let offset = 1; offset < count; offset++) {
    const index = (from + step * offset + count) % count
    const option = options[index]
    if (option && !isOptionBlocked(option))
      return index
  }
  return undefined
}

function findFirstEnabled(): number | undefined {
  const index = options.findIndex(option => !isOptionBlocked(option))
  return index < 0 ? undefined : index
}

function findLastEnabled(): number | undefined {
  for (let index = options.length - 1; index >= 0; index--) {
    const option = options[index]
    if (option && !isOptionBlocked(option))
      return index
  }
  return undefined
}

function select(option: TabsOption): void {
  if (isOptionBlocked(option) || option.key === value)
    return
  emit('update:value', option.key)
}

function moveFocus(index: number): void {
  const option = options[index]
  if (!option || isOptionBlocked(option))
    return
  select(option)
  nextTick(() => tabEls.get(option.key)?.focus())
}

function handleKeydown(event: KeyboardEvent, index: number): void {
  if (options.length === 0)
    return

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    select(options[index]!)
    return
  }

  const rtl = listRef.value ? getComputedStyle(listRef.value).direction === 'rtl' : false
  const forwardKey = rtl ? 'ArrowLeft' : 'ArrowRight'
  const backKey = rtl ? 'ArrowRight' : 'ArrowLeft'
  let next: number | undefined

  if (event.key === forwardKey)
    next = findEnabled(index, 1)
  else if (event.key === backKey)
    next = findEnabled(index, -1)
  else if (event.key === 'Home')
    next = findFirstEnabled()
  else if (event.key === 'End')
    next = findLastEnabled()

  if (next === undefined)
    return

  event.preventDefault()
  moveFocus(next)
}

function handleClose(option: TabsOption): void {
  if (beforeClose?.(option.key, option) === false)
    return
  emit('close', option.key, option)
}

provide(tabsKey, {
  variant: () => variant,
  iconMode: () => icons,
  isReducedMotion: () => reducedMotion.value === 'reduce',
  isActive: key => activeKey.value === key,
  isDisabled: isOptionDisabled,
  isTabStop: key => tabStopKey.value === key,
  select,
  close: handleClose,
  handleKeydown,
  registerTab,
})

onMounted(() => {
  observer = new ResizeObserver(() => {
    measure()
    measureScroll()
  })
  if (listRef.value)
    observer.observe(listRef.value)

  for (const element of tabEls.values()) {
    observer.observe(element)
    observed.add(element)
  }

  measure()
  measureScroll()
  revealActive()
})

onBeforeUnmount(() => observer?.disconnect())

watch([() => value, () => options], () => {
  nextTick(() => {
    measure()
    measureScroll()
    revealActive()
  })
}, { deep: true, flush: 'post' })
</script>

<template>
  <div
    class="o-tabs"
    :class="`is-${variant}`"
    :data-theme="resolvedTheme.mode"
    :data-variant="variant"
    :data-overflow="scrollState.overflow"
    :style="cssVars"
  >
    <button
      v-if="scrollState.overflow"
      type="button"
      class="o-tabs__scroll o-tabs__scroll--start"
      aria-label="向左滚动标签"
      :disabled="!scrollState.canLeft"
      @click="scrollByPage(-1)"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m15 18-6-6 6-6" />
      </svg>
    </button>
    <div
      ref="listRef"
      class="o-tabs__list"
      :class="`is-${variant}`"
      role="tablist"
      :style="scrollState.overflow ? { maskImage: listMask } : undefined"
      @scroll.passive="measureScroll"
      @focusin="handleFocusin"
      @wheel="handleWheel"
    >
      <motion.span
        v-if="placed"
        class="o-tabs__indicator"
        :class="`is-${variant}`"
        aria-hidden="true"
        :initial="false"
        :animate="indicator"
        :transition="indicatorTransition"
      >
        <template v-if="variant === 'chrome'">
          <svg
            class="o-tabs__chrome-corner is-left"
            width="10"
            height="10"
            aria-hidden="true"
          >
            <path d="M 0 10 A 10 10 0 0 0 10 0 L 10 10 Z" />
          </svg>
          <span class="o-tabs__chrome-block" />
          <svg
            class="o-tabs__chrome-corner is-right"
            width="10"
            height="10"
            aria-hidden="true"
          >
            <path d="M 0 0 A 10 10 0 0 0 10 10 L 0 10 Z" />
          </svg>
        </template>
      </motion.span>
      <TabsTrigger
        v-for="(option, index) in options"
        :key="option.key"
        :option="option"
        :index="index"
      />
    </div>
    <span
      v-if="scrollState.overflow && scrollState.canLeft"
      class="o-tabs__fade o-tabs__fade--start"
      aria-hidden="true"
    />
    <span
      v-if="scrollState.overflow && scrollState.canRight"
      class="o-tabs__fade o-tabs__fade--end"
      aria-hidden="true"
    />
    <button
      v-if="scrollState.overflow"
      type="button"
      class="o-tabs__scroll o-tabs__scroll--end"
      aria-label="向右滚动标签"
      :disabled="!scrollState.canRight"
      @click="scrollByPage(1)"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>
  </div>
</template>
