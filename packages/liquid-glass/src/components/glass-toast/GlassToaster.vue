<script setup lang="ts">
import type { GlassToasterProps } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { canGather, GATHER, gatherPage } from '../../sweep/glass-gather'
import GlassButton from '../glass-button/GlassButton.vue'
import { cName, glassToastCssr } from './glass-toast.cssr'
import GlassToast from './GlassToast.vue'
import { TOAST_ARRIVE, TOAST_BLUR, TOAST_GAP, TOAST_HAZE, TOAST_HEAD, TOAST_LEAD, TOAST_TINT, toastHazeLayers } from './toast-motion'
import { toastStore } from './toast-store'

defineOptions({ name: 'GlassToaster' })

const props = withDefaults(defineProps<GlassToasterProps>(), {
  toaster: undefined,
  side: 'top',
  align: 'end',
  offset: 16,
  maxVisible: 3,
  expanded: false,
  title: '',
  labels: undefined,
  tint: TOAST_TINT,
  blur: TOAST_BLUR,
  surface: undefined,
  optics: undefined,
  gather: true,
  class: '',
})

useStyle(cName, glassToastCssr())

const store = computed(() => props.toaster ?? toastStore)
const region = useTemplateRef<HTMLElement>('region')
/** 点开成一摞列表；再来新的一条、或只剩一条时自己合上。 */
const listed = ref(false)
/** 每条量到的高度，按 id 存：条数增减不会错位。 */
const sizes = ref<Record<string, number>>({})

const items = computed(() => store.value.items.slice(0, props.maxVisible))
const count = computed(() => store.value.items.length)
const open = computed(() => props.expanded || (listed.value && count.value > 1))
const head = computed(() => open.value && count.value > 1)
/** 一摞里最新那条的高度：整个容器的基准。 */
const front = computed(() => {
  const first = items.value[0]
  return first ? sizes.value[first.id] ?? 0 : 0
})

/**
 * 每条往下挪多少、缩多少：
 * 一摞时往屏幕内侧每层退 10px、缩 5%；展开时按各自高度依次往下排，头部空出 `TOAST_HEAD`。
 */
const places = computed(() => {
  const list = items.value
  const shift: number[] = []
  const scale: number[] = []
  // 一摞：最新的贴着屏幕边站，旧的往屏幕内侧退，每层让出 10px、缩 5%。
  const inward = props.side === 'top' ? 1 : -1
  if (!open.value) {
    list.forEach((_, i) => {
      shift.push(inward * i * 10)
      scale.push(1 - i * 0.05)
    })
    return { shift, scale }
  }
  // 展开：贴着屏幕边的那条不动，往内侧依次排开；头部永远在最内侧，也就是列表顶。
  if (props.side === 'top') {
    let cursor = TOAST_HEAD
    list.forEach((item) => {
      shift.push(cursor)
      scale.push(1)
      cursor += (sizes.value[item.id] ?? 0) + TOAST_GAP
    })
    return { shift, scale }
  }
  let used = 0
  list.forEach((item) => {
    shift.push(-used)
    scale.push(1)
    used += (sizes.value[item.id] ?? 0) + TOAST_GAP
  })
  return { shift, scale }
})

/** 容器高度：一摞等于最新那条，展开等于头部加上全部条目。 */
const listHeight = computed(() => {
  if (!open.value)
    return front.value
  const total = items.value.reduce((sum, item) => sum + (sizes.value[item.id] ?? 0), 0)
  return TOAST_HEAD + total + Math.max(0, items.value.length - 1) * TOAST_GAP
})

const regionStyle = computed<Record<string, string>>(() => {
  const edge = `${Math.max(0, props.offset)}px`
  const place: Record<string, string> = {
    inset: 'auto',
    [props.side]: `calc(env(safe-area-inset-${props.side}, 0px) + ${edge})`,
  }
  if (props.align === 'center') {
    place.left = '50%'
    place.translate = '-50% 0'
  }
  else if (props.align === 'start') {
    place.insetInlineStart = `calc(env(safe-area-inset-left, 0px) + ${edge})`
  }
  else {
    place.insetInlineEnd = `calc(env(safe-area-inset-right, 0px) + ${edge})`
  }
  return place
})

