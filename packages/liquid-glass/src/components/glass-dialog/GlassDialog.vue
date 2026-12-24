<script setup lang="ts">
import type { CSSProperties, VNodeChild } from 'vue'
import type { GlassMaterial, GlassOptics, GlassSurface } from '../glass-layer/glass-layer-core'
import type { GlassDialogCloseReason, GlassDialogSize, GlassDialogVariant } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, useId, watch } from 'vue'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import { glassDialogKey } from './context'
import { cName, glassDialogCssr } from './glass-dialog.cssr'
import { dialogStack, lockScroll, unlockScroll } from './shared'

defineOptions({ name: 'GlassDialog', inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** 非受控时的初始展开状态 */
  defaultOpen?: boolean
  /** 宽度：普通对话框或更窄的短提示，默认 `default` */
  size?: GlassDialogSize
  /** 形态：居中浮层或贴底抽屉，默认 `dialog` */
  variant?: GlassDialogVariant
  /** 抽屉向下拖动可关闭，默认开启；仅 `variant="sheet"` 生效 */
  dragToClose?: boolean
  /** 玻璃外观，默认 `clear` */
  material?: GlassMaterial
  /** 用哪套玻璃：`frosted` / `hybrid` / `clear`，不写就是这颗引擎本来的清透玻璃（`liquid`）。 */
  surface?: GlassSurface | 'clear'
  /** 玻璃底色的覆盖程度（0–1），默认 `0.6` */
  tint?: number
  /** 遮罩的不透明度（0–1），默认 `0.3` */
  dim?: number
  /** 遮罩的模糊量，单位 px，默认 `10.25` */
  blur?: number
  /** 微调玻璃：底色、描边、磨砂、弯曲与光 */
  optics?: GlassOptics
  /** 标题，同时作为 `aria-labelledby` */
  title?: string
  /** 说明文字，同时作为 `aria-describedby` */
  description?: string
  /** 标题上方的圆形图标 */
  icon?: VNodeChild
  /** 按 Esc 关闭，默认开启 */
  closeOnEscape?: boolean
  /** 点遮罩关闭，默认开启；`alert` 尺寸下默认关闭 */
  closeOnOutsidePress?: boolean
  /** 打开期间锁住页面滚动，默认开启 */
  preventScroll?: boolean
  /** 初始焦点：选择器或返回元素的函数；不传时取 `[data-autofocus]`、首个可聚焦元素，最后是面板本身 */
  initialFocus?: string | (() => HTMLElement | null)
  /** 关闭后把焦点还给打开前的元素，默认开启 */
  restoreFocus?: boolean
}>(), {
  size: 'default',
  variant: 'dialog',
  dragToClose: true,
  material: 'clear',
  tint: 0.6,
  dim: 0.3,
  blur: 10.25,
  closeOnEscape: true,
  closeOnOutsidePress: true,
  preventScroll: true,
  restoreFocus: true,
})

const emit = defineEmits<{
  /** 展开状态变化 */
  openChange: [open: boolean]
  /** 即将关闭，带原因与结果值 */
  close: [reason: GlassDialogCloseReason, value?: string]
  /** 入场动画结束 */
  afterEnter: []
  /** 离场动画结束 */
  afterLeave: []
}>()

const slots = defineSlots<{
  /** 触发元素；把 `attrs` 铺到自己的元素上即可，如 `<GlassButton v-bind="attrs">` */
  trigger?: (props: { attrs: Record<string, unknown>, open: boolean }) => VNodeChild
  /** 正文；`close(reason?, value?)` 关闭对话框 */
  default?: (props: { close: (reason?: GlassDialogCloseReason, value?: string) => void }) => VNodeChild
  /** 底部操作区，通常放一个 `GlassDialogFooter` */
  footer?: (props: { close: (reason?: GlassDialogCloseReason, value?: string) => void }) => VNodeChild
}>()

const model = defineModel<boolean>('open', { default: undefined as unknown as boolean })
const inner = ref(props.defaultOpen ?? false)

const open = computed<boolean>({
  get: () => model.value ?? inner.value,
  set: (next) => {
    if (model.value === undefined)
      inner.value = next
    else
      model.value = next
  },
})

useStyle(cName, glassDialogCssr())

const CARD_OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: '#000000',
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.6,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
}

