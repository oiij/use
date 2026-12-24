<script setup lang="ts">
import type { GlassTempo } from '../../engine/engine'
import type { GlassMaterial, GlassOptics, GlassSurface } from '../glass-layer'
import type { GlassSearchItem, GlassSearchLayer } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue'
import { getGlassEngine, glassTempo, onGlassTempo, stepSpring } from '../../engine/engine'
import { prefersReducedMotion } from '../../internal/reduced-motion'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import { cName, glassSearchCssr } from './glass-search.cssr'

defineOptions({ name: 'GlassSearch', inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** 要搜索的层，按顺序排列；层里的 `items` 会被排序，`search` 的结果到达后并入 */
  layers: GlassSearchLayer[]
  /** 字段的无障碍名称 */
  label: string
  /** 空字段时的占位文案，放不下时会循环流动 */
  placeholder?: string
  /** 选中结果时调用；返回 Promise 时等它结束再清空查询 */
  action?: (item: GlassSearchItem, layer: GlassSearchLayer) => unknown
  /** 非受控模式的初始值 */
  defaultQuery?: string
  /** 初始只看这一层（层的 `value`），默认 `null` 看所有层 */
  defaultLayer?: string | null
  /** 空字段在聚焦或悬停下等待多久才冒出液滴（ms），默认 2000 */
  layersAfter?: number
  /** 挂载时播放入场动画（略大、带模糊），用于被召唤出来的字段 */
  arrive?: boolean
  /** 没有匹配时的提示，默认「没有结果」 */
  empty?: string
  /** 最多同时列出的结果数，默认 50 */
  limit?: number
  /** 玻璃外观，默认 `clear` */
  material?: GlassMaterial
  /** 用哪套玻璃：`frosted` / `hybrid` / `clear`，不写就是这颗引擎本来的清透玻璃（`liquid`）。 */
  surface?: GlassSurface | 'clear'
  /** 清透玻璃的底色覆盖程度（0–1），默认 0.74 */
  tint?: number
  /** 清透玻璃的磨砂程度（px），默认 3.5 */
  blur?: number
  /** 微调玻璃：底色、描边、磨砂、弯曲、光与阴影 */
  optics?: GlassOptics
  /** 快慢：`quick` 用 250ms 开 / 200ms 关，不传跟随页面 */
  tempo?: GlassTempo
}>(), {
  defaultQuery: '',
  defaultLayer: null,
  layersAfter: 2000,
  arrive: false,
  empty: '没有结果',
  limit: 50,
  material: 'clear',
  tint: 0.74,
  blur: 3.5,
})

const emit = defineEmits<{
  queryChange: [query: string]
  layerChange: [layer: string | null]
  action: [item: GlassSearchItem, layer: GlassSearchLayer]
}>()

const queryModel = defineModel<string>('query')

const attrs = useAttrs()

useStyle(cName, glassSearchCssr())

/** 字段高度，也是液滴的直径。引擎最多画四颗液滴。 */
const HEIGHT = 48
const DROPLETS = 4
const GAP = 8
const BODY_MIN = 120
const MELT_MS = 91
const FLOW_SPEED = 44
const FLOW_GAP = 40
const ARRIVE_MS = 149
const ARRIVE_SCALE = 1.1

// 字段长高与收回的弹簧：数值与上游一致，是外观的一部分
const SEARCH = {
  opening: { mass: 7, stiffness: 586, damping: 132 },
  closing: { mass: 4, stiffness: 307, damping: 132 },
  rowMs: 500,
  rowBackMs: 248,
}
type SearchTiming = Pick<typeof SEARCH, 'opening' | 'closing' | 'rowMs' | 'rowBackMs'>
const SEARCH_QUICK: SearchTiming = {
  opening: { mass: 1, stiffness: 545, damping: 47 },
  closing: { mass: 1, stiffness: 841, damping: 58 },
  rowMs: 250,
  rowBackMs: 200,
}

