<script setup lang="ts">
import type { GlassMaterial } from '../glass-layer/glass-layer-core'
import type { GlassButtonSize } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, useAttrs, useSlots } from 'vue'
import GlassLayer from '../glass-layer/GlassLayer.vue'
import GlassSwap from '../glass-layer/GlassSwap.vue'
import { buttonSizeClass, cName, glassButtonCssr } from './glass-button.cssr'

defineOptions({ name: 'GlassButton' })

const props = withDefaults(defineProps<{
  /** 玻璃外观，默认 `clear` */
  material?: GlassMaterial
  /** 尺寸 */
  size?: GlassButtonSize
  /** 图标位置 */
  iconPosition?: 'start' | 'end'
  /** 清透玻璃的底色覆盖程度（0–1） */
  tint?: number
  /** 按住拖动时玻璃是否跟随指针，默认 `true` */
  pull?: boolean
  /** 渲染的标签名，默认 `button`，可传 `a` 等 */
  tag?: string
  /** 按钮类型，仅 `tag="button"` 时生效 */
  type?: 'button' | 'submit' | 'reset'
  /** `quick` 时标签或图标的切换使用更快的时长 */
  tempo?: 'default' | 'quick'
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
  ]
})
</script>

<template>
  <component
    :is="tag"
    data-glass-host
    :data-glass-tempo="tempo"
    :type="tag === 'button' ? type : undefined"
    :class="classes"
  >
    <GlassLayer :material="material" :tint="tint" :pull="pull" />
    <GlassSwap v-if="iconPosition === 'start' && slots.icon">
      <slot name="icon" />
    </GlassSwap>
    <GlassSwap>
      <slot />
    </GlassSwap>
    <GlassSwap v-if="iconPosition === 'end' && slots.icon">
      <slot name="icon" />
    </GlassSwap>
  </component>
</template>