const PANE_DARK = { tintColor: '#000000', tint: 0.6, borderColor: '#ffffff', borderAlpha: 0.79, outlineColor: '#000000', outlineAlpha: 0.15 }

const glassOptics = computed<GlassOptics>(() => ({
  ...CARD_OPTICS,
  ...props.optics,
  dark: {
    ...PANE_DARK,
    ...props.optics?.dark,
  },
}))

const look = computed<CSSProperties>(() => ({
  '--lg-dialog-dim': String(Math.min(1, Math.max(0, props.dim))),
  '--lg-dialog-blur': `${Math.max(0, props.blur)}px`,
}) as CSSProperties)

const pane = ref<HTMLDivElement | null>(null)
const layer = ref<HTMLDivElement | null>(null)
const titleId = useId()
const descriptionId = useId()

const alert = computed(() => props.size === 'alert')

function show() {
  if (!open.value)
    open.value = true
}

function close(reason: GlassDialogCloseReason = 'close', value?: string) {
  if (!open.value)
    return
  emit('close', reason, value)
  open.value = false
}

provide(glassDialogKey, { size: () => props.size, close })

defineExpose({ open: show, close })

const transitionName = computed(() => props.variant === 'sheet' ? 'lg-dialog-sheet' : 'lg-dialog')

// 抽屉的下拉关闭：只跟手到 30% 高度或快速下滑时松手才关，直接写 DOM 避免每帧触发渲染
let dragFrom = 0
let dragStartedAt = 0
let dragOffset = 0
let dragging = false

function onHandleDown(e: PointerEvent) {
  if (!props.dragToClose || props.variant !== 'sheet' || e.button !== 0 || !pane.value)
    return
  dragging = true
  dragFrom = e.clientY
  dragStartedAt = performance.now()
  pane.value.classList.add('lg-dialog__pane--dragging')
  ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
}

function onHandleMove(e: PointerEvent) {
  if (!dragging || !pane.value)
    return
  dragOffset = Math.max(0, e.clientY - dragFrom)
  pane.value.style.transform = `translateY(${dragOffset}px)`
}

function onHandleUp() {
  if (!dragging || !pane.value)
    return
  dragging = false
  const elapsed = performance.now() - dragStartedAt
  const far = dragOffset > pane.value.offsetHeight * 0.3
  const quick = dragOffset > 24 && elapsed < 220
  dragOffset = 0
  pane.value.classList.remove('lg-dialog__pane--dragging')
  if (far || quick) {
    pane.value.style.transform = 'translateY(100%)'
    close('drag')
    return
  }
  pane.value.style.transform = ''
}

const triggerAttrs = computed<Record<string, unknown>>(() => ({
  'aria-haspopup': 'dialog',
  'aria-expanded': open.value ? 'true' : 'false',
  'onClick': () => show(),
}))

// 同一页可以有多枚对话框，只有最上层响应 Esc 与 Tab 环绕
const token = Symbol('lg-dialog')

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

function focusables(): HTMLElement[] {
  const root = pane.value
  if (!root)
    return []
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.offsetParent !== null)
}

function focusFirst() {
  const root = pane.value
  if (!root)
    return
  const custom = typeof props.initialFocus === 'string'
    ? root.querySelector<HTMLElement>(props.initialFocus)
    : typeof props.initialFocus === 'function' ? props.initialFocus() : null
  // alert 先落在操作区的第一个按钮：那是最不具破坏性的那个答案
  const safe = alert.value
    ? root.querySelector<HTMLElement>('[data-glass-dialog-footer]')?.querySelector<HTMLElement>(FOCUSABLE) ?? null
    : null
  const target = custom ?? safe ?? root.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0] ?? root
  target.focus()
}

function onKey(e: KeyboardEvent) {
  if (!open.value || dialogStack[dialogStack.length - 1] !== token)
    return
  if (e.key === 'Escape' && props.closeOnEscape) {
    e.preventDefault()
    close('escape')
    return
  }
  if (e.key !== 'Tab')
    return
  const list = focusables()
  if (!list.length) {
    e.preventDefault()
    pane.value?.focus()
    return
  }
  const first = list[0]!
  const last = list[list.length - 1]!
  const active = document.activeElement as HTMLElement | null
  const inside = !!active && !!pane.value?.contains(active)
  // 焦点跑到面板外（浏览器 UI 或别处）时，两头都拉回面板
  if (!e.shiftKey && (active === last || !inside)) {
    e.preventDefault()
    first.focus()
  }
  else if (e.shiftKey && (active === first || !inside)) {
    e.preventDefault()
    last.focus()
  }
}

