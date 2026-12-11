<script setup lang="ts">
import type { GlassMaterial, GlassOptics } from '../glass-layer'
import type { GlassInputSize } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useSlots } from 'vue'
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
  /** 玻璃外观，默认 `clear` */
  material?: GlassMaterial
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
  const { class: _class, style: _style, ...rest } = attrs
  return rest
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

function reduced() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

let running: Animation | undefined

function playShake() {
  if (!props.shake || reduced())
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
  })
  observer.observe(input, { attributes: true, attributeFilter: ['aria-invalid'] })
  input.addEventListener('invalid', playShake)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  inputEl.value?.removeEventListener('invalid', playShake)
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
  </div>
</template>
