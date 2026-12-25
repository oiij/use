<script setup lang="ts">
import type { ClassValue, StyleValue, VNodeChild } from 'vue'
import type { GlassTempo } from '../../engine/engine'
import type { GlassSurface } from '../glass-layer'
import type { GlassPopupFrom, GlassPopup as GlassPopupMorph, GlassPopupOpening } from './popup-morph'
import type { GlassPopupAlign, GlassPopupOver, GlassPopupSide } from './popup-position'
import { useStyle } from '@oiij/css-render'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useId, watch } from 'vue'
import { DEFAULT_SURFACE, injectGlassSurface } from '../glass-layer'
import { cName, glassPopupCssr } from './glass-popup.cssr'
import GlassPopupAnchor from './GlassPopupAnchor.vue'
import GlassPopupSurface from './GlassPopupSurface.vue'
import { createGlassPopupMorph } from './popup-morph'
import { usePopupPosition } from './popup-position'

defineOptions({ name: 'GlassPopup', inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** 浮层相对触发器的方位，默认 `bottom`；空间不够时自动翻到另一侧 */
  placement?: GlassPopupSide
  /** 沿方位轴的对齐方式，默认 `start` */
  align?: GlassPopupAlign
  /** 浮层与触发器之间的间距（px），默认 8 */
  sideOffset?: number
  /** 出场方式，默认 `stretch`：从触发器整块长出、靠脖颈相连再断开 */
  opening?: GlassPopupOpening
  /** `opening: 'morph'` 时表面的入场方向，默认 `top`（触发器被向下抛，表面从上方落下） */
  from?: GlassPopupFrom
  /** 压在触发器上出场（配合 `opening: 'morph'`）：`center` 居中盖住，`edge` 贴着触发器内侧边缘向外长 */
  over?: GlassPopupOver
  /** 表面与触发器等宽 */
  matchWidth?: boolean
  /** 局部快慢，不传时跟随页面 */
  tempo?: GlassTempo
  /** 禁用：不响应点击与键盘 */
  disabled?: boolean
  /** 触发器上的 `aria-haspopup`，默认 `dialog` */
  haspopup?: 'menu' | 'listbox' | 'dialog' | 'true'
  /** 键盘打开时把焦点移入浮层，默认开启 */
  autofocus?: boolean
  /** 点击浮层外部时关闭，默认开启 */
  closeOnOutsidePress?: boolean
  /** 按 Esc 关闭，默认开启 */
  closeOnEscape?: boolean
  /** 非受控时的初始展开状态 */
  defaultOpen?: boolean
  /** 浮层内容容器的附加类名 */
  contentClass?: string
  /**
   * 触发器自己是什么玻璃（同 `GlassSurface`）：`liquid` 清透不长面，`frosted` / `hybrid` 触发器
   * 长出自己的面。不传时取最近一层 `provideGlassSurface()` 的，再没有就是 `hybrid`（与上游一致）。
   */
  surface?: GlassSurface
}>(), {
  placement: 'bottom',
  align: 'start',
  sideOffset: 8,
  opening: 'stretch',
  from: 'top',
  matchWidth: false,
  disabled: false,
  haspopup: 'dialog',
  autofocus: true,
  closeOnOutsidePress: true,
  closeOnEscape: true,
  contentClass: '',
})

const emit = defineEmits<{ updateValue: [value: boolean] }>()

defineSlots<{
  /** 触发按钮；把 `attrs` 铺到自己的元素上即可获得点击、键盘与 ARIA */
  trigger?: (props: { attrs: Record<string, unknown>, open: boolean }) => VNodeChild
  /** 浮层内容；`close()` 关闭并归还焦点 */
  content?: (props: { close: () => void, open: boolean }) => VNodeChild
}>()

const model = defineModel<boolean>('open', { default: undefined as unknown as boolean })

useStyle(cName, glassPopupCssr())

const attrs = useAttrs()
const provided = injectGlassSurface()
/** 触发器那块玻璃：自己的 `surface`，其次最近一层 provider，再其次 `hybrid`（同上游）。 */
const glassSurface = computed<GlassSurface>(() => props.surface ?? provided ?? DEFAULT_SURFACE)
const contentId = useId()
const anchorEl = ref<HTMLElement | null>(null)
const contentEl = ref<HTMLElement | null>(null)
const mounted = ref(false)
const active = ref(false)
const ending = ref(false)
const version = ref(0)
const byKey = ref(false)

const open = computed(() => model.value ?? props.defaultOpen ?? false)

const anchorClass = computed<ClassValue>(() => attrs.class as ClassValue)
const anchorStyle = computed<StyleValue>(() => attrs.style as StyleValue)

const position = usePopupPosition({
  anchor: anchorEl,
  content: contentEl,
  side: () => props.placement,
  align: () => props.align,
  sideOffset: () => props.sideOffset,
  over: () => props.over,
})

const contentStyle = computed<StyleValue>(() => ({
  left: `${position.x.value}px`,
  top: `${position.y.value}px`,
}))

let closeTimer = 0
/** 焦点交接的代次号：关掉浮层、或又开一次，旧的重试就作废。 */
let focusToken = 0

function clearCloseTimer() {
  if (!closeTimer)
    return
  clearTimeout(closeTimer)
  closeTimer = 0
}

function handleClosed() {
  clearCloseTimer()
  ending.value = false
  mounted.value = false
}

function createMorph(): GlassPopupMorph {
  return createGlassPopupMorph({
    matchWidth: props.matchWidth,
    opening: props.opening,
    from: props.from,
    tempo: props.tempo,
    surface: glassSurface.value,
    onClosed: handleClosed,
  })
}