// 两端的渐隐遮罩：流动的占位文案不被生硬切断
const FLOW_FADE = 'linear-gradient(to right, transparent, #000 14px, #000 calc(100% - 14px), transparent)'
const FLOW_MASK = { maskImage: FLOW_FADE, WebkitMaskImage: FLOW_FADE }

// 与 GlassInput 同一套玻璃：磨砂面、细描边、强饱和与卡片阴影
const OPTICS: GlassOptics = {
  outlineColor: '#000000',
  outlineAlpha: 0.13,
  outlineWidth: 0.85,
  inner: 0.25,
  reflection: 0.25,
  caustic: 0.25,
  rim: 0.75,
  mirror: 0.25,
  saturation: 2,
  shadow: 1.74,
  shadowSoftness: 4.17,
  shadowOffset: 1.82,
  shadowFlush: true,
}

const glassOptics = computed<GlassOptics>(() => ({
  ...OPTICS,
  ...props.optics,
  dark: {
    ...OPTICS.dark,
    ...props.optics?.dark,
  },
}))

const pageTempo = ref(glassTempo())
onGlassTempo(() => {
  pageTempo.value = glassTempo()
})
const timing = computed<SearchTiming>(() => ((props.tempo ?? pageTempo.value) === 'quick' ? SEARCH_QUICK : SEARCH))
const reduced = prefersReducedMotion

const inner = ref(props.defaultQuery)
const query = computed(() => queryModel.value ?? inner.value)
const layerValue = ref<string | null>(props.defaultLayer)
const chosen = computed(() => props.layers.find(layer => layer.value === layerValue.value) ?? null)
// 在查找：有输入，或选定了一层（它列出自己有的结果）
const active = computed(() => query.value !== '' || chosen.value !== null)

function type(next: string) {
  inner.value = next
  queryModel.value = next
  emit('queryChange', next)
}

const hostEl = ref<HTMLElement | null>(null)
const clipEl = ref<HTMLElement | null>(null)
const bodyEl = ref<HTMLElement | null>(null)
const inputEl = ref<HTMLInputElement | null>(null)
const roomEl = ref<HTMLElement | null>(null)
const sizerEl = ref<HTMLElement | null>(null)

const uid = useId()
const listId = `lg-search-list-${uid}`
const optionId = (index: number) => `${listId}-${index}`

function focusInput() {
  inputEl.value?.focus()
}

function blurInput() {
  inputEl.value?.blur()
}

function pick(next: string | null) {
  layerValue.value = next
  emit('layerChange', next)
  focusInput()
}

// 层里需要等待的来源：输入或层一变就中止上一次，结果到达后才并入列表
const remote = ref<Record<string, GlassSearchItem[]>>({})
const waiting = ref(0)

watch([query, layerValue, active], (_next, _prev, onCleanup) => {
  if (!active.value) {
    remote.value = {}
    return
  }
  const asked = props.layers.filter(layer => layer.search && (!layerValue.value || layer.value === layerValue.value))
  if (!asked.length)
    return
  const abort = new AbortController()
  let live = true
  waiting.value = asked.length
  for (const layer of asked) {
    Promise.resolve()
      .then(() => layer.search!(query.value, abort.signal))
      .then(
        (items) => {
          if (live)
            remote.value = { ...remote.value, [layer.value]: items }
        },
        () => {},
      )
      .finally(() => {
        if (live)
          waiting.value -= 1
      })
  }
  onCleanup(() => {
    live = false
    abort.abort()
    waiting.value = 0
  })
})

// 字母不带大小写与变音（ç = c、İ = i），「sik」也能找到「Şikâyet」
function fold(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036F]/g, '')
    .replace(/ı/g, 'i')
    .toLowerCase()
}

/** 相关度：0 为不匹配。label 开头最重，其次是词首、包含，最后是 keywords。 */
function rank(item: GlassSearchItem, typed: string): number {
  if (!typed)
    return 1
  const text = fold(item.label)
  if (text.startsWith(typed))
    return 5
  if (text.split(/[\s\-_./]+/).some(word => word.startsWith(typed)))
    return 4
  if (text.includes(typed))
    return 3
  if (item.keywords?.some(word => fold(word).includes(typed)))
    return 2
  return 0
}

