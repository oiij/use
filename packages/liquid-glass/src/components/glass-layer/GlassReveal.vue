<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { useStyle } from '@oiij/css-render'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { cName, glassRevealCssr } from './glass-reveal.cssr'

defineOptions({ name: 'GlassReveal' })

const props = withDefaults(defineProps<{
  /** 是否展开词 */
  shown: boolean
  /**
   * `true`：图标保持原位，词在右侧展开；`false`：词与图标叠化互换。
   * 在任意祖先上设置 `--glass-open: 1` 可强制展开（`shown` 为 `false` 时也生效）。
   */
  keep?: boolean
}>(), {
  keep: false,
})

defineSlots<{
  /** 图标或标记 */
  default?: () => VNodeChild
  /** 展开的词 */
  word?: () => VNodeChild
}>()

useStyle(cName, glassRevealCssr())

const wordEl = ref<HTMLElement | null>(null)
const markEl = ref<HTMLElement | null>(null)
const wide = ref<{ word: number, icon: number }>()

let observer: ResizeObserver | undefined

/** 元素的完整行内盒子宽度：兼容页面没有全局 `border-box` 重置的情况 */
function inlineBoxWidth(el: HTMLElement) {
  const style = getComputedStyle(el)
  let width = Number.parseFloat(style.width) || 0
  if (style.boxSizing !== 'border-box')
    width += (Number.parseFloat(style.paddingInlineStart) || 0) + (Number.parseFloat(style.paddingInlineEnd) || 0)
  // 向上取整，避免亚像素宽度把最后一个字的右边缘裁掉
  return Math.ceil(width)
}

function measure() {
  const a = wordEl.value
  const b = markEl.value
  if (!a)
    return
  // 读样式宽度而非屏幕盒子：按下的按钮会被缩放
  const word = inlineBoxWidth(a)
  const icon = b ? inlineBoxWidth(b) : 0
  if (word > 0 && (icon > 0 || !b)) {
    const was = wide.value
    if (!was || was.word !== word || was.icon !== icon)
      wide.value = { word, icon }
  }
}

function observe() {
  observer?.disconnect()
  measure()
  observer = new ResizeObserver(measure)
  if (wordEl.value)
    observer.observe(wordEl.value)
  if (markEl.value)
    observer.observe(markEl.value)
}

onMounted(observe)
// keep 切换时插槽结构不同，等新节点挂载后再测量
watch(() => props.keep, () => nextTick(observe))
onBeforeUnmount(() => observer?.disconnect())

/** 1 表示展开；页面用 `--glass-open` 也能打开它 */
const open = computed(() => `max(var(--glass-open, 0), ${props.shown ? 1 : 0})`)

const keepStyle = computed(() => wide.value
  ? { width: `calc(${wide.value.word}px * ${open.value})`, opacity: open.value }
  : { maxWidth: `calc(999px * ${open.value})`, opacity: open.value })

const swapStyle = computed(() => ({
  width: wide.value ? `${props.shown ? wide.value.word : wide.value.icon}px` : undefined,
}))

const unseen = computed(() => !wide.value && !props.shown)
</script>

<template>
  <span v-if="keep" class="lg-reveal lg-reveal--keep">
    <slot />
    <span :aria-hidden="!shown" class="lg-reveal__word" :style="keepStyle">
      <span ref="wordEl" class="lg-reveal__word-inner"><slot name="word" /></span>
    </span>
  </span>
  <span v-else class="lg-reveal lg-reveal--swap" :style="swapStyle">
    <span
      :aria-hidden="!shown"
      class="lg-reveal__face"
      :class="{ 'lg-reveal__face--unseen': unseen }"
      :style="{ opacity: shown ? 1 : 0 }"
    >
      <span ref="wordEl" class="lg-reveal__word-inner"><slot name="word" /></span>
    </span>
    <span
      ref="markEl"
      :aria-hidden="shown"
      class="lg-reveal__face lg-reveal__mark"
      :style="{ opacity: shown ? 0 : 1 }"
    >
      <slot />
    </span>
  </span>
</template>
