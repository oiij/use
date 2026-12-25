<script setup lang="ts">
import type { GlassOptics, GlassSurface } from '../glass-layer/glass-layer-core'
import type { GlassToastItem } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { followGlass } from '../glass-layer'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import { cName, glassToastCssr } from './glass-toast.cssr'
import GlassToastAction from './GlassToastAction.vue'
import GlassToastClose from './GlassToastClose.vue'
import GlassToastDescription from './GlassToastDescription.vue'
import GlassToastTitle from './GlassToastTitle.vue'
import { provideToast, useToaster } from './toast-context'
import { springEasing, TOAST_ARRIVE, TOAST_BLUR, TOAST_DARK, TOAST_LEAVE, TOAST_OPTICS, TOAST_SLACK, TOAST_TINT } from './toast-motion'

defineOptions({ name: 'GlassToast' })

const props = withDefaults(defineProps<{
  /** 要显示的那条提示 */
  item: GlassToastItem
  /** 在队列里的序号，0 是最新的 */
  index?: number
  /** 往下挪多少 px（由 `GlassToaster` 算好） */
  shift?: number
  /** 缩放（由 `GlassToaster` 算好：一摞里越靠后越小） */
  scale?: number
  /** 一摞里被压住的那几条：高度锁成最新那条，只露出一点边 */
  behind?: boolean
  /** 最新那条的高度（px），一摞时压住的几条都按这个高 */
  front?: number
  /** 等页面倾身的那段（ms），不聚集时为 0 */
  wait?: number
  /** 玻璃底色覆盖程度，默认 0.6 */
  tint?: number
  /** 玻璃磨砂程度（px），默认 10.25 */
  blur?: number
  /** 用哪套玻璃：`frosted` / `hybrid` / `clear`，不写就是清透玻璃（`liquid`） */
  surface?: GlassSurface | 'clear'
  /** 微调玻璃 */
  optics?: GlassOptics
}>(), {
  index: 0,
  shift: 0,
  scale: 1,
  behind: false,
  front: 0,
  wait: 0,
  tint: TOAST_TINT,
  blur: TOAST_BLUR,
})

const emit = defineEmits<{
  /** 自己量到高度了，交给 toaster 算堆叠 */
  measure: [id: string, height: number]
  /** 要求把自己请走（角落钮、拖走） */
  dismiss: [id: string]
  /** 离场动画放完了，可以从队列里移除了 */
  gone: [id: string]
  /** 悬停/聚焦期间停表 */
  hold: [id: string, held: boolean]
}>()

useStyle(cName, glassToastCssr())

const root = useTemplateRef<HTMLElement>('root')
const drag = ref<{ pointer: number, x: number, y: number } | null>(null)
const swiping = ref(false)
const dx = ref(0)
/**
 * 到场的三步：0 = 就位但还没过渡（`transition: none`），1 = 放开过渡（值仍是起点），2 = 到终点。
 * 分三帧是为了让浏览器真的看到起点——同一帧里改两次样式不会过渡。
 */
const phase = ref(0)

/** 到场那一下的弹簧：整条提示共用一个，算一次就够。 */
const SPRING = springEasing(TOAST_ARRIVE)

const mergedOptics = computed<GlassOptics>(() => ({
  ...TOAST_OPTICS,
  ...props.optics,
  dark: { ...TOAST_DARK, ...props.optics?.dark },
}))

const toastStyle = computed<Record<string, string>>(() => {
  const start = phase.value < 2
  return {
    '--lg-toast-i': String(props.index),
    '--lg-toast-shift': `${props.shift}px`,
    '--lg-toast-scale': String(props.scale),
    '--lg-toast-from': String(TOAST_ARRIVE.from),
    '--lg-toast-time': `${SPRING.time.toFixed(3)}s`,
    '--lg-toast-spring': SPRING.easing,
    '--lg-toast-wait': `${props.wait}ms`,
    '--lg-toast-leave': `${TOAST_LEAVE.time}s`,
    '--lg-toast-leave-blur': `${TOAST_LEAVE.blur}px`,
    '--lg-toast-leave-scale': String(TOAST_LEAVE.scale),
    '--lg-toast-tint': String(props.tint),
    '--lg-toast-blur': `${props.blur}px`,
    // 拖动的位移直接盖掉 cssr 里的 translate（内联优先）。
    ...(swiping.value ? { translate: `${dx.value}px ${props.shift}px` } : null),
    // 一摞里被压住的几条跟最新那条一样高：多出来的内容裁掉，只露出一层边。
    ...(props.behind && props.front ? { height: `${props.front}px` } : null),
    // 起点：小一号、透明；第 0 步先别过渡。
    ...(start ? { opacity: '0', scale: `calc(${props.scale} * ${TOAST_ARRIVE.from})` } : null),
    ...(phase.value === 0 ? { transition: 'none' } : null),
  }
})

/** 量高度：内容换行、字号变化都要重算堆叠。 */
let sizes: ResizeObserver | null = null

function watchSize() {
  const el = root.value
  if (!el || typeof ResizeObserver === 'undefined')
    return
  sizes?.disconnect()
  sizes = new ResizeObserver(() => emit('measure', props.item.id, el.offsetHeight))
  sizes.observe(el)
  emit('measure', props.item.id, el.offsetHeight)
}

function stopSize() {
  sizes?.disconnect()
  sizes = null
}

defineExpose({ measure: watchSize, release: stopSize, el: root })

function onDown(event: PointerEvent) {
  if ((event.target as Element).closest('button, a, input, textarea, select'))
    return
  drag.value = { pointer: event.pointerId, x: event.clientX, y: event.clientY }
  follow()
}