type Row = { key: string, item: GlassSearchItem, layer: GlassSearchLayer }

const found = computed<{ rows: Row[], answered: Set<string> }>(() => {
  if (!active.value)
    return { rows: [], answered: new Set() }
  const typed = fold(query.value.trim())
  const seen = new Set<string>()
  const all: { row: Row, score: number }[] = []
  for (const layer of props.layers) {
    if (chosen.value && layer !== chosen.value)
      continue
    const own = (layer.items ?? []).map(item => ({ item, score: rank(item, typed) }))
    // 自己查过的层已经匹配过：它的结果只排序
    const sent = (remote.value[layer.value] ?? []).map(item => ({ item, score: Math.max(1, rank(item, typed)) }))
    for (const { item, score } of [...own, ...sent]) {
      const key = `${layer.value}:${item.value}`
      if (score <= 0 || seen.has(key))
        continue
      seen.add(key)
      all.push({ row: { key, item, layer }, score })
    }
  }
  // 分高的在前，同分保持层的顺序；有结果但被 limit 截掉的层也算「答过」
  all.sort((a, b) => b.score - a.score)
  return {
    rows: all.slice(0, Math.max(1, props.limit)).map(entry => entry.row),
    answered: new Set(all.map(entry => entry.row.layer.value)),
  }
})

const rows = computed(() => found.value.rows)
// 答过的层排成标签，点一下只看这一层
const chips = computed(() => (chosen.value ? [] : props.layers.filter(layer => found.value.answered.has(layer.value))))
const top = computed(() => rows.value[0])
// 最好的结果补全输入：以它开头时，剩下的部分写在后面
const completion = computed(() => {
  const best = top.value
  const typed = query.value
  if (!best || !typed || typed.length >= 32 || best.item.label.length <= typed.length)
    return ''
  return fold(best.item.label.slice(0, typed.length)) === fold(typed) ? best.item.label.slice(typed.length) : ''
})

const loading = computed(() => waiting.value > 0)
const open = computed(() => active.value && (rows.value.length > 0 || !loading.value))

// 收起时把最后一帧的结果留在玻璃里，让它被边缘切掉，而不是淡出
const leaving = ref(false)
const shown = ref<{ rows: Row[], chips: GlassSearchLayer[], root: boolean }>({ rows: [], chips: [], root: true })
watch([rows, chips, chosen, open], () => {
  if (open.value)
    shown.value = { rows: rows.value, chips: chips.value, root: !chosen.value }
}, { immediate: true })
watch(open, (next) => {
  if (!next)
    leaving.value = true
})

// 结果自身的高度：字段按它长高。宽度决定能冒出几颗液滴。
const bodyHeight = ref(0)
const width = ref(0)
const fit = computed(() => Math.min(DROPLETS, Math.floor((width.value - BODY_MIN) / (HEIGHT + GAP))))
const droplets = computed(() => (props.layers.length > 1 && fit.value > 1 ? props.layers.slice(0, fit.value) : []))
const room = computed(() => droplets.value.length * (HEIGHT + GAP))

// 空字段在聚焦或悬停下等够时间，才让层作为液滴从末端冒出来
const focused = ref(false)
const hovered = ref(false)
const rested = ref(false)
const waitable = computed(() => (focused.value || hovered.value) && !active.value && droplets.value.length > 0)

watch([waitable, () => props.layersAfter], ([ready], _prev, onCleanup) => {
  if (!ready) {
    rested.value = false
    return
  }
  const timer = setTimeout(() => {
    rested.value = true
  }, Math.max(0, props.layersAfter))
  onCleanup(() => clearTimeout(timer))
}, { immediate: true })

const apart = computed(() => waitable.value && rested.value)