let wasFocused: HTMLElement | null = null
let frozen: HTMLElement[] = []

/** 锁住页面滚动，并把 Teleport 层之外的 `body` 子元素设为 `inert`。 */
function freeze() {
  const body = document.body
  if (props.preventScroll)
    lockScroll(token)
  for (const child of Array.from(body.children)) {
    const el = child as HTMLElement
    if (el === layer.value || el.inert || el.hasAttribute('data-glass-dialog-keep'))
      continue
    el.inert = true
    el.dataset.glassDialogInert = ''
    frozen.push(el)
  }
}

function release() {
  unlockScroll(token)
  for (const el of frozen) {
    el.inert = false
    delete el.dataset.glassDialogInert
  }
  frozen = []
}

async function enter() {
  if (typeof document === 'undefined')
    return
  wasFocused = (document.activeElement as HTMLElement | null) ?? null
  if (!dialogStack.includes(token))
    dialogStack.push(token)
  document.addEventListener('keydown', onKey, true)
  await nextTick()
  // 入场期间就被关掉时不再上锁
  if (!open.value)
    return
  freeze()
  focusFirst()
}

function leave() {
  if (typeof document === 'undefined')
    return
  document.removeEventListener('keydown', onKey, true)
  const at = dialogStack.indexOf(token)
  if (at >= 0)
    dialogStack.splice(at, 1)
  release()
  if (props.restoreFocus)
    wasFocused?.focus?.()
  wasFocused = null
}

function onBackdrop(e: PointerEvent) {
  if (e.button !== 0 || !props.closeOnOutsidePress || alert.value)
    return
  close('outside')
}

function onLeft() {
  emit('afterLeave')
}

function onEntered() {
  emit('afterEnter')
}

onMounted(() => {
  if (open.value)
    enter()
})

watch(open, (isOpen) => {
  emit('openChange', isOpen)
  if (isOpen)
    enter()
  else
    leave()
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey, true)
  const at = dialogStack.indexOf(token)
  if (at >= 0)
    dialogStack.splice(at, 1)
  release()
})
</script>

<template>
  <slot v-if="slots.trigger" name="trigger" :attrs="triggerAttrs" :open="open" />

  <Teleport to="body">
    <Transition :name="transitionName" appear @after-enter="onEntered" @after-leave="onLeft">
      <div
        v-if="open"
        ref="layer"
        class="lg-dialog"
        :class="[`lg-dialog--${size}`, `lg-dialog--${variant}`]"
        :style="look"
      >
        <div class="lg-dialog__backdrop" data-glass-skip @pointerdown="onBackdrop" />

        <div
          ref="pane"
          v-bind="$attrs"
          class="lg-dialog__pane"
          :role="alert ? 'alertdialog' : 'dialog'"
          aria-modal="true"
          :aria-labelledby="title ? titleId : undefined"
          :aria-describedby="description ? descriptionId : undefined"
          tabindex="-1"
          data-glass-host
          data-glass-skip
        >
          <GlassLayer
            :material="material"
            :surface="surface"
            :tint="tint"
            :blur="blur"
            :swell="false"
            :optics="glassOptics"
          />

          <span data-glass-fallback class="lg-dialog__fallback" aria-hidden="true" />

          <div
            v-if="variant === 'sheet'"
            class="lg-dialog__handle"
            aria-hidden="true"
            @pointerdown="onHandleDown"
            @pointermove="onHandleMove"
            @pointerup="onHandleUp"
            @pointercancel="onHandleUp"
          />

          <div v-if="icon" class="lg-dialog__icon" aria-hidden="true">
            <component :is="icon" />
          </div>
          <h2 v-if="title" :id="titleId" class="lg-dialog__title">
            {{ title }}
          </h2>
          <p v-if="description" :id="descriptionId" class="lg-dialog__description">
            {{ description }}
          </p>

          <div class="lg-dialog__content">
            <slot :close="close" />
          </div>

          <div v-if="slots.footer" class="lg-dialog__foot" data-glass-dialog-footer>
            <slot name="footer" :close="close" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