/** 等页面倾身的那段：聚集开着才有，否则提示条立刻到场。 */
const wait = computed(() => (props.gather && canGather() ? TOAST_LEAD + Math.round(GATHER.in * TOAST_ARRIVE.wait) : 0))

function onMeasure(id: string, height: number) {
  if (sizes.value[id] === height)
    return
  sizes.value = { ...sizes.value, [id]: height }
}

function dismiss(id: string) {
  store.value.dismiss(id)
}

function hold(id: string, held: boolean) {
  store.value.hold(id, held)
}

/** 离场动画放完了：这才从队列里移除，条数与位置这时才变。 */
function gone(id: string) {
  store.value.remove(id)
  prune()
  if (count.value < 2)
    listed.value = false
}

function prune() {
  const live = new Set(store.value.items.map(item => item.id))
  const next: Record<string, number> = {}
  for (const [id, height] of Object.entries(sizes.value)) {
    if (live.has(id))
      next[id] = height
  }
  sizes.value = next
}

/** 一摞也可以点开：按在提示条上（不是按在按钮上、不是刚拖完）就展开。 */
let down: { x: number, y: number } | null = null

function onPointerDown(event: PointerEvent) {
  down = { x: event.clientX, y: event.clientY }
}

function onClick(event: MouseEvent) {
  if (open.value || count.value < 2)
    return
  if ((event.target as Element).closest('button, a, input, textarea, select'))
    return
  if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6)
    return
  listed.value = true
}

/** 键盘焦点进来也展开：否则最新那条后面的提示够不着。 */
function onFocusIn(event: FocusEvent) {
  if (!open.value && count.value > 1 && (event.target as Element).matches(':focus-visible'))
    listed.value = true
}

// 每到一条新的，就让页面朝它倾身一下（只有最新那条才配得上这次倾身）。
let releaseGather: (() => void) | null = null
let gatherTimer = 0

function lean() {
  if (!props.gather || !canGather())
    return
  const el = region.value
  const first = items.value[0]
  if (!el || !first)
    return
  window.clearTimeout(gatherTimer)
  gatherTimer = window.setTimeout(() => {
    const box = el.getBoundingClientRect()
    const height = sizes.value[first.id] ?? 0
    const y = props.side === 'top'
      ? box.top + height / 2
      : box.bottom - height / 2
    releaseGather = gatherPage({ x: box.left + box.width / 2, y }, { skip: node => node === el, haze: TOAST_ARRIVE.haze })
  }, TOAST_LEAD)
}

const stopWatch = store.value.subscribe(() => {
  lean()
  if (count.value < 2)
    listed.value = false
})
watch(() => props.expanded, (value) => {
  if (value)
    listed.value = true
})

// ── 同一个位置只留一个队列 ────────────────────────────────────────────────
// 每个 `GlassToaster` 在页面上占一个位置（`side` + `align`）。别处的位置来了一条新提示，
// 这里就把自己的请走：屏幕上同时只有一处有消息。
const stands = new Set<{ place: string, store: typeof toastStore, seen: Set<string>, stop: () => void }>()
const place = computed(() => `${props.side} ${props.align}`)

onMounted(() => {
  const stand = {
    place: place.value,
    store: store.value,
    seen: new Set(store.value.items.map(item => item.id)),
    stop: () => {},
  }
  stand.stop = store.value.subscribe(() => {
    const ids = store.value.items.map(item => item.id)
    const arrived = ids.some(id => !stand.seen.has(id))
    stand.seen = new Set(ids)
    if (!arrived)
      return
    for (const other of stands) {
      if (other.place !== stand.place && other.store !== store.value && other.store.items.length)
        other.store.dismiss()
    }
  })
  stands.add(stand)
})