// 液滴回吸时字段先等它回来再长高
const melting = ref(false)
watch(apart, (next, prev) => {
  if (next === prev)
    return
  melting.value = !next
})
watch(melting, (on, _prev, onCleanup) => {
  if (!on)
    return
  const timer = setTimeout(() => {
    melting.value = false
  }, MELT_MS)
  onCleanup(() => clearTimeout(timer))
})

// 占位文案是字段自己的文字（不是 input 的 placeholder），放不下时循环流动
const flow = ref(0)
const marqueeDuration = computed(() => `${((flow.value + FLOW_GAP) / Math.max(1, FLOW_SPEED)).toFixed(2)}s`)

const hostClasses = computed(() => {
  const hasOwn = /(?:^|\s)!?(?:w-|max-w-full)/.test(String(attrs.class ?? ''))
  return [
    hasOwn ? '' : 'lg-search--default-width',
    attrs.class,
  ]
})
const fieldStyle = computed(() => ({
  paddingRight: apart.value ? `${room.value + 8}px` : '14px',
  transitionDuration: `${apart.value ? timing.value.rowMs : timing.value.rowBackMs}ms`,
}))

// 除 class / style 外的属性都交给内部 input
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

// 字段的高度逐帧写在宿主上（先于玻璃绘制），玻璃照着这个尺寸画
const tall = { x: HEIGHT, v: 0 }
const goal = computed(() => HEIGHT + (open.value && !melting.value ? bodyHeight.value : 0))
let release: (() => void) | null = null
let raf = 0

function land() {
  const host = hostEl.value
  const clip = clipEl.value
  if (!host || !clip)
    return
  tall.x = goal.value
  tall.v = 0
  host.style.height = `${goal.value}px`
  clip.style.height = `${goal.value}px`
  host.dispatchEvent(new Event('glass-measure'))
  if (!open.value)
    leaving.value = false
}

function advance(dt: number): boolean {
  const host = hostEl.value
  const clip = clipEl.value
  if (!host || !clip)
    return false
  const { mass, stiffness, damping } = open.value ? timing.value.opening : timing.value.closing
  const m = Math.max(0.05, mass)
  const k = Math.max(1, stiffness)
  const moving = stepSpring(tall, goal.value, { omega: Math.sqrt(k / m), zeta: Math.max(0.05, damping) / (2 * Math.sqrt(k * m)) }, Math.min(dt, 1 / 30))
  // 切结果的高度比宿主慢一帧，玻璃迟到的那些帧里结果不会露到玻璃外面
  clip.style.height = host.style.height
  // 越过收起高度的回摆被顶住：字段不会被压薄成一条线
  host.style.height = `${Math.max(HEIGHT * 0.85, tall.x).toFixed(2)}px`
  host.dispatchEvent(new Event('glass-measure'))
  if (!moving)
    land()
  return moving
}

function stopDrive() {
  release?.()
  release = null
  if (raf)
    cancelAnimationFrame(raf)
  raf = 0
}

function startDrive() {
  stopDrive()
  const engine = getGlassEngine()
  if (engine) {
    let done = false
    const off = engine.drive(dt => !done && advance(dt))
    release = () => {
      done = true
      off()
    }
    return
  }
  let last = 0
  const tick = (now: number) => {
    const dt = last ? (now - last) / 1000 : 1 / 60
    last = now
    raf = advance(dt) ? requestAnimationFrame(tick) : 0
  }
  raf = requestAnimationFrame(tick)
}

watch([goal, open, timing], () => {
  if (typeof window === 'undefined')
    return
  // 打开时结果的高度可能刚变过：先量准，再决定是直接落位还是走弹簧
  if (open.value && bodyEl.value && bodyEl.value.offsetHeight !== bodyHeight.value) {
    bodyHeight.value = bodyEl.value.offsetHeight
    return
  }
  if (reduced()) {
    land()
    return
  }
  const growing = Math.abs(tall.v) > 0.5
  // 已经打开并停稳（或刚又数了一遍结果）：直接给新高度，打字时字段不会每一键都滑一下
  if (open.value && !growing && tall.x > HEIGHT + 0.5) {
    land()
    return
  }
  startDrive()
}, { flush: 'post' })

