<script setup lang="ts">
import type { CSSProperties, FunctionalComponent, VNodeChild } from 'vue'
import type { GlassMaterial, GlassSurface } from '../glass-layer/glass-layer-core'
import type { GlassActionButtonSize, GlassActionState, GlassActionSweep } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, h, isVNode, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useSlots, useTemplateRef, watch } from 'vue'
import { sweepFrom, sweepPage } from '../../sweep'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import { GlassIcon } from '../icon'
import { actionButtonSize, cName, glassActionButtonCssr } from './glass-action-button.cssr'

defineOptions({ name: 'GlassActionButton' })

const props = withDefaults(defineProps<{
  /** 点击后执行的动作；返回 Promise 时按钮保持 pending 直到它 settle */
  action: () => unknown
  /** 玻璃外观，默认 `clear` */
  material?: GlassMaterial
  /** 用哪套玻璃：`frosted` / `hybrid` / `clear`，不写就是这颗引擎本来的清透玻璃（`liquid`）。 */
  surface?: GlassSurface | 'clear'
  /** 尺寸，默认 `md` */
  size?: GlassActionButtonSize
  /** 清透玻璃的底色覆盖程度（0–1） */
  tint?: number
  /** `pending` 状态的标签，缺省沿用空闲标签 */
  pendingLabel?: VNodeChild
  /** `success` 状态的标签，缺省沿用空闲标签 */
  successLabel?: VNodeChild
  /** 失败后、下次点击前的标签，缺省沿用空闲标签 */
  errorLabel?: VNodeChild
  /** 成功后多少毫秒回到空闲，`0` 表示一直保持成功态 */
  resetAfter?: number
  /** 改变该值立即回到空闲，并丢弃进行中动作的结果 */
  resetKey?: unknown
  /** 成功时整页转场：`true` 用默认设置，或给出 `change` / `from` / `colors` / `tune` */
  sweep?: boolean | GlassActionSweep
  /** 禁用 */
  disabled?: boolean
  /** 按钮类型，默认 `button` */
  type?: 'button' | 'submit' | 'reset'
}>(), {
  material: 'clear',
  size: 'md',
  resetAfter: 0,
  sweep: false,
  disabled: false,
  type: 'button',
})

const emit = defineEmits<{
  /** 动作抛错或 reject 时触发 */
  error: [error: unknown]
}>()

defineSlots<{
  /** 空闲状态的标签 */
  default?: () => VNodeChild
  /** 液滴中的图标，默认是一个箭头 */
  icon?: () => VNodeChild
}>()

const slots = useSlots()
const attrs = useAttrs()

useStyle(cName, glassActionButtonCssr())

const state = ref<GlassActionState>('idle')
const failed = ref(false)
const touched = ref(false)
const landed = ref(0)
const labelWidth = ref<number>()
const sizer = useTemplateRef<HTMLSpanElement>('sizer')
const rootEl = useTemplateRef<HTMLButtonElement>('rootEl')

let alive = true
let runId = 0

const size = computed(() => actionButtonSize[props.size])

/** 从默认插槽取出纯文本；带结构的标签按整体入场，不做逐字动画。 */
function slotLabel(): VNodeChild {
  const nodes = slots.default?.() ?? []
  if (nodes.length !== 1)
    return nodes
  const only = nodes[0]
  if (typeof only === 'string' || typeof only === 'number')
    return String(only)
  if (isVNode(only) && typeof only.children === 'string')
    return only.children
  return nodes
}

const idleLabel = (): VNodeChild => slotLabel()

// 在渲染期解析标签：插槽按次渲染缓存，父组件更新标签时能立即同步
function currentLabel(): VNodeChild {
  if (state.value === 'pending')
    return props.pendingLabel ?? idleLabel()
  if (state.value === 'success')
    return props.successLabel ?? idleLabel()
  if (failed.value)
    return props.errorLabel ?? idleLabel()
  return idleLabel()
}

function spelled(): boolean {
  return typeof currentLabel() === 'string'
}

function currentText(): string {
  const value = currentLabel()
  return typeof value === 'string' ? value : ''
}
// 状态一变就重建标签与图标节点，让入场动画重新播放
const labelKey = computed(() => `${state.value}:${failed.value ? 1 : 0}:${touched.value ? 1 : 0}`)

// 逐字 0.25s，每个字母晚 0.01s；整体入场 0.25s；对勾 0.54s 画完
const LETTER = { duration: 0.25, gap: 0.01 }
const RISE = 0.25
const CHECK = 0.54
const SUCCESS_WAIT = 0.6

// 成功时玻璃保持膨胀，直到标签与对勾入场完毕，再等一小会
function swollen(): number {
  if (!touched.value)
    return SUCCESS_WAIT
  const entrance = spelled()
    ? LETTER.duration + LETTER.gap * Math.max(0, Array.from(currentText()).length - 1)
    : RISE
  return Math.max(entrance, CHECK) + SUCCESS_WAIT
}

const statusText = computed(() => {
  if (state.value === 'pending')
    return typeof props.pendingLabel === 'string' ? props.pendingLabel : ''
  if (state.value === 'success')
    return typeof props.successLabel === 'string' ? props.successLabel : ''
  if (failed.value)
    return typeof props.errorLabel === 'string' ? props.errorLabel : ''
  return ''
})

