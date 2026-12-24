<script setup lang="ts">
import type { GlassMaterial, GlassSurface } from '../glass-layer/glass-layer-core'
import type { GlassButtonGroupOrientation, GlassButtonGroupSize } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, inject, onMounted, provide } from 'vue'
import { followGlass } from '../glass-layer'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import { glassButtonGroupBarKey, glassButtonGroupKey } from './context'
import { cName, glassButtonGroupCssr, stackedOptics } from './glass-button-group.cssr'

defineOptions({ name: 'GlassButtonGroup' })

const props = withDefaults(defineProps<{
  /** 排列方向，默认水平 */
  orientation?: GlassButtonGroupOrientation
  /** 尺寸 */
  size?: GlassButtonGroupSize
  /** 玻璃外观，默认 `tinted` */
  material?: GlassMaterial
  /** 用哪套玻璃：`frosted` / `hybrid` / `clear`，不写就是这颗引擎本来的清透玻璃（`liquid`）。 */
  surface?: GlassSurface | 'clear'
  /** 着色玻璃的底色覆盖程度（0–1） */
  tint?: number
  /** 禁用组内所有元素 */
  disabled?: boolean
  /** 方向键到头时是否循环，默认 `true` */
  loop?: boolean
  /** `quick` 时图标与文字的切换使用更快的时长 */
  tempo?: 'default' | 'quick'
  /** 不绘制玻璃，仅作为一排控件的外层容器（组中组的外层需要显式传入） */
  bare?: boolean
}>(), {
  orientation: 'horizontal',
  size: 'md',
  material: 'tinted',
  loop: true,
  bare: false,
})

let rootEl: HTMLElement | null = null

function setRoot(el: unknown) {
  rootEl = (el as HTMLElement | null) ?? null
}

const inBar = inject(glassButtonGroupBarKey, false)
provide(glassButtonGroupBarKey, true)

const vertical = computed(() => props.orientation === 'vertical')
const bare = computed(() => props.bare)

const classes = computed(() => [
  'lg-group',
  `lg-group--${props.size}`,
  `lg-group--${props.orientation}`,
  bare.value ? 'lg-group--bare' : `lg-group--${props.material}`,
])

provide(glassButtonGroupKey, {
  get size() {
    return props.size
  },
  get orientation() {
    return props.orientation
  },
  get disabled() {
    return props.disabled === true
  },
  follow: () => {
    if (rootEl && !bare.value)
      followGlass(rootEl)
  },
})

function enabledItems(): HTMLElement[] {
  if (!rootEl)
    return []
  return [...rootEl.querySelectorAll<HTMLElement>('[data-lg-group-item]')]
    .filter(el => !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true')
}

function onFocusIn(event: FocusEvent) {
  const target = event.target as HTMLElement | null
  if (!target?.matches('[data-lg-group-item]'))
    return
  for (const el of enabledItems())
    el.tabIndex = el === target ? 0 : -1
}

function onKeydown(event: KeyboardEvent) {
  if (inBar)
    return
  const list = enabledItems()
  if (!list.length)
    return
  const prevKey = vertical.value ? 'ArrowUp' : 'ArrowLeft'
  const nextKey = vertical.value ? 'ArrowDown' : 'ArrowRight'
  const index = list.indexOf(document.activeElement as HTMLElement)
  let next = index
  if (event.key === prevKey)
    next = index <= 0 ? (props.loop ? list.length - 1 : 0) : index - 1
  else if (event.key === nextKey)
    next = index === list.length - 1 ? (props.loop ? 0 : index) : Math.max(0, index + 1)
  else if (event.key === 'Home')
    next = 0
  else if (event.key === 'End')
    next = list.length - 1
  else
    return
  event.preventDefault()
  list.forEach((el, i) => {
    el.tabIndex = i === next ? 0 : -1
  })
  list[next]?.focus()
}

onMounted(() => {
  if (inBar)
    return
  const list = enabledItems()
  list.forEach((el, i) => {
    el.tabIndex = i === 0 ? 0 : -1
  })
})

useStyle(cName, glassButtonGroupCssr())
</script>

<template>
  <div
    v-if="bare"
    :ref="setRoot"
    role="toolbar"
    :aria-orientation="vertical ? 'vertical' : 'horizontal'"
    :class="classes"
    :data-glass-tempo="tempo"
    @focusin="onFocusIn"
    @keydown="onKeydown"
  >
    <slot />
  </div>
  <div
    v-else
    :ref="setRoot"
    data-glass-host
    :role="inBar ? 'group' : 'toolbar'"
    :aria-orientation="inBar ? undefined : vertical ? 'vertical' : 'horizontal'"
    :class="classes"
    :data-glass-tempo="tempo"
    @focusin="onFocusIn"
    @keydown="onKeydown"
  >
    <GlassLayer
      :material="material"
      :surface="surface"
      :tint="tint"
      :optics="vertical ? stackedOptics : undefined"
    />
    <slot />
  </div>
</template>
