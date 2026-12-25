<script setup lang="ts">
import type { GlassTabBarProps } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, ref, useId, useTemplateRef, watch } from 'vue'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import { cName, glassTabBarCssr } from './glass-tab-bar.cssr'
import { useTabBarLens } from './use-tab-bar-lens'

defineOptions({ name: 'GlassTabBar' })

const props = withDefaults(defineProps<GlassTabBarProps>(), {
  // 上游的条是磨砂玻璃（`hybrid`/`frosted`），不是「照抄宿主 CSS 底色」的那一种：
  // 宿主底色会被玻璃层清掉，照抄只会得到一块比背景暗 40 的灰底——用户看到的就是「条上压了一层暗」。
  material: 'clear',
  surface: 'frosted',
  live: false,
  floating: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'change': [value: string]
}>()

/** pill 比标签每侧多出这么多，整排比玻璃两端各缩进这么多（px），与 use-tab-bar-lens 一致。 */
const PILL_OVER = 4
const ROW_IN = 8
/** 每项要这么宽，整排按项数加两侧缩进。 */
const PER_TAB = 86
/**
 * 不膨胀玻璃（`swell: false`）下按下时的微亮，取自上游 `glass-tab-bar.tsx` 的 `FLASH`。
 * 整条 bar 不该像单个按钮那样鼓起来，但按下去还是得有点光的回应。
 */
const FLASH = 0.25
/**
 * 整排对指针光的口径（上游 `OPTICS`）：条很长，按下时若整条跟着指针发亮，暗底上会整排泛白，
 * 光的回应交给透镜与 `FLASH`。用户传入的 `optics` 覆盖这里的默认。
 */
const OPTICS = { pointerLight: false }

useStyle(cName, glassTabBarCssr())

const uid = useId()
const hostRef = useTemplateRef<HTMLElement>('host')
const pillRef = useTemplateRef<HTMLElement>('pill')
const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')
const tabRefs = useTemplateRef<HTMLElement[]>('tab')

const inner = ref(props.defaultValue ?? props.items[0]?.value ?? '')
const current = computed(() => props.modelValue ?? inner.value)
const index = computed(() => props.items.findIndex(item => item.value === current.value))
/** 条解析后的玻璃：`clear` 是清透的另一种写法（同上游 `'liquid'`）。 */
const barSurface = computed(() => (props.surface === 'clear' ? 'liquid' : props.surface))
const glassKind = computed<'frosted' | 'liquid'>(() => props.lens ?? (barSurface.value === 'liquid' ? 'liquid' : 'frosted'))
const optics = computed(() => (props.optics ? { ...OPTICS, ...props.optics } : OPTICS))

function choose(value: string) {
  if (value === current.value)
    return
  inner.value = value
  emit('update:modelValue', value)
  emit('change', value)
}

const lens = useTabBarLens(hostRef, pillRef, canvasRef, {
  index: () => index.value,
  count: () => props.items.length,
  live: () => props.live,
  glass: () => glassKind.value,
  choose: (i) => {
    const item = props.items[i]
    if (item && !item.disabled)
      choose(item.value)
  },
})

watch(index, next => lens.select(next), { immediate: true })

const column = computed(() => `(100% - ${2 * ROW_IN}px) / ${Math.max(1, props.items.length)}`)
const pillStyle = computed(() => index.value < 0
  ? { display: 'none' }
  : {
      'insetInlineStart': `calc(${ROW_IN - PILL_OVER}px + ${Math.max(0, index.value)} * ${column.value})`,
      '--lg-tab-bar-pill': `calc(${column.value} + ${2 * PILL_OVER}px)`,
    })

/** 可选项的下标，方向键只在它们之间走。 */
function enabled(from: number, delta: number) {
  const n = props.items.length
  if (!n)
    return -1
  let i = from
  for (let step = 0; step < n; step++) {
    i = (i + delta + n) % n
    if (!props.items[i]?.disabled)
      return i
  }
  return -1
}

/**
 * 按 tablist 的键盘模型：左右（上下）换项并立刻选中，Home / End 到两端。
 * 焦点跟着走——roving tabindex 由 `:tabindex` 维护，这里只负责把焦点交过去。
 */
function onKeydown(e: KeyboardEvent, at: number) {
  let next = -1
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      next = enabled(at, 1)
      break
    case 'ArrowLeft':
    case 'ArrowUp':
      next = enabled(at, -1)
      break
    case 'Home':
      next = enabled(-1, 1)
      break
    case 'End':
      next = enabled(0, -1)
      break
    default:
      return
  }
  if (next < 0)
    return
  e.preventDefault()
  const item = props.items[next]
  if (!item)
    return
  choose(item.value)
  tabRefs.value?.[next]?.focus()
}

const tabId = (value: string) => `${uid}-tab-${value}`
const panelId = (value: string) => `${uid}-panel-${value}`
</script>

<template>
  <div class="lg-tab-bar" :style="{ width: `${items.length * PER_TAB + 2 * ROW_IN}px` }">
    <div
      ref="host"
      role="tablist"
      :aria-label="label"
      data-glass-host
      class="lg-tab-bar__list"
    >
      <!-- 玻璃层必须是宿主的第一个子元素。 -->
      <GlassLayer
        :material="material"
        :surface="surface"
        :floating="floating"
        :tint="tint ?? 0.7"
        :blur="blur ?? 12"
        :live="live"
        :optics="optics"
        :swell="false"
        :pull="false"
        :flash="FLASH"
        :slack="{ x: 40, y: 40, fixedWidth: true }"
      />
      <!-- 静止态的选中：宽度是个变量，好让 motion 写 `width` 之后再撤掉。 -->
      <span
        ref="pill"
        aria-hidden="true"
        class="lg-tab-bar__pill"
        :style="pillStyle"
      />
      <button
        v-for="(item, i) in items"
        :id="tabId(item.value)"
        :key="item.value"
        ref="tab"
        type="button"
        role="tab"
        class="lg-tab-bar__tab"
        :aria-selected="item.value === current"
        :aria-controls="panelId(item.value)"
        :tabindex="item.value === current ? 0 : -1"
        :disabled="item.disabled"
        @click="choose(item.value)"
        @keydown="onKeydown($event, i)"
      >
        <span class="lg-tab-bar__icon" aria-hidden="true">
          <slot name="icon" :value="item.value" :item="item">{{ item.icon }}</slot>
        </span>
        <span class="lg-tab-bar__label">{{ item.label }}</span>
      </button>
      <canvas ref="canvas" class="lg-tab-bar__lens" aria-hidden="true" />
    </div>
    <div
      v-for="item in items"
      v-show="item.value === current"
      :id="panelId(item.value)"
      :key="`panel-${item.value}`"
      role="tabpanel"
      :aria-labelledby="tabId(item.value)"
      tabindex="0"
      class="lg-tab-bar__panel"
    >
      <slot :name="`panel-${item.value}`" />
    </div>
  </div>
</template>