const classes = computed(() => {
  const own = String(attrs.class ?? '')
  const corners = /(?:^|\s)!?rounded-/.test(own) ? '' : 'lg-action-button--pill'
  // 引擎只把 solid / none 的边框当作玻璃边缘；着色玻璃补一个实线样式
  const noBorder = /(?:^|\s)!?border-none(?:\s|$)/.test(own)
  const ownBorder = /(?:^|\s)!?border(?:-|$)/.test(own)
  const border = noBorder ? '' : ownBorder ? 'lg-action-button--bordered' : 'lg-action-button--borderless'
  return [
    'lg-action-button',
    `lg-action-button--${props.material}`,
    `lg-action-button--${props.size}`,
    corners,
    props.material === 'tinted' ? border : '',
  ]
})

/** 标签内容：字符串逐字入场，其余内容整体从模糊中升起。 */
const ActionLabel: FunctionalComponent<{ content: VNodeChild }> = (labelProps) => {
  const content = labelProps.content
  if (typeof content === 'string') {
    return h('span', { class: 'lg-action-button__letters' }, Array.from(content).map((char, index) => h(
      'span',
      {
        'data-glass-letter': touched.value ? '' : undefined,
        'style': { '--glass-c': String(index) } as CSSProperties,
      },
      char,
    )))
  }
  if (content == null || typeof content === 'boolean')
    return null
  return h('span', {
    'class': 'lg-action-button__piece',
    'data-glass-in': touched.value ? '' : undefined,
  }, Array.isArray(content) ? content : [content])
}

function run() {
  if (state.value !== 'idle' || props.disabled)
    return
  const id = ++runId
  const current = () => alive && id === runId
  touched.value = true
  failed.value = false
  state.value = 'pending'
  // 同步抛错与 Promise reject 走同一条失败路径
  const work = Promise.resolve().then(() => props.action())
  const land = () => {
    if (!current())
      return
    state.value = 'success'
    landed.value += 1
  }
  const fail = (error: unknown) => {
    if (current()) {
      state.value = 'idle'
      failed.value = true
    }
    emit('error', error)
  }
  const turn: GlassActionSweep | null = props.sweep === true ? {} : props.sweep || null
  if (!turn) {
    work.then(land, fail)
    return
  }
  // 页面在波浪之后翻过去：成功态落在 change 里，这样它位于波浪背后而不是之前。
  // Vue 的 DOM 更新是异步的，等一个 tick 再把新页面交给 View Transitions。
  const change = async () => {
    land()
    await nextTick()
    return turn.change?.()
  }
  const from = sweepFrom(rootEl.value!, turn.from)
  // 清透玻璃透出页面，光环要像穿过页面一样穿过它：留洞会变成波浪里的一块页面颜色
  if (props.material === 'clear')
    from.under = null
  if (sweepPage({ ...from, colors: turn.colors, tune: turn.tune, work, change }))
    work.catch(fail)
  else
    work.then(change, fail)
}

watch([state, () => props.resetAfter], ([next, after], _prev, onCleanup) => {
  if (next !== 'success' || !after)
    return
  const timer = setTimeout(() => {
    state.value = 'idle'
  }, after)
  onCleanup(() => clearTimeout(timer))
})

watch(() => props.resetKey, (next, prev) => {
  if (Object.is(next, prev))
    return
  runId += 1
  state.value = 'idle'
  failed.value = false
})

let observer: ResizeObserver | null = null

onMounted(() => {
  const el = sizer.value
  if (!el)
    return
  labelWidth.value = el.offsetWidth
  observer = new ResizeObserver(() => {
    labelWidth.value = el.offsetWidth
  })
  observer.observe(el)
})

onBeforeUnmount(() => {
  alive = false
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <button
    ref="rootEl"
    :type="type"
    data-glass-host
    data-glass-tempo="quick"
    :data-state="state"
    :aria-busy="state === 'pending'"
    :aria-disabled="state !== 'idle' || undefined"
    :disabled="disabled"
    :class="classes"
    @click="run"
  >
    <GlassLayer
      :material="material"
      :surface="surface"
      :tint="tint"
      :droplet="state === 'idle' ? 'apart' : 'merged'"
      :pulse="landed"
      :pulse-hold="swollen()"
    />

    <span class="lg-action-button__label" :style="spelled() && labelWidth != null ? { width: `${labelWidth}px` } : undefined">
      <span ref="sizer" class="lg-action-button__sizer" aria-hidden="true">{{ spelled() ? currentText() : '' }}</span>
      <span class="lg-action-button__swap">
        <ActionLabel :key="labelKey" :content="currentLabel()" />
      </span>
    </span>

    <span
      class="lg-action-button__gap"
      aria-hidden="true"
      :style="{ width: `${state === 'idle' ? size.apart - size.merged : 0}px` }"
    />

    <span v-if="state === 'idle'" class="lg-action-button__divider" aria-hidden="true" data-glass-fallback />

    <span
      class="lg-action-button__drop"
      :class="{ 'lg-action-button__drop--merged': state !== 'idle' }"
      aria-hidden="true"
      data-glass-drop
    >
      <span :key="labelKey" class="lg-action-button__drop-icon" :data-glass-in="touched ? '' : undefined">
        <svg
          v-if="state === 'pending'"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          data-glass-spin
        >
          <path d="M21 12a9 9 0 1 1-6.22-8.56" />
        </svg>
        <svg
          v-else-if="state === 'success'"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path data-glass-draw d="M4.5 12.75l6 6 9-13.5" />
        </svg>
        <slot v-else name="icon">
          <GlassIcon name="arrow-right" />
        </slot>
      </span>
    </span>

    <span class="lg-action-button__status" role="status">{{ statusText }}</span>
  </button>
</template>
