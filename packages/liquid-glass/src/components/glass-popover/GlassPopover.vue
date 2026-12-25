<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { GlassTempo } from '../../engine/engine'
import type { GlassSurface } from '../glass-layer'
import type { GlassPopupFrom } from '../glass-popup/popup-morph'
import type { GlassPopupAlign, GlassPopupOver, GlassPopupSide } from '../glass-popup/popup-position'
import { useStyle } from '@oiij/css-render'
import { computed, ref } from 'vue'
import GlassPopup from '../glass-popup/GlassPopup.vue'
import { cName, glassPopoverCssr } from './glass-popover.cssr'

defineOptions({ name: 'GlassPopover' })

const props = withDefaults(defineProps<{
  /** 非受控时的初始展开状态 */
  defaultOpen?: boolean
  /** 表面的入场方向，默认 `bottom`（表面自下而上升起） */
  from?: GlassPopupFrom
  /** 表面压在触发器上的方式，默认 `center`；`edge` 贴着触发器内侧边缘向外长 */
  over?: GlassPopupOver
  /** 表面相对触发器的方位（`over: 'edge'` 时生效），默认 `bottom` */
  placement?: GlassPopupSide
  /** 沿方位轴的对齐方式，默认 `center` */
  align?: GlassPopupAlign
  /** 表面与触发器之间的间距，默认 0：表面直接压在触发器上 */
  sideOffset?: number
  /** 局部快慢，不传时跟随页面 */
  tempo?: GlassTempo
  /** 禁用触发器 */
  disabled?: boolean
  /** 标题 */
  title?: string
  /** 说明文字 */
  description?: string
  /** 点击浮层外部时关闭，默认开启 */
  closeOnOutsidePress?: boolean
  /** 按 Esc 关闭，默认开启 */
  closeOnEscape?: boolean
  /** 内容容器的附加类名 */
  contentClass?: string
  /** 触发器自己是什么玻璃（同 `GlassPopup` 的 `surface`） */
  surface?: GlassSurface
}>(), {
  from: 'bottom',
  over: 'center',
  placement: 'bottom',
  align: 'center',
  sideOffset: 0,
  disabled: false,
  closeOnOutsidePress: true,
  closeOnEscape: true,
})

const emit = defineEmits<{ updateValue: [value: boolean] }>()

defineSlots<{
  /** 触发按钮；把 `attrs` 铺到自己的元素上即可 */
  trigger?: (props: { attrs: Record<string, unknown>, open: boolean }) => VNodeChild
  /** 浮层内容；`close()` 关闭并把焦点还给触发器 */
  default?: (props: { close: () => void, open: boolean }) => VNodeChild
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
    emit('updateValue', next)
  },
})

useStyle(cName, glassPopoverCssr())
</script>

<template>
  <GlassPopup
    v-model:open="open"
    opening="morph"
    :from="from"
    :over="over"
    :placement="placement"
    :align="align"
    :side-offset="sideOffset"
    :tempo="tempo"
    :disabled="disabled"
    haspopup="dialog"
    :close-on-outside-press="closeOnOutsidePress"
    :close-on-escape="closeOnEscape"
    :surface="surface"
    :content-class="contentClass"
  >
    <template #trigger="{ attrs }">
      <slot name="trigger" :attrs="attrs" :open="open" />
    </template>

    <template #content="{ close, open: isOpen }">
      <div class="lg-popover__body" data-glass-list>
        <h2 v-if="title" class="lg-popover__title">
          {{ title }}
        </h2>
        <p v-if="description" class="lg-popover__description">
          {{ description }}
        </p>
        <div class="lg-popover__content">
          <slot :close="close" :open="isOpen" />
        </div>
      </div>
    </template>
  </GlassPopup>
</template>
