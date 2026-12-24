<script setup lang="ts">
import type { GlassMaterial, GlassOptics, GlassSurface } from '../glass-layer'
import type { GlassInputSize } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useId, useSlots } from 'vue'
import { prefersReducedMotion } from '../../internal/reduced-motion'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import { cName, glassInputCssr } from './glass-input.cssr'
import { INPUT_SHAKE } from './types'

defineOptions({ name: 'GlassInput', inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** 尺寸：32 / 40 / 48 px，默认 `md` */
  size?: GlassInputSize
  /** 有内容时在末端分离出一个清除液滴，默认 `true` */
  clearable?: boolean
  /** 清除按钮的无障碍名称，默认 `Clear` */
  clearLabel?: string
  /** 校验失败时横向抖动，默认 `true` */
  shake?: boolean
  /**
   * 什么时候显示 `#error` 里的提示：原生约束名（`'valueMissing'`、`'typeMismatch'`、
   * `'patternMismatch'`…）、`true` 表示任何不合法（含自定义 `setCustomValidity`），不传则不显示。
   * 与 HTML 的约束校验共用一套状态，不需要另接表单库。
   */
  match?: string | boolean
  /**
   * 提示露出后停留多久再上飞消失（ms）；`0` 表示只要值还错就一直留着。默认 2000。
   * 消失只是视觉上的：文字一直留在无障碍树上，屏幕阅读器随时读得到。
   */
  hideAfter?: number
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
  /** 非受控模式的初始值 */
  defaultValue?: string
  /** 禁用 */
  disabled?: boolean
  /** 只读 */
  readonly?: boolean
  /** 传给内部原生 input 的类名 */
  inputClass?: string
}>(), {
  size: 'md',
  clearable: true,
  clearLabel: 'Clear',
  shake: true,
  material: 'clear',
  tint: 0.74,
  blur: 3.5,
  hideAfter: 2_000,
})

const emit = defineEmits<{ clear: [], updateValue: [value: string | undefined] }>()
const model = defineModel<string | undefined>('value')

const attrs = useAttrs()
const slots = useSlots()

useStyle(cName, glassInputCssr())

const SIZES: Record<GlassInputSize, { h: number, pad: number }> = {
  sm: { h: 32, pad: 12 },
  md: { h: 40, pad: 16 },
  lg: { h: 48, pad: 18 },
}

// 分离时主体末端与液滴之间留出的距离（× 高度），与引擎的 DROPLET_GAP 对应
const APART = 1.25

// 与 GlassSearch 相同的玻璃：磨砂面、细描边、强饱和与卡片阴影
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

const spec = computed(() => SIZES[props.size])
const glassOptics = computed<GlassOptics>(() => ({
  ...OPTICS,
  ...props.optics,
  dark: {
    ...OPTICS.dark,
    ...props.optics?.dark,
  },
}))

const inner = ref(props.defaultValue ?? '')
const value = computed(() => model.value !== undefined ? model.value : inner.value)
const filled = computed(() => value.value !== '')
const out = computed(() => props.clearable && filled.value && !props.disabled && !props.readonly)

const inputEl = ref<HTMLInputElement | null>(null)
const hostEl = ref<HTMLElement | null>(null)
/** 校验提示的 id，挂在输入框 `aria-describedby` 与提示节点的 `id` 上。 */
const errorId = `${useId()}-error`
/** 是否启用了校验提示。注意 Vue 会把未传的 `boolean` 型 prop 转成 `false`，所以不能只判 `undefined`。 */
const hasMatch = computed(() => props.match !== undefined && props.match !== false)

const hasOwnWidth = computed(() => /(?:^|\s)!?(?:w-|max-w-full)/.test(String(attrs.class ?? '')))
const hostClasses = computed(() => [
  `lg-input--${props.size}`,
  `lg-input--${props.material}`,
  hasOwnWidth.value ? '' : 'lg-input--default-width',
  { 'lg-input--disabled': props.disabled },
  attrs.class,
])
const hostStyle = computed(() => [
  {
    height: `${spec.value.h}px`,
    paddingLeft: `${spec.value.pad}px`,
    paddingRight: `${spec.value.pad}px`,
  },
  attrs.style,
])
const roomWidth = computed(() => `${spec.value.h * APART - spec.value.pad / 2}px`)

// 除 class / style 外的属性都交给内部 input
const inputAttrs = computed(() => {
  const { class: _class, style: _style, 'aria-describedby': described, ...rest } = attrs
  // 提示气泡挂在输入框的 `aria-describedby` 上：读到时才知道「错在哪」。
  const ids = [described, hasMatch.value ? errorId : ''].filter(Boolean).join(' ')
  return ids ? { ...rest, 'aria-describedby': ids } : rest
})

function onInput(event: Event) {
  const next = (event.target as HTMLInputElement).value
  inner.value = next
  model.value = next
  emit('updateValue', next)
}

function focusInput() {
  inputEl.value?.focus()
}

function blurInput() {
  inputEl.value?.blur()
}

function clearInput() {
  inner.value = ''
  model.value = ''
  emit('updateValue', '')
  const input = inputEl.value
  if (input) {
    input.value = ''
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.focus()
  }
  emit('clear')
}

function onHostClick(event: MouseEvent) {
  if (props.disabled)
    return
  if ((event.target as HTMLElement | null)?.closest('button'))
    return
  focusInput()
}

let running: Animation | undefined

