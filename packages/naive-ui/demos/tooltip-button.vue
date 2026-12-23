<script setup lang='ts'>
import type { TooltipProps } from 'naive-ui'
import { NTooltipButton } from '@oiij/naive-ui/components'
import { NFlex, NTag } from 'naive-ui'
import { ref } from 'vue'

const clickCount = ref(0)
const lastEvent = ref('')
const placement = ref<TooltipProps['placement']>('top')

function onClick(ev: MouseEvent) {
  clickCount.value += 1
  lastEvent.value = `${ev.type} @ ${Math.round(ev.clientX)},${Math.round(ev.clientY)}`
}
</script>

<template>
  <NFlex vertical size="large">
    <NFlex align="center" size="large" wrap>
      <!-- 最简：tooltip + 默认按钮 -->
      <NTooltipButton tooltip="默认按钮，点击会透传 click 事件" @click="onClick">
        默认
      </NTooltipButton>

      <!-- buttonProps：外观全部交给 naive-ui 的 ButtonProps -->
      <NTooltipButton
        tooltip="次要按钮 + 底部提示"
        :tooltip-props="{ placement: 'bottom' }"
        :button-props="{ type: 'primary', secondary: true }"
        @click="onClick"
      >
        次要按钮
      </NTooltipButton>

      <!-- icon 插槽 + 默认插槽组合 -->
      <NTooltipButton
        tooltip="带图标的按钮"
        :button-props="{ circle: true, tertiary: true }"
        @click="onClick"
      >
        <template #icon>
          <span>?</span>
        </template>
      </NTooltipButton>

      <!-- trigger 插槽：任意元素都能作为触发器 -->
      <NTooltipButton
        tooltip="trigger 插槽可以放任意节点"
        :tooltip-props="{ placement: 'right' }"
      >
        <template #trigger>
          <NTag type="success" round @click="onClick">
            我是 trigger
          </NTag>
        </template>
      </NTooltipButton>

      <!-- tooltip 插槽：富文本提示 -->
      <NTooltipButton
        :tooltip-props="{ placement, trigger: 'click' }"
        :button-props="{ bordered: true }"
        @click="onClick"
      >
        点击查看富文本提示
        <template #tooltip>
          <NFlex vertical size="small">
            <b>tooltip 插槽</b>
            <span>可以放多行内容、标签、链接…</span>
            <NTag size="small" type="warning">
              placement = {{ placement }}
            </NTag>
          </NFlex>
        </template>
      </NTooltipButton>
    </NFlex>

    <NFlex align="center" size="small">
      <NTag :bordered="false" type="info">
        click 次数：{{ clickCount }}
      </NTag>
      <NTag :bordered="false">
        {{ lastEvent || '尚未点击' }}
      </NTag>
    </NFlex>
  </NFlex>
</template>
