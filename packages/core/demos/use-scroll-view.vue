<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useScrollView } from '@oiij/use'
import { NAlert, NButton, NFlex, NTag } from 'naive-ui'
import { computed, nextTick, ref, useTemplateRef } from 'vue'

const list = Array.from({ length: 30 }).map((_, i) => `第 ${i + 1} 项`)

// ---------- 垂直列表：默认配置（activeClassName '.active'、enableWheel、debounceDelay 500） ----------
const activeIndex = ref(0)
const vertical = useScrollView(useTemplateRef('scroll-ref'))

// ---------- 水平列表：edgeGap + 自定义 scrollIntoViewOptions ----------
const horizontalActiveIndex = ref(0)
const horizontal = useScrollView(useTemplateRef('scroll-ref-1'), {
  direction: 'horizontal',
  edgeGap: 16,
  scrollIntoViewOptions: { inline: 'center', block: 'nearest' },
})

const verticalActiveText = computed(() => vertical.getActiveElement()?.textContent ?? '（未找到 .active 元素）')
const verticalChildren = computed(() => vertical.getScrollableElements().length)

const horizontalActiveText = computed(() => horizontal.getActiveElement()?.textContent ?? '（未找到 .active 元素）')

/** 修改激活项后等 DOM 更新，再滚动到它 */
async function setVerticalIndex(index: number) {
  activeIndex.value = index
  await nextTick()
  await vertical.scrollToView()
}

async function setHorizontalIndex(index: number) {
  horizontalActiveIndex.value = index
  await nextTick()
  await horizontal.scrollToView()
}

/** scrollToElement：直接滚到某个子元素，不需要它是激活项 */
function scrollToVerticalItem(index: number) {
  const element = vertical.getScrollableElements()[index]
  if (element) {
    vertical.scrollToElement(element, { block: 'center' })
  }
}
</script>

<template>
  <NFlex vertical>
    <NAlert type="info" :bordered="false">
      容器用 wheel 事件接管滚轮（enableWheel 默认 true，会 preventDefault）。activeClassName 默认 '.active'，
      autoScrollOnResize 默认 true —— 调整窗口大小后会自动滚回激活项。
    </NAlert>

    <NFlex align="center" :wrap="true">
      <NButton size="small" @click="setVerticalIndex(0)">
        第一项
      </NButton>
      <NButton size="small" @click="vertical.scrollToPrevious">
        scrollToPrevious()（不改激活态）
      </NButton>
      <NButton size="small" @click="vertical.scrollToNext">
        scrollToNext()（不改激活态）
      </NButton>
      <NButton size="small" @click="setVerticalIndex(list.length - 1)">
        最后一项
      </NButton>
      <NButton size="small" @click="scrollToVerticalItem(12)">
        scrollToElement(第 13 项, block:center)
      </NButton>
      <NTag>getActiveElement: {{ verticalActiveText }}</NTag>
      <NTag>getScrollableElements: {{ verticalChildren }} 个</NTag>
    </NFlex>

    <div
      ref="scroll-ref"
      style="display: flex; flex-direction: column; gap: 10px; height: 240px; overflow: hidden; border: 1px solid #eee; padding: 4px;"
    >
      <div
        v-for="(item, index) in list"
        :key="item"
        :class="[{ active: activeIndex === index }]"
        :style="{
          background: activeIndex === index ? '#d6e4ff' : 'bisque',
          padding: '10px',
          borderRadius: '10px',
        }"
        @click="setVerticalIndex(index)"
      >
        {{ item }}
      </div>
    </div>

    <span>水平滚动（direction: horizontal / edgeGap: 16 / inline: center），点击项切换激活：</span>

    <div
      ref="scroll-ref-1"
      style="display: flex; gap: 10px; height: 70px; overflow: hidden; border: 1px solid #eee; padding: 4px;"
    >
      <div
        v-for="(item, index) in list"
        :key="item"
        :class="[{ active: horizontalActiveIndex === index }]"
        :style="{
          width: '140px',
          flexShrink: 0,
          padding: '10px',
          borderRadius: '10px',
          background: horizontalActiveIndex === index ? '#d6e4ff' : 'bisque',
        }"
        @click="setHorizontalIndex(index)"
      >
        {{ item }}
      </div>
    </div>

    <NTag>水平列表 getActiveElement: {{ horizontalActiveText }}</NTag>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