const popup = shallowRef<GlassPopupMorph>(createMorph())

watch([() => props.matchWidth, () => props.opening, () => props.from], () => {
  popup.value = createMorph()
  version.value++
})

watch(() => props.tempo, tempo => popup.value.setTempo(tempo))
watch(glassSurface, surface => popup.value.setSurface(surface))

watch(() => props.disabled, (disabled) => {
  if (disabled)
    setOpen(false)
})

async function show(focus: boolean) {
  clearCloseTimer()
  ending.value = false
  mounted.value = true
  await nextTick()
  position.update()
  active.value = true
  if (focus && props.autofocus)
    focusContent()
}

function hide(returnFocus: boolean) {
  clearCloseTimer()
  focusToken++
  if (!mounted.value)
    return
  active.value = false
  ending.value = true
  // 没有 WebGL2 时玻璃不会回调，按 CSS 过渡时间兜底卸载
  closeTimer = window.setTimeout(() => {
    ending.value = false
    mounted.value = false
  }, 1500)
  if (returnFocus)
    focusTrigger()
}

function setOpen(next: boolean) {
  if (model.value === next)
    return
  model.value = next
  emit('updateValue', next)
}

function focusTrigger() {
  const el = anchorEl.value?.querySelector<HTMLElement>('[data-lg-popup-trigger], button, [role="button"], a[href]')
  el?.focus()
}

// 交焦点的这一刻浮层可能还在入场（元素已挂上却还没占到版面），`focus()` 会静默失败；
// 关掉后的卸载兜底也会让重开时元素被复用。逐帧重试到它真的接住焦点，用户自己挪走就收手。
function focusContent() {
  const token = ++focusToken
  let tries = 0
  const attempt = () => {
    if (token !== focusToken || !open.value || tries++ > 40)
      return
    const el = contentEl.value
    const first = el
      ? el.querySelector<HTMLElement>('[role="menuitem"], [role="option"], [data-glass-item], button, a[href], input, select, textarea') ?? el
      : null
    if (!first || first.getClientRects().length === 0) {
      requestAnimationFrame(attempt)
      return
    }
    first.focus({ preventScroll: true })
    if (document.activeElement === first)
      return
    // 焦点落在别处（用户点了别处）：不抢回来。
    if (document.activeElement && document.activeElement !== document.body)
      return
    requestAnimationFrame(attempt)
  }
  attempt()
}

function close() {
  setOpen(false)
  focusTrigger()
}

function onTriggerClick() {
  if (props.disabled)
    return
  byKey.value = false
  setOpen(!open.value)
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (props.disabled || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp'))
    return
  event.preventDefault()
  byKey.value = true
  if (!open.value)
    setOpen(true)
}

const triggerAttrs = computed<Record<string, unknown>>(() => ({
  'aria-haspopup': props.haspopup,
  'aria-expanded': open.value ? 'true' : 'false',
  'aria-controls': contentId,
  'data-lg-popup-trigger': '',
  'disabled': props.disabled || undefined,
  'onClick': onTriggerClick,
  'onKeydown': onTriggerKeydown,
}))

function onContentKeydown(event: KeyboardEvent) {
  if (!props.closeOnEscape || event.key !== 'Escape')
    return
  event.preventDefault()
  event.stopPropagation()
  setOpen(false)
  focusTrigger()
}

function onDocumentKeydown(event: KeyboardEvent) {
  if (!props.closeOnEscape || event.key !== 'Escape')
    return
  event.preventDefault()
  setOpen(false)
  focusTrigger()
}

function onDocumentPointerDown(event: PointerEvent) {
  if (!props.closeOnOutsidePress || !(event.target instanceof Node))
    return
  if (anchorEl.value?.contains(event.target) || contentEl.value?.contains(event.target))
    return
  setOpen(false)
}

function listen(on: boolean) {
  if (on) {
    document.addEventListener('keydown', onDocumentKeydown, { capture: true })
    document.addEventListener('pointerdown', onDocumentPointerDown, { capture: true })
  }
  else {
    document.removeEventListener('keydown', onDocumentKeydown, { capture: true })
    document.removeEventListener('pointerdown', onDocumentPointerDown, { capture: true })
  }
}

watch(open, (next) => {
  if (next)
    show(byKey.value)
  else
    hide(false)
}, { flush: 'post' })

watch(open, (next) => {
  if (next)
    listen(true)
  else
    listen(false)
})

onMounted(() => {
  mounted.value = open.value
  if (open.value)
    show(false)
})

onBeforeUnmount(() => {
  clearCloseTimer()
  listen(false)
})
</script>

<template>
  <span
    ref="anchorEl"
    data-glass-host
    class="lg-popup__anchor"
    :class="anchorClass"
    :style="anchorStyle"
  >
    <GlassPopupAnchor :key="version" :popup="popup" />
    <slot name="trigger" :attrs="triggerAttrs" :open="open" />
  </span>

  <Teleport to="body">
    <div
      v-if="mounted"
      :id="contentId"
      ref="contentEl"
      class="lg-popup__content"
      :class="contentClass"
      data-glass-popup
      data-glass-skip
      :data-open="active ? '' : undefined"
      :data-ending-style="ending ? '' : undefined"
      :data-side="position.side.value"
      :style="contentStyle"
      tabindex="-1"
      @keydown="onContentKeydown"
    >
      <GlassPopupSurface :key="version" :popup="popup" />
      <slot name="content" :close="close" :open="open" />
    </div>
  </Teleport>
</template>
