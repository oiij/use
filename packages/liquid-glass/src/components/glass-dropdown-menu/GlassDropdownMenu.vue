<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { GlassTempo } from '../../engine/engine'
import type { GlassSurface } from '../glass-layer'
import type { GlassPopupFrom } from '../glass-popup/popup-morph'
import type { GlassPopupAlign, GlassPopupOver, GlassPopupSide } from '../glass-popup/popup-position'
import { computed, ref } from 'vue'
import GlassPopup from '../glass-popup/GlassPopup.vue'
import GlassPopupList from '../glass-popup/GlassPopupList.vue'

defineOptions({ name: 'GlassDropdownMenu' })

const props = withDefaults(defineProps<{
  /** 非受控时的初始展开状态 */
  defaultOpen?: boolean
  /** 让触发器自己变成菜单、表面压在触发器上；`edge` 贴着内侧边缘向外长 */
  over?: GlassPopupOver
  /** `morph` 时表面的入场方向，默认 `top`（表面自上而下落） */
  from?: GlassPopupFrom
  /** 表面相对触发器的方位，默认 `bottom` */
  placement?: GlassPopupSide
  /** 沿方位轴的对齐方式，默认 `center` */
  align?: GlassPopupAlign
  /** 与触发器的间距（px）；不传时 `stretch` 为 12、`morph` 为 0 */
  sideOffset?: number
  /** 局部快慢，不传时跟随页面 */
  tempo?: GlassTempo
  /** 禁用触发器 */
  disabled?: boolean
  /** 内容容器的附加类名 */
  contentClass?: string
  /** 触发器自己是什么玻璃（同 `GlassPopup` 的 `surface`） */
  surface?: GlassSurface
}>(), {
  from: 'top',
  placement: 'bottom',
  align: 'center',
  disabled: false,
})

const emit = defineEmits<{ updateValue: [value: boolean] }>()

defineSlots<{
  /** 触发按钮；把 `attrs` 铺到自己的元素上即可 */
  trigger?: (props: { attrs: Record<string, unknown>, open: boolean }) => VNodeChild
  /** 菜单条目；`close()` 关闭并把焦点还给触发器 */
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

const offset = computed(() => props.sideOffset ?? (props.over ? 0 : 12))
</script>

<template>
  <GlassPopup
    v-model:open="open"
    :opening="over ? 'morph' : 'stretch'"
    :from="from"
    :over="over"
    :placement="placement"
    :align="align"
    :side-offset="offset"
    :tempo="tempo"
    :disabled="disabled"
    haspopup="menu"
    :surface="surface"
    :content-class="['lg-dropdown__content', contentClass].filter(Boolean).join(' ')"
  >
    <template #trigger="{ attrs }">
      <slot name="trigger" :attrs="attrs" :open="open" />
    </template>

    <template #content="{ close, open: isOpen }">
      <GlassPopupList role="menu" :close="close">
        <slot :close="close" :open="isOpen" />
      </GlassPopupList>
    </template>
  </GlassPopup>
</template>