function onMove(event: PointerEvent) {
  const was = drag.value
  if (!was || event.pointerId !== was.pointer)
    return
  const mx = event.clientX - was.x
  const my = event.clientY - was.y
  if (!swiping.value) {
    // 竖着动、或者还没走够，就当没在拖：页面自己的滚动要紧。
    if (Math.abs(mx) < 8 || Math.abs(mx) < Math.abs(my))
      return
    swiping.value = true
    try {
      ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
    }
    catch {
      // 合成事件或已经松手的指针拿不到捕获：拖着走就是了，不影响判定。
    }
  }
  dx.value = mx
  follow()
}

function onUp(event: PointerEvent) {
  const was = drag.value
  drag.value = null
  if (!was || event.pointerId !== was.pointer)
    return
  const width = (event.currentTarget as HTMLElement).offsetWidth || 320
  // 甩出去超过三分之一宽才算走，否则弹回来。
  if (swiping.value && Math.abs(dx.value) > width * 0.35)
    emit('dismiss', props.item.id)
  swiping.value = false
  dx.value = 0
}

const hold = (held: boolean) => emit('hold', props.item.id, held)

/** 动作按钮的活儿还没干完：按钮压暗，计时也停着。 */
const pending = ref(false)

/** 把自己请走（角落钮、拖走、文字形态的关闭钮）。 */
function close() {
  emit('dismiss', props.item.id)
}

// 部件（标题 / 描述 / 动作 / 关闭）从这儿取这一条与这些动作。
const roster = useToaster()
provideToast({
  item: computed(() => props.item),
  pending,
  hold,
  close,
  /* 动作开始跑时，把队列配的那句话交给读屏（没配就什么也不说）。 */
  announcePending: () => {
    const words = roster?.pendingText()
    if (words)
      roster?.announce(words)
  },
})

/**
 * 玻璃跟着宿主走：提示条是 CSS 在动（堆叠的过渡、拖动），没人告诉玻璃。
 * 引擎每帧量一遍宿主，位置变了就派 `glass-measure`，于是它在这一帧就画在新位置。
 * 停稳四分之一秒后停表；下一次 `transitionrun` / 按下 / 拖动再叫醒。
 */
function follow() {
  const el = root.value
  if (el)
    followGlass(el)
}

onMounted(() => {
  watchSize()
  follow()
  // 三帧到位：放开过渡 → 再给终点。中间那帧让浏览器记住起点。
  requestAnimationFrame(() => {
    phase.value = 1
    requestAnimationFrame(() => {
      phase.value = 2
    })
  })
})

onBeforeUnmount(stopSize)

// 标记离开之后，等离场动画放完再叫队列把自己移除。
watch(() => props.item.leaving, (leaving) => {
  if (!leaving)
    return
  window.setTimeout(emit, TOAST_LEAVE.time * 1000 + 60, 'gone', props.item.id)
})
</script>

<template>
  <div
    ref="root"
    class="lg-toast"
    data-glass-host
    data-glass-toast=""
    :data-behind="behind ? '' : undefined"
    :data-swiping="swiping ? '' : undefined"
    :data-leaving="item.leaving ? '' : undefined"
    :style="toastStyle"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
    @pointerenter="hold(true)"
    @pointerleave="hold(false)"
    @focusin="hold(true)"
    @focusout="hold(false)"
    @transitionrun="follow"
  >
    <!-- 玻璃层必须是宿主的第一个子元素。 -->
    <GlassLayer
      material="clear"
      :surface="surface"
      :tint="tint"
      :blur="blur"
      :swell="false"
      :pull="false"
      :slack="TOAST_SLACK"
      :optics="mergedOptics"
    />

    <!-- 玻璃下面垫一层软影：提示条是从页面上浮起来的。 -->
    <span class="lg-toast__shadow" aria-hidden="true" />

    <div class="lg-toast__inner">
      <!-- 自己的渲染：整块内容交出去（部件仍可用，它们从上下文取这一条）。 -->
      <slot v-if="$slots.default" />
      <template v-else>
        <slot name="icon">
          <span v-if="item.type !== 'default'" class="lg-toast__icon">
            <svg
              v-if="item.type === 'success'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" opacity="0.35" />
              <path d="M8 12.5l2.75 2.75L16 9.5" />
            </svg>
            <svg
              v-else-if="item.type === 'info'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" opacity="0.35" />
              <path d="M12 11v5.5M12 7.75v.01" />
            </svg>
            <svg
              v-else-if="item.type === 'warning'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M12 4.5l8.5 14.5h-17z" opacity="0.35" />
              <path d="M12 10.5v3.75M12 16.9v.01" />
            </svg>
            <svg
              v-else-if="item.type === 'error'"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" opacity="0.35" />
              <path d="M9 9l6 6M15 9l-6 6" />
            </svg>
            <svg
              v-else
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" opacity="0.2" />
              <path d="M21 12a9 9 0 0 0-9-9">
                <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.9s" repeatCount="indefinite" />
              </path>
            </svg>
          </span>
        </slot>

        <div class="lg-toast__body">
          <GlassToastTitle />
          <GlassToastDescription />
        </div>

        <GlassToastClose />
        <GlassToastAction />
      </template>
    </div>

    <button
      type="button"
      class="lg-toast__corner"
      aria-label="关闭"
      @click.stop="emit('dismiss', item.id)"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.75"
        stroke-linecap="round"
        style="width: 10px; height: 10px; pointer-events: none;"
      >
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  </div>
</template>
