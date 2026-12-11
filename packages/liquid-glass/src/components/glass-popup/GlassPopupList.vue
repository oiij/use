<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { nextTick, onMounted, provide, ref } from 'vue'
import { cName, glassPopupCssr } from './glass-popup.cssr'
import { glassPopupListKey } from './list-context'

defineOptions({ name: 'GlassPopupList' })

const props = withDefaults(defineProps<{
  /** 列表语义，默认 `menu` */
  role?: 'menu' | 'listbox'
  /** 关闭整个浮层的方法，由外层 content 插槽传入；条目按下后自动调用 */
  close?: () => void
  /** 挂载后把焦点放到第一个可用条目，默认开启 */
  focusFirst?: boolean
}>(), {
  role: 'menu',
  focusFirst: true,
})

defineSlots<{
  /** 列表内容 */
  default?: (props: { close?: () => void }) => VNodeChild
}>()

useStyle(cName, glassPopupCssr())

provide(glassPopupListKey, {
  get close() {
    return props.close
  },
})

const root = ref<HTMLElement | null>(null)
const ENTRIES = '[role=option],[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio]'
let typed = ''
let typedAt = 0

function entries(): HTMLElement[] {
  const all = root.value?.querySelectorAll<HTMLElement>(ENTRIES) ?? []
  // 子菜单有自己的列表，不参与外层的方向键导航
  return [...all].filter(el =>
    el.closest('[data-glass-list]') === root.value
    && !el.hasAttribute('disabled')
    && el.getAttribute('aria-disabled') !== 'true',
  )
}

function focusAt(index: number) {
  const list = entries()
  if (!list.length)
    return
  const next = ((index % list.length) + list.length) % list.length
  list[next]?.focus()
}

function activeIndex(list: HTMLElement[]): number {
  return list.indexOf(document.activeElement as HTMLElement)
}

function move(step: number) {
  const list = entries()
  if (!list.length)
    return
  const from = activeIndex(list)
  focusAt(from < 0 ? 0 : from + step)
}

function typeahead(event: KeyboardEvent) {
  const now = performance.now()
  if (now - typedAt > 600)
    typed = ''
  typedAt = now
  typed += event.key.toLowerCase()
  const list = entries()
  const from = Math.max(0, activeIndex(list))
  const ordered = [...list.slice(from + 1), ...list.slice(0, from + 1)]
  const match = ordered.find(el => (el.textContent ?? '').trim().toLowerCase().startsWith(typed))
  if (!match)
    return
  event.preventDefault()
  match.focus()
}

function onKeydown(event: KeyboardEvent) {
  const list = entries()
  if (!list.length || event.defaultPrevented)
    return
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
    focusAt(0)
  }
  else if (event.key === 'End') {
    event.preventDefault()
    focusAt(list.length - 1)
  }
  else if (event.key === 'Tab') {
    props.close?.()
  }
  else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
    typeahead(event)
  }
}

onMounted(async () => {
  if (!props.focusFirst)
    return
  await nextTick()
  focusAt(0)
})
</script>

<template>
  <div ref="root" data-glass-list :role="role" class="lg-popup__list" @keydown="onKeydown">
    <slot :close="close" />
  </div>
</template>
