<script setup lang="ts" generic="T extends string">
import type { GlassSurface } from '../glass-layer'
import type { GlassTabOption, GlassTabsOrientation, GlassTabsSize } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, nextTick, ref } from 'vue'
import { DEFAULT_SURFACE, GlassLayer, injectGlassSurface } from '../glass-layer'
import { GlassLens } from '../glass-lens'
import { GlassIcon } from '../icon'
import { cName, glassTabsCssr } from './glass-tabs.cssr'

defineOptions({ name: 'GlassTabs' })

const props = withDefaults(defineProps<{
  /** 选项列表 */
  options: readonly GlassTabOption<T>[]
  /** `v-model:value` 绑定值 */
  value?: T
  /** 非受控模式的初始值，默认第一个选项 */
  defaultValue?: T
  /** 排列方向，默认 `horizontal` */
  orientation?: GlassTabsOrientation
  /** 选中值随表单以该名字提交 */
  name?: string
  /** 尺寸，默认 `md` */
  size?: GlassTabsSize
  /** 追加到选中高亮的类名；高亮背景色就是镜片颜色 */
  highlightClass?: string
  /**
   * 哪套玻璃：`liquid` 自己的清透玻璃、`frosted` 磨砂、`hybrid` 磨砂加一道随指针的亮边。
   * 默认取最近一层 `provideGlassSurface()` 的，没有就是 `hybrid`（`DEFAULT_SURFACE`）；
   * 自己给了 `highlightClass` 时按 `liquid`——那个颜色是清透镜片的。
   */
  surface?: GlassSurface
  /** 镜片是否折射页面背景，默认开启 */
  backdrop?: boolean
}>(), {
  orientation: 'horizontal',
  size: 'md',
  highlightClass: '',
  backdrop: true,
})

const emit = defineEmits<{ change: [value: T], updateValue: [value: T] }>()
const model = defineModel<T>('value')

/** 镜片不吃指针光：它拿的是按下那一刻的光，不是轨道上的（上游 `TRACK`）。 */
const TRACK = { pointerLight: false }

useStyle(cName, glassTabsCssr())

const provided = injectGlassSurface()
/** 这套分段控件用哪种玻璃。 */
const glass = computed<GlassSurface>(() => props.surface ?? provided ?? (props.highlightClass ? 'liquid' : DEFAULT_SURFACE))
/** 轨道自己也是一块玻璃（`GlassLayer`）：`frosted` 与 `hybrid` 是，`liquid` 不是（上游的 `frosted`）。 */
const onGlass = computed(() => glass.value !== 'liquid')

// 开发期兜底：类型已要求 label 与 ariaLabel 二选一，运行时数据仍可能两个都没给，
// 那样按钮就是一个「没有可访问名称」的单选按钮，屏幕阅读器只能读出声明的角色。
if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) {
  for (const option of props.options) {
    if (!option.label && !option.ariaLabel)
      console.warn('[liquid-glass] GlassTabs 的选项缺少 label 与 ariaLabel，屏幕阅读器读不出名称：', option)
  }
}

const rootEl = ref<HTMLElement | null>(null)

const inner = ref<T | undefined>(model.value ?? props.defaultValue ?? props.options[0]?.value)
const current = computed(() => model.value ?? inner.value)
const activeIndex = computed(() => {
  const index = props.options.findIndex(option => option.value === current.value)
  return index < 0 ? 0 : index
})

function select(next: T) {
  // 点击已选中的选项不重复触发 change，也避免镜片被无意义地重新同步
  if (next === current.value)
    return
  inner.value = next
  model.value = next
  emit('updateValue', next)
  emit('change', next)
}

function onKeydown(event: KeyboardEvent, index: number) {
  const count = props.options.length
  if (!count)
    return
  const vertical = props.orientation === 'vertical'
  const forward = vertical ? 'ArrowDown' : 'ArrowRight'
  const backward = vertical ? 'ArrowUp' : 'ArrowLeft'
  let target = -1
  if (event.key === 'Home') {
    target = 0
  }
  else if (event.key === 'End') {
    target = count - 1
  }
  else if (event.key === forward) {
    target = (index + 1) % count
  }
  else if (event.key === backward) {
    target = (index - 1 + count) % count
  }
  if (target < 0)
    return
  event.preventDefault()
  const option = props.options[target]
  if (!option)
    return
  select(option.value)
  // 单选组只有一个 Tab 停靠点：选中项移动时焦点跟随
  nextTick(() => rootEl.value?.querySelectorAll<HTMLElement>('[role="radio"]')[target]?.focus())
}
</script>

<template>
  <div
    ref="rootEl"
    class="lg-tabs"
    :class="[`lg-tabs--${orientation}`, `lg-tabs--${size}`, { 'lg-tabs--frosted': onGlass }]"
    role="radiogroup"
    :aria-orientation="orientation"
    data-glass-host
  >
    <!-- 玻璃层必须是宿主的第一个子元素：轨道自己也是一块玻璃（上游 `{frosted && <GlassLayer …/>}`）。 -->
    <GlassLayer v-if="onGlass" :surface="glass" :swell="false" :optics="TRACK" />
    <GlassLens :value="current ?? null" :orientation="orientation" :surface="glass" :backdrop="backdrop" />

    <button
      v-for="(option, index) in options"
      :key="option.value"
      type="button"
      role="radio"
      class="lg-tabs__option"
      :aria-checked="current === option.value"
      :aria-label="option.ariaLabel"
      :tabindex="index === activeIndex ? 0 : -1"
      @click="select(option.value)"
      @keydown="onKeydown($event, index)"
    >
      <span
        v-if="current === option.value"
        aria-hidden="true"
        data-glass-highlight
        class="lg-tabs__highlight"
        :class="highlightClass"
      />
      <GlassIcon v-if="option.icon" :name="option.icon" class="lg-tabs__icon" />
      <span v-if="option.label" class="lg-tabs__label">{{ option.label }}</span>
    </button>

    <template v-if="name">
      <input
        v-for="option in options"
        :key="`input-${option.value}`"
        class="lg-tabs__input"
        type="radio"
        :name="name"
        :value="option.value"
        :checked="current === option.value"
        tabindex="-1"
        aria-hidden="true"
      >
    </template>
  </div>
</template>
