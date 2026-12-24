<script setup lang="ts">
import type { VNode } from 'vue'
import type { GlassMaterial, GlassSurface } from '../glass-layer/glass-layer-core'
import type { GlassButtonSize } from './types'
import { useStyle } from '@oiij/css-render'
import { Comment, computed, h, ref, useAttrs, useSlots } from 'vue'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import GlassSwap from '../glass-layer/GlassSwap.vue'
import { buttonSizeClass, cName, glassButtonCssr } from './glass-button.cssr'

defineOptions({ name: 'GlassButton', inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** 玻璃外观，默认 `clear` */
  material?: GlassMaterial
  /** 用哪套玻璃：`frosted` / `hybrid` / `clear`，不写就是这颗引擎本来的清透玻璃（`liquid`）。 */
  surface?: GlassSurface | 'clear'
  /** 尺寸 */
  size?: GlassButtonSize
  /** 图标位置 */
  iconPosition?: 'start' | 'end'
  /** 清透玻璃的底色覆盖程度（0–1） */
  tint?: number
  /** 按住拖动时玻璃是否跟随指针，默认 `true` */
  pull?: boolean
  /**
   * 把玻璃挂到唯一的子元素上，而不是自己渲染 `<button>`（路由链接、`<a>` 这类）。
   *
   * @example
   * ```vue
   * <GlassButton as-child><RouterLink to="/docs">读文档</RouterLink></GlassButton>
   * ```
   */
  asChild?: boolean
  /** 渲染的标签名，默认 `button`，可传 `a` 等；与 `asChild` 二选一 */
  tag?: string
  /** 按钮类型，仅 `tag="button"` 时生效 */
  type?: 'button' | 'submit' | 'reset'
  /** `quick` 时标签或图标的切换使用更快的时长 */
  tempo?: 'default' | 'quick'
  /** 处理中（`onClick` 返回 Promise 期间）给屏幕阅读器的一句话，默认「处理中」 */
  pendingAnnouncement?: string
}>(), {
  material: 'clear',
  size: 'md',
  iconPosition: 'end',
  pull: true,
  tag: 'button',
  type: 'button',
})

const attrs = useAttrs()
const slots = useSlots()

useStyle(cName, glassButtonCssr())

/** `onClick` 返回 Promise 期间的悬挂：不接第二次按压，并告诉屏幕阅读器。 */
const pending = ref(false)

const classes = computed(() => {
  const own = String(attrs.class ?? '')
  const corners = /(?:^|\s)!?rounded-/.test(own) ? '' : 'lg-button--pill'
  // 引擎只把 solid / none 的边框当作玻璃边缘；<button> 默认的 outset 会让着色玻璃
  // 被判为无法绘制，因此着色玻璃补一个实线样式，没有自定义边框时再补零宽度。
  const noBorder = /(?:^|\s)!?border-none(?:\s|$)/.test(own)
  const ownBorder = /(?:^|\s)!?border(?:-|$)/.test(own)
  const border = noBorder ? '' : ownBorder ? 'lg-button--bordered' : 'lg-button--borderless'
  return [
    'lg-button',
    `lg-button--${props.material}`,
    buttonSizeClass[props.size],
    corners,
    props.material === 'tinted' ? border : '',
    // 使用方自己的 class 必须落到根节点：着色玻璃正是从这里的背景色取色。
    own,
  ]
})

/** 除 `class` 与 `onClick` 外的透传属性：这两个另有处理，避免绑两次。 */
const restAttrs = computed(() => {
  const { class: _class, onClick: _click, ...rest } = attrs
  return rest
})

/**
 * 与上游 UI SDK 的按钮同一套语义：`onClick` 返回 Promise 就当它悬挂到落定为止，
 * 期间不接新的按压（`aria-disabled` 而不是 `disabled`，焦点不会丢），并播报一句。
 */
function click(event: MouseEvent) {
  if (pending.value)
    return
  const handler = attrs.onClick as undefined | ((e: MouseEvent) => unknown) | ((e: MouseEvent) => unknown)[]
  if (!handler)
    return
  let result: unknown
  for (const fn of Array.isArray(handler) ? handler : [handler])
    result = fn(event) ?? result
  if (result instanceof Promise) {
    pending.value = true
    void result.finally(() => {
      pending.value = false
    })
  }
}

function content(label?: () => unknown) {
  return [
    h(GlassLayer, { material: props.material, surface: props.surface, tint: props.tint, pull: props.pull }),
    props.iconPosition === 'start' && slots.icon ? h(GlassSwap, null, { default: () => slots.icon?.() }) : null,
    h(GlassSwap, null, { default: () => (label ? label() : slots.default?.()) }),
    props.iconPosition === 'end' && slots.icon ? h(GlassSwap, null, { default: () => slots.icon?.() }) : null,
    pending.value ? h('span', { 'class': 'lg-button__pending', 'aria-hidden': 'true' }) : null,
    pending.value
      ? h('span', { 'class': 'lg-button__sr', 'aria-live': 'polite' }, props.pendingAnnouncement ?? '处理中')
      : null,
  ]
}

/** `asChild` 时的那一个子元素；不是恰好一个就退回 `tag`，并提醒。 */
function onlyChild(): VNode | null {
  const kids = (slots.default?.() ?? []).filter(node => node.type !== Comment)
  if (kids.length !== 1) {
    console.warn(`[liquid-glass] GlassButton 的 asChild 需要恰好一个子元素，收到 ${kids.length} 个，已回退到 <${props.tag}>。`)
    return null
  }
  return kids[0] ?? null
}

function rootProps() {
  return {
    'data-glass-host': '',
    'data-glass-tempo': props.tempo,
    'data-glass-pending': pending.value ? '' : undefined,
    'aria-busy': pending.value ? 'true' : undefined,
    'aria-disabled': pending.value ? 'true' : undefined,
    'class': classes.value,
    ...restAttrs.value,
    'onClick': click,
  }
}

function rootNode() {
  const child = props.asChild ? onlyChild() : null
  if (!child)
    return h(props.tag, { ...rootProps(), type: props.tag === 'button' ? props.type : undefined }, () => content())
  // 玻璃挂到你自己的元素上：它自己的 href / to / 事件都留着，只把它的内容包进玻璃。
  // 这里重建而不是 cloneVNode：`h(vnode, props, children)` 会把数组子节点按字符串拼进元素。
  const own = (child.props ?? {}) as Record<string, unknown>
  const kids = child.children as unknown
  // 子元素的内容可能是字符串、数组，也可能是一组插槽对象。
  const label = kids && typeof kids === 'object' && !Array.isArray(kids) && 'default' in (kids as object)
    ? () => (kids as { default: () => unknown }).default()
    : () => kids as unknown
  return h(child.type as string, { ...own, ...rootProps(), class: [own.class, classes.value] }, content(label))
}

if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) {
  // 纯图标按钮没有可访问名称时，读屏只会念出一个空按钮。
  if (!slots.default && slots.icon && !attrs['aria-label'])
    console.warn('[liquid-glass] GlassButton 只有图标时需要 aria-label，否则屏幕阅读器读不出它是什么。')
}

/** `<component :is>` 只收组件，所以根节点 vnode 交给一个函数式组件代渲染。 */
const Root = () => rootNode()
</script>

<template>
  <component :is="Root" />
</template>
