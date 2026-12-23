<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useContextMenu } from '@oiij/use'
import { NButton, NFlex, NTag } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

// 用法一：监听指定元素，并传入 menuRef —— 点击菜单内部不会关闭菜单
const { show, x, y, hide } = useContextMenu(
  useTemplateRef('area-ref'),
  { menuRef: useTemplateRef('menu-ref') },
)

// 用法二：不传元素引用，完全手动控制显示位置
const {
  show: manualShow,
  x: manualX,
  y: manualY,
  hide: manualHide,
  contextMenuEvent: openManualMenu,
} = useContextMenu()

const action = ref('')

const menuItems = ['复制', '粘贴', '删除']

function selectItem(name: string) {
  action.value = name
  hide()
}

function triggerManual(event: MouseEvent) {
  openManualMenu(event)
}
</script>

<template>
  <NFlex vertical>
    <div
      ref="area-ref"
      style="height: 140px; display: flex; align-items: center; justify-content: center; background: antiquewhite; border: 1px dashed #999;"
    >
      在区域内点击鼠标右键（坐标 x:{{ x }} y:{{ y }}）
    </div>

    <div
      v-show="show"
      ref="menu-ref"
      :style="{
        position: 'fixed',
        left: `${x}px`,
        top: `${y}px`,
        background: '#fff',
        color: '#333',
        border: '1px solid #ddd',
        borderRadius: '4px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        padding: '4px 0',
        minWidth: '120px',
        zIndex: 3000,
      }"
    >
      <div
        v-for="item in menuItems"
        :key="item"
        style="padding: 6px 12px; cursor: pointer;"
        @click="selectItem(item)"
      >
        {{ item }}
      </div>
    </div>

    <NFlex align="center" :wrap="true">
      <span>手动控制：</span>
      <NButton @click="triggerManual">
        在按钮位置打开菜单
      </NButton>
      <NButton @click="() => manualHide()">
        hide()
      </NButton>
      <NTag>show: {{ manualShow }}</NTag>
      <NTag>x: {{ manualX }} y: {{ manualY }}</NTag>
    </NFlex>

    <div
      v-show="manualShow"
      :style="{
        position: 'fixed',
        left: `${manualX}px`,
        top: `${manualY}px`,
        background: '#1f1f1f',
        color: '#fff',
        padding: '6px 12px',
        borderRadius: '4px',
        zIndex: 3000,
      }"
    >
      手动打开的菜单
    </div>

    <span>最后选择的菜单项：{{ action || '（未选择）' }}</span>
    <span>按 Esc 或点击菜单外部会自动关闭；点在菜单内部不会关闭。</span>
  </NFlex>
</template>

<style scoped lang='less'>

</style>