// 高亮与键盘
const highlight = ref(0)
watch(rows, (list) => {
  const index = list.findIndex(row => !row.item.disabled)
  highlight.value = index < 0 ? 0 : index
}, { immediate: true })

function move(step: number) {
  const list = rows.value
  const count = list.length
  if (!count)
    return
  let index = highlight.value
  for (let n = 0; n < count; n++) {
    index = (index + step + count) % count
    if (!list[index]?.item.disabled) {
      highlight.value = index
      return
    }
  }
}

function setEdge(last: boolean) {
  const list = rows.value
  if (!last) {
    const index = list.findIndex(row => !row.item.disabled)
    if (index >= 0)
      highlight.value = index
    return
  }
  for (let index = list.length - 1; index >= 0; index--) {
    if (!list[index]?.item.disabled) {
      highlight.value = index
      return
    }
  }
}

function run(row: Row) {
  if (row.item.disabled)
    return
  emit('action', row.item, row.layer)
  // 结果已找到：动作结束后字段清空（失败则保留文字）
  const result = props.action?.(row.item, row.layer)
  Promise.resolve(result).then(
    () => type(''),
    () => {},
  )
  focusInput()
}

function onKeydown(event: KeyboardEvent) {
  if (event.isComposing)
    return
  const input = event.currentTarget as HTMLInputElement
  const atEnd = input.selectionStart === query.value.length && input.selectionEnd === query.value.length
  if (completion.value && top.value && ((event.key === 'Tab' && !event.shiftKey) || (event.key === 'ArrowRight' && atEnd))) {
    event.preventDefault()
    type(top.value.item.label)
    return
  }
  switch (event.key) {
    case 'ArrowDown':
      if (!open.value)
        break
      event.preventDefault()
      move(1)
      break
    case 'ArrowUp':
      if (!open.value)
        break
      event.preventDefault()
      move(-1)
      break
    case 'Home': {
      if (!open.value)
        break
      event.preventDefault()
      setEdge(false)
      break
    }
    case 'End': {
      if (!open.value)
        break
      event.preventDefault()
      setEdge(true)
      break
    }
    case 'Enter': {
      if (!open.value)
        break
      const row = rows.value[highlight.value]
      if (!row)
        break
      event.preventDefault()
      run(row)
      break
    }
    case 'Backspace':
      if (query.value || !chosen.value)
        break
      event.preventDefault()
      pick(null)
      break
    default:
      break
  }
}

// Esc 在 window 的捕获阶段就截住：GlassDialog 等弹层在 document 上捕获监听，
// 只有比它更早一层，才能做到「先清输入、再放开选定的层」，不连带关掉外层
function onDocKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !active.value)
    return
  event.preventDefault()
  event.stopPropagation()
  if (query.value)
    type('')
  else
    pick(null)
}

// 只在真的「在查找」时占用 Esc，空字段上的 Esc 仍然交给外层的弹层
watch(active, (on) => {
  if (typeof window === 'undefined')
    return
  if (on)
    window.addEventListener('keydown', onDocKeydown, true)
  else
    window.removeEventListener('keydown', onDocKeydown, true)
}, { immediate: true })

function onPointerDown(event: PointerEvent) {
  const target = event.target as Element | null
  if (target?.closest('button, input, [role="option"]'))
    return
  event.preventDefault()
  focusInput()
}

function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null
  if (!next || !hostEl.value?.contains(next))
    focused.value = false
}

function onPointerEnter(event: PointerEvent) {
  if (event.pointerType === 'mouse')
    hovered.value = true
}

// 有结果的数量变化时播报一次（键盘用户看不到高亮之外的反馈）
const announced = ref('')
let announceTimer: ReturnType<typeof setTimeout> | undefined
watch([rows, loading, active], () => {
  clearTimeout(announceTimer)
  announceTimer = setTimeout(() => {
    announced.value = !active.value ? '' : loading.value ? '正在搜索' : `${rows.value.length} 个结果`
  }, 300)
}, { flush: 'post' })

