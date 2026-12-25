<script setup lang="ts">
import type { GlassToasterProps, GlassToastItem } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { canGather, GATHER, gatherPage } from '../../sweep/glass-gather'
import GlassButton from '../glass-button/GlassButton.vue'
import { GlassReveal } from '../glass-layer'
import { cName, glassToastCssr } from './glass-toast.cssr'
import GlassToast from './GlassToast.vue'
import { provideToaster } from './toast-context'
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
  ariaLabel: '',
  labels: undefined,
  tint: TOAST_TINT,
  blur: TOAST_BLUR,
  surface: undefined,
  optics: undefined,
  gather: true,
  shortcut: 'F6',
  pendingAnnouncement: '',
  container: 'body',
  class: '',
})

useStyle(cName, glassToastCssr())

const store = computed(() => props.toaster ?? toastStore)
const region = useTemplateRef<HTMLElement>('region')
/** 点开成一摞列表；再来新的一条、或只剩一条时自己合上。 */
const listed = ref(false)
/** 每条量到的高度，按 id 存：条数增减不会错位。 */
const sizes = ref<Record<string, number>>({})

/**
 * 摆出来的那几条：一摞里最多 `maxVisible` 条（未在离开的），
 * 正在离开的也留着——它要走完离场动画，条数与位置这时才变。
 */
const items = computed(() => {
  const list = store.value.items
  const staying = new Set(list.filter(item => !item.leaving).slice(0, Math.max(1, props.maxVisible)).map(item => item.id))
  return list.filter(item => staying.has(item.id) || item.leaving)
})
const count = computed(() => store.value.items.length)
/** 还在显示的那几条：离场中的不算（头部是否露脸按这个数）。 */
const staying = computed(() => items.value.filter(item => !item.leaving).length)
const open = computed(() => props.expanded || (listed.value && count.value > 1))
const head = computed(() => open.value && staying.value > 1)
/** 头部在条数掉到 1 之后再留一会儿：淡出去，而不是被拔掉。 */
const kept = ref(false)
let keptTimer = 0
watch(count, (n) => {
  if (n > 1) {
    window.clearTimeout(keptTimer)
    kept.value = true
    return
  }
  window.clearTimeout(keptTimer)
  keptTimer = window.setTimeout(() => {
    kept.value = false
  }, 320)
})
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
    // 底边时：展开成列表要算上头部，一摞时最新那条压在后面几条之上（每条让 10px）。
    const behind = Math.max(0, count.value - 1)
    const y = props.side === 'top'
      ? box.top + height / 2
      : open.value
        ? box.top + TOAST_HEAD + height / 2
        : box.bottom - behind * 10 - height / 2
    releaseGather = gatherPage({ x: box.left + box.width / 2, y }, { skip: node => node === el, haze: TOAST_ARRIVE.haze })
  }, TOAST_LEAD)
}

// ── 读屏播报 ────────────────────────────────────────────────────────────────
// 一条新的到来（或一条更新了内容）就说一遍：先清空再写，同一句话再说一次才会重读。
const live = ref('')
let liveTimer = 0
let spoken = ''

/** 让读屏说一句：先清空再写，同一句话再说一次才会重读。 */
function say(text: string) {
  if (!text || text === spoken)
    return
  spoken = text
  live.value = ''
  window.clearTimeout(liveTimer)
  liveTimer = window.setTimeout(() => {
    live.value = text
  }, 60)
}

function announce(item: GlassToastItem | undefined) {
  if (!item)
    return
  say([item.title, item.description].filter(Boolean).join('，'))
}