function playShake() {
  if (!props.shake || prefersReducedMotion())
    return
  if (running?.playState === 'running' && Number(running.currentTime ?? 0) < 60)
    return
  running?.cancel()
  const el = hostEl.value?.closest<HTMLElement>('[data-glass-field]') ?? hostEl.value
  if (!el)
    return
  const animation = el.animate(
    INPUT_SHAKE.x.map(x => ({ transform: `translateX(${x}px)`, easing: INPUT_SHAKE.ease })),
    { duration: INPUT_SHAKE.ms },
  )
  // 与 motion 一致：从当前帧开始计时
  const time = document.timeline.currentTime
  if (time !== null)
    animation.startTime = time
  running = animation
}

let observer: MutationObserver | undefined

/**
 * 提示的气泡：校验失败时从输入框下方浮起，停 `hideAfter` 之后上飞消失；`0` 则一直留着。
 * 视觉消失后文字仍在 DOM 里（`aria-hidden` 不设、位置绝对），屏幕阅读器随时读得到。
 */
const errorShown = ref(false)
let errorTimer = 0

/** 此刻该不该提示：`match` 与原生 `validity` 对上，并且值确实不合法。 */
function failing() {
  const input = inputEl.value
  const match = props.match
  if (!input || !match)
    return false
  const v = input.validity
  if (v.valid)
    return false
  if (match === true)
    return true
  // 未知的名字按「任何不合法」处理，避免写错一个约束名就永远不提示。
  return match in v ? !!v[match as keyof ValidityState] : true
}

function clearErrorTimer() {
  if (errorTimer)
    window.clearTimeout(errorTimer)
  errorTimer = 0
}

/** 重新判一次；还错着就（重新）计时，好了就收起。 */
function evaluateError() {
  clearErrorTimer()
  if (!failing()) {
    errorShown.value = false
    return
  }
  errorShown.value = true
  if (props.hideAfter > 0)
    errorTimer = window.setTimeout(() => { errorShown.value = false }, props.hideAfter)
}

/** 已经提示着的时候，用户边改边判：改对了立刻收，不用等失焦。 */
function onErrorInput() {
  if (errorShown.value)
    evaluateError()
}

onMounted(() => {
  const input = inputEl.value
  if (!input)
    return
  let was = input.getAttribute('aria-invalid') === 'true'
  observer = new MutationObserver(() => {
    const next = input.getAttribute('aria-invalid') === 'true'
    if (next && !was)
      playShake()
    was = next
    evaluateError()
  })
  observer.observe(input, { attributes: true, attributeFilter: ['aria-invalid'] })
  input.addEventListener('invalid', playShake)
  input.addEventListener('invalid', evaluateError)
  input.addEventListener('blur', evaluateError)
  input.addEventListener('input', onErrorInput)
  // 不在挂载时就判：刚渲染出来的空必填项不该一上来就报红，等用户碰过（失焦/提交）再说。
})

onBeforeUnmount(() => {
  observer?.disconnect()
  inputEl.value?.removeEventListener('invalid', playShake)
  inputEl.value?.removeEventListener('invalid', evaluateError)
  inputEl.value?.removeEventListener('blur', evaluateError)
  inputEl.value?.removeEventListener('input', onErrorInput)
  clearErrorTimer()
  running?.cancel()
})

defineExpose({
  focus: focusInput,
  blur: blurInput,
  clear: clearInput,
  input: inputEl,
})
</script>

<template>
  <div
    ref="hostEl"
    data-glass-host
    class="lg-input"
    :class="hostClasses"
    :style="hostStyle"
    @click="onHostClick"
  >
    <GlassLayer
      :material="material"
      :surface="surface"
      :tint="tint"
      :blur="blur"
      :swell="false"
      :droplet="clearable ? (out ? 'apart' : 'merged') : 'none'"
      :optics="glassOptics"
    />

    <span v-if="slots.start" class="lg-input__affix" @click.stop="focusInput">
      <slot name="start" />
    </span>

    <input
      ref="inputEl"
      v-bind="inputAttrs"
      :value="value"
      class="lg-input__field"
      :class="inputClass"
      :disabled="disabled"
      :readonly="readonly"
      @input="onInput"
    >

    <span v-if="slots.end" class="lg-input__affix" @click.stop="focusInput">
      <slot name="end" />
    </span>

    <template v-if="clearable">
      <span
        aria-hidden="true"
        class="lg-input__room"
        :style="{ width: out ? roomWidth : '0px' }"
      />
      <button
        type="button"
        data-glass-drop
        class="lg-input__clear"
        :class="{ 'lg-input__clear--idle': !out }"
        :aria-label="clearLabel"
        :aria-hidden="out ? undefined : 'true'"
        :tabindex="out ? 0 : -1"
        :style="{ width: `${spec.h}px`, height: `${spec.h}px` }"
        @click="clearInput"
      >
        <span aria-hidden="true" class="lg-input__cross" :class="{ 'lg-input__cross--in': out }">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round">
            <path d="M7 7l10 10M17 7 7 17" />
          </svg>
        </span>
      </button>
    </template>

    <!-- 校验提示：视觉上会消失，文字一直留在无障碍树上（挂在 input 的 aria-describedby 上）。 -->
    <div
      v-if="$slots.error || hasMatch"
      :id="errorId"
      class="lg-input__error"
      :class="{ 'lg-input__error--shown': errorShown }"
      role="alert"
      aria-live="polite"
    >
      <slot name="error" />
    </div>
  </div>
</template>