const disposers: (() => void)[] = []

onMounted(() => {
  const host = hostEl.value
  const body = bodyEl.value
  if (host && body) {
    bodyHeight.value = body.offsetHeight
    width.value = host.offsetWidth
    const size = new ResizeObserver(() => {
      bodyHeight.value = body.offsetHeight
      width.value = host.offsetWidth
    })
    size.observe(body)
    size.observe(host)
    disposers.push(() => size.disconnect())
  }
  const box = roomEl.value
  const text = sizerEl.value
  if (box && text) {
    const measure = () => {
      flow.value = text.offsetWidth > box.clientWidth + 0.5 ? text.offsetWidth : 0
    }
    const room = new ResizeObserver(measure)
    room.observe(box)
    room.observe(text)
    measure()
    disposers.push(() => room.disconnect())
  }
  if (props.arrive && host) {
    if (reduced()) {
      host.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' })
      return
    }
    host.animate(
      [
        { opacity: 0, transform: `scale(${ARRIVE_SCALE})`, filter: 'blur(4px)' },
        { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' },
      ],
      { duration: ARRIVE_MS, easing: 'cubic-bezier(.2, .9, .3, 1.12)' },
    )
  }
})

onBeforeUnmount(() => {
  disposers.forEach(dispose => dispose())
  window.removeEventListener('keydown', onDocKeydown, true)
  stopDrive()
  clearTimeout(announceTimer)
})

defineExpose({
  /** 聚焦输入框 */
  focus: focusInput,
  /** 让输入框失焦 */
  blur: blurInput,
  /** 内部原生输入框 */
  input: inputEl,
})
</script>

<template>
  <div
    class="lg-search"
    :class="hostClasses"
    :style="attrs.style"
    @focusin="focused = true"
    @focusout="onFocusOut"
    @pointerenter="onPointerEnter"
    @pointerleave="hovered = false"
  >
    <div
      ref="hostEl"
      data-glass-host
      class="lg-search__host"
      :class="[`lg-search__host--${material}`, { 'lg-search__host--open': open || leaving }]"
      :data-state="open ? 'open' : 'closed'"
      @pointerdown="onPointerDown"
    >
      <GlassLayer
        :material="material"
        :surface="surface"
        :tint="tint"
        :blur="blur"
        :swell="false"
        :rest-height="HEIGHT"
        :droplet="droplets.length ? (apart ? 'apart' : 'merged') : 'none'"
        :optics="glassOptics"
      />

      <div ref="clipEl" class="lg-search__clip">
        <div class="lg-search__field" :style="fieldStyle">
          <span class="lg-search__lens" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </span>

          <button
            v-if="chosen"
            type="button"
            class="lg-search__chosen"
            :aria-label="chosen.label"
            aria-pressed="true"
            @click="pick(null)"
          >
            <span class="lg-search__glyph" aria-hidden="true">
              <component :is="chosen.icon" />
            </span>
            {{ chosen.label }}
          </button>

          <div ref="roomEl" class="lg-search__room">
            <input
              ref="inputEl"
              v-bind="inputAttrs"
              class="lg-search__input"
              :value="query"
              :placeholder="placeholder"
              role="combobox"
              :aria-label="label"
              :aria-expanded="open"
              :aria-controls="listId"
              :aria-activedescendant="open && rows.length ? optionId(highlight) : undefined"
              aria-autocomplete="list"
              autocomplete="off"
              autocorrect="off"
              spellcheck="false"
              enterkeyhint="search"
              @input="type(($event.target as HTMLInputElement).value)"
              @keydown="onKeydown"
            >

            <span
              v-if="placeholder"
              class="lg-search__placeholder"
              aria-hidden="true"
              :style="flow && !query ? FLOW_MASK : undefined"
            >
              <span ref="sizerEl" class="lg-search__sizer">{{ placeholder }}</span>
              <template v-if="!query">
                <span
                  v-if="flow"
                  data-glass-marquee
                  class="lg-search__marquee"
                  :style="{ '--glass-marquee-duration': marqueeDuration }"
                >
                  <span class="lg-search__chunk">{{ placeholder }}</span>
                  <span class="lg-search__chunk">{{ placeholder }}</span>
                </span>
                <template v-else>{{ placeholder }}</template>
              </template>
            </span>

            <span v-if="completion" class="lg-search__completion" aria-hidden="true">
              <span class="lg-search__ghost">{{ query }}</span>
              <span class="lg-search__rest">{{ completion }}</span>
              <span class="lg-search__from"> — {{ top?.layer.label }}</span>
            </span>
          </div>

          <span v-if="open && top && !melting" :key="top.key" class="lg-search__match" aria-hidden="true">
            <component :is="top.item.icon ?? top.layer.icon" />
          </span>
        </div>

        <div ref="bodyEl" class="lg-search__body">
          <div v-if="open || leaving" class="lg-search__rule" aria-hidden="true" />

          <div v-if="(open || leaving) && shown.chips.length > 1" class="lg-search__chips">
            <button
              v-for="layer in shown.chips"
              :key="layer.value"
              type="button"
              class="lg-search__chip"
              aria-pressed="false"
              :tabindex="open ? 0 : -1"
              @click="pick(layer.value)"
            >
              <span class="lg-search__glyph" aria-hidden="true">
                <component :is="layer.icon" />
              </span>
              {{ layer.label }}
            </button>
          </div>

          <div
            :id="listId"
            class="lg-search__list"
            :class="{ 'lg-search__list--idle': !open }"
            :role="open ? 'listbox' : undefined"
            :aria-hidden="open ? undefined : 'true'"
          >
            <div
              v-for="(row, index) in open ? rows : (leaving ? shown.rows : [])"
              :id="optionId(index)"
              :key="row.key"
              class="lg-search__option"
              :class="{
                'lg-search__option--active': index === (open ? highlight : 0),
                'lg-search__option--disabled': row.item.disabled,
              }"
              :role="open ? 'option' : undefined"
              :aria-selected="open ? index === highlight : undefined"
              :aria-disabled="row.item.disabled || undefined"
              @pointerdown.prevent
              @pointermove="open && !row.item.disabled && (highlight = index)"
              @click="open && run(row)"
            >
              <span class="lg-search__glyph" aria-hidden="true">
                <component :is="row.item.icon ?? row.layer.icon" />
              </span>
              <span class="lg-search__line">
                <span class="lg-search__label">{{ row.item.label }}</span>
                <span v-if="row.item.description" class="lg-search__desc">{{ row.item.description }}</span>
              </span>
              <span v-if="shown.root" class="lg-search__from-layer">{{ row.layer.label }}</span>
            </div>
          </div>

          <div v-if="open && !loading && !rows.length" class="lg-search__empty">
            <slot name="empty">
              {{ empty }}
            </slot>
          </div>
        </div>
      </div>

      <button
        v-for="(layer, index) in droplets"
        :key="layer.value"
        data-glass-drop
        type="button"
        class="lg-search__drop"
        :class="{ 'lg-search__drop--melted': !apart }"
        :aria-label="layer.label"
        :title="layer.label"
        aria-pressed="false"
        :aria-hidden="!apart || undefined"
        :tabindex="apart ? 0 : -1"
        :style="{
          right: `${(droplets.length - 1 - index) * (HEIGHT + GAP)}px`,
          translate: 'var(--glass-drop-x, 0px) 0',
          scale: 'var(--glass-drop-size, 1)',
        }"
        @click="pick(layer.value)"
      >
        <span data-glass-fallback class="lg-search__drop-fallback" aria-hidden="true" />
        <span class="lg-search__drop-icon" aria-hidden="true">
          <component :is="layer.icon" />
        </span>
      </button>

      <span class="lg-search__sr" role="status" aria-live="polite">{{ announced }}</span>
    </div>
  </div>
</template>