const stopWatch = store.value.subscribe(() => {
  lean()
  announce(items.value[0])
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
  window.clearTimeout(liveTimer)
  window.clearTimeout(keptTimer)
  window.removeEventListener('keydown', onKeydown)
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

/** 区域给读屏的名字：`ariaLabel` 优先，其次列表头的名字，都没有就是「通知」。 */
const label = computed(() => props.ariaLabel || props.title || '通知')

/** 指针/焦点停在这一摞上（含列表头）时，所有条目都停表：手还没伸到就消失最气人。 */
function holdAll(held: boolean) {
  for (const item of store.value.items)
    store.value.hold(item.id, held)
}

/** 焦点在头部几个按钮之间挪不算离开。 */
function onHeadFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null
  if (next && headEl.value?.contains(next))
    return
  holdAll(false)
}

/** 头部的「全部清除」被够到：两个按钮换脸（收起折成箭头、叉展开成字）。 */
const reaching = ref(false)

function onReachFocus(event: FocusEvent) {
  if ((event.target as Element)?.matches(':focus-visible'))
    reaching.value = true
}

/**
 * 键盘：Escape 请走最新一条；F6 把焦点送进这一摞（开着列表先落到列表头，否则落到最新那条的关闭钮）。
 * （上游这两件在 UI SDK 里，这里自己按同一口径做。）
 */
function onKeydown(event: KeyboardEvent) {
  if (!count.value)
    return
  const el = region.value
  const mine = el?.contains(document.activeElement) ?? false
  if (event.key === 'Escape') {
    // 页面上有好几处都有消息时，只请走焦点所在（或唯一）的那一处。
    const others = Array.from(document.querySelectorAll('.lg-toaster'))
      .filter(other => other !== el && other.querySelector('.lg-toast'))
    if (!mine && others.length)
      return
    const front = items.value[0]
    if (front && !front.leaving) {
      event.preventDefault()
      store.value.dismiss(front.id)
    }
    return
  }
  if (props.shortcut && event.key === props.shortcut && el) {
    const target = el.querySelector<HTMLElement>('.lg-toaster__head[data-shown="true"] button')
      ?? el.querySelector<HTMLElement>('.lg-toast:not([data-behind]) .lg-toast__corner')
    if (target) {
      event.preventDefault()
      target.focus({ preventScroll: true })
    }
  }
}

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

// 队列层：读屏播报用的那一句，以及动作在跑时该说的话（`pendingAnnouncement`）。
provideToaster({
  announce: say,
  pendingText: () => props.pendingAnnouncement,
})

/** 这一摞挂到哪儿：默认 `body`，可以给选择器或元素。 */
const mountTo = computed(() => props.container || 'body')

watch(head, () => {
  if (head.value)
    window.requestAnimationFrame(measureCut)
}, { flush: 'post' })

onMounted(() => {
  window.addEventListener('resize', measureCut)
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', measureCut)
})
</script>

<template>
  <Teleport :to="mountTo">
    <div
      ref="region"
      class="lg-toaster"
      :class="props.class"
      :data-side="side"
      data-glass-skip
      role="region"
      :aria-label="label"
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
          :wait="i === 0 ? wait : 0"
          :tint="tint"
          :blur="blur"
          :surface="surface"
          :optics="optics"
          @measure="onMeasure"
          @dismiss="dismiss"
          @gone="gone"
          @hold="hold"
        >
          <template v-if="$slots.toast" #default>
            <slot name="toast" :item="item" :index="i" />
          </template>
        </GlassToast>
      </div>

      <!-- 读屏播报：新来的那条说一遍（这一格看不见，但它在）。 -->
      <div class="lg-toaster__live" aria-live="polite" aria-atomic="true">
        {{ live }}
      </div>

      <!-- 列表头：名字 + 收起 + 全部清除。它站在区域里，所以指针停在上面的那段时间，提示条的表也停着。 -->
      <div
        v-if="count > 1 || kept"
        ref="headEl"
        class="lg-toaster__head"
        :data-shown="head ? 'true' : 'false'"
        :inert="!head"
        @pointerenter="holdAll(true)"
        @pointerleave="holdAll(false)"
        @focusin="holdAll(true)"
        @focusout="onHeadFocusOut"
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
            :style="{ paddingInline: reaching ? '10px' : '14px', transition: 'padding-inline .3s ease-out' }"
            @click.stop="listed = false"
          >
            <!-- 一动不动时它是那个词（收起 / 折回一摞），指针够到清除时才折回箭头（上游的 Face at="rest"）。 -->
            <GlassReveal :shown="!reaching">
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
              <template #word>
                {{ labels?.less ?? '收起' }}
              </template>
            </GlassReveal>
          </GlassButton>
          <GlassButton
            size="sm"
            :tint="1"
            :pull="false"
            :aria-label="labels?.clear ?? '全部清除'"
            :style="{ paddingInline: reaching ? '14px' : '10px', transition: 'padding-inline .3s ease-out' }"
            @click.stop="store.dismiss()"
            @pointerenter="reaching = true"
            @pointerleave="reaching = false"
            @focus="onReachFocus"
            @blur="reaching = false"
          >
            <!-- 平时是叉，指针或焦点够到时展开成词（上游的 Face at="reach"）。 -->
            <GlassReveal :shown="reaching">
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
              <template #word>
                {{ labels?.clear ?? '全部清除' }}
              </template>
            </GlassReveal>
          </GlassButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>