onBeforeUnmount(() => {
  stopWatch()
  window.clearTimeout(gatherTimer)
  releaseGather?.()
  for (const stand of stands) {
    if (stand.store === store.value && stand.place === place.value) {
      stand.stop()
      stands.delete(stand)
      break
    }
  }
})

/** 列表头那层磨砂：按行两侧被屏幕切掉多少，算出每层的遮罩。 */
const cut = ref({ left: 0, right: 0 })
const headEl = useTemplateRef<HTMLElement>('headEl')

function measureCut() {
  const el = headEl.value
  if (!el)
    return
  const reach = Math.max(0, TOAST_HAZE.x)
  const box = el.getBoundingClientRect()
  const left = Math.max(0, Math.ceil(reach - box.left))
  const right = Math.max(0, Math.ceil(reach - (document.documentElement.clientWidth - box.right)))
  if (cut.value.left !== left || cut.value.right !== right)
    cut.value = { left, right }
}

const haze = computed(() => toastHazeLayers(props.blur, cut.value))

watch(head, () => {
  if (head.value)
    window.requestAnimationFrame(measureCut)
}, { flush: 'post' })

onMounted(() => {
  window.addEventListener('resize', measureCut)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', measureCut)
})
</script>

<template>
  <Teleport to="body">
    <div
      ref="region"
      class="lg-toaster"
      :class="props.class"
      :data-side="side"
      role="region"
      aria-label="通知"
      :style="regionStyle"
      @pointerdown="onPointerDown"
      @click="onClick"
      @focusin="onFocusIn"
    >
      <div class="lg-toaster__list" :style="{ height: `${listHeight}px` }">
        <GlassToast
          v-for="(item, i) in items"
          :key="item.id"
          :item="item"
          :index="i"
          :shift="places.shift[i] ?? 0"
          :scale="places.scale[i] ?? 1"
          :behind="!open && i > 0"
          :front="front"
          :wait="wait"
          :tint="tint"
          :blur="blur"
          :surface="surface"
          :optics="optics"
          @measure="onMeasure"
          @dismiss="dismiss"
          @gone="gone"
          @hold="hold"
        />
      </div>

      <!-- 列表头：名字 + 收起 + 全部清除。它站在区域里，所以指针停在上面的那段时间，提示条的表也停着。 -->
      <div
        v-if="count > 1"
        ref="headEl"
        class="lg-toaster__head"
        :data-shown="head ? 'true' : 'false'"
        :inert="!head"
      >
        <span
          aria-hidden="true"
          class="lg-toaster__haze"
          :style="{ top: `-${TOAST_HAZE.top}px`, bottom: `-${TOAST_HAZE.bottom}px`, left: `${cut.left - TOAST_HAZE.x}px`, right: `${cut.right - TOAST_HAZE.x}px` }"
        >
          <span
            v-for="(layer, i) in haze"
            :key="i"
            class="lg-toaster__haze-layer"
            :style="{ backdropFilter: layer.blur, WebkitBackdropFilter: layer.blur, maskImage: layer.mask, WebkitMaskImage: layer.mask, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }"
          />
        </span>
        <div class="lg-toaster__row">
          <span class="lg-toaster__name">{{ title }}</span>
          <GlassButton
            v-if="!expanded"
            size="sm"
            :tint="1"
            :pull="false"
            :aria-label="labels?.less ?? '收起'"
            @click.stop="listed = false"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              style="width: 12px; height: 12px;"
            >
              <path :d="side === 'top' ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'" />
            </svg>
          </GlassButton>
          <GlassButton
            size="sm"
            :tint="1"
            :pull="false"
            :aria-label="labels?.clear ?? '全部清除'"
            @click.stop="store.dismiss()"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              style="width: 12px; height: 12px;"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </GlassButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>
