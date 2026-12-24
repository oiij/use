<script setup lang='ts'>
import type { LoadingProviderInst } from '@oiij/naive-ui/components'
import { NLoadingProvider } from '@oiij/naive-ui/components'
import { NAlert, NButton, NCard, NFlex, NInput, NInputNumber, NSwitch, NTag } from 'naive-ui'
import { ref, useTemplateRef } from 'vue'

const loadingRef = useTemplateRef<LoadingProviderInst>('loading-ref')

const show = ref(false)
const text = ref('加载中…')
const autoClose = ref(1500)
const blur = ref(true)
const useMaskStyle = ref(false)
const customSlot = ref(false)
const events = ref<string[]>([])

const maskStyle = {
  backgroundColor: 'rgba(24, 160, 88, 0.25)',
  backdropFilter: 'saturate(120%)',
}

function record(event: string) {
  events.value.unshift(`${new Date().toLocaleTimeString('zh-CN')} ${event}`)
  events.value = events.value.slice(0, 8)
}

function handleShow() {
  const { hide } = loadingRef.value?.show({
    text: text.value,
    duration: autoClose.value || undefined,
  }) ?? { hide: () => {} }
  record(`show() 返回句柄，duration=${autoClose.value || '不自动关闭'}`)
  // 句柄可随时提前关闭，下面按钮演示手动调用
  ;(window as any).__demoHide = hide
}

function handleShowForever() {
  loadingRef.value?.show({ text: '常驻加载，需要手动 hide()', duration: 0 })
  record('show({ duration: 0 }) 常驻显示')
}

function handleHide() {
  loadingRef.value?.hide()
  record('hide()')
}

function handleHideByHandle() {
  const hide = (window as any).__demoHide as (() => void) | undefined
  hide?.()
  record('通过 show() 返回的句柄 hide()')
}
</script>

<template>
  <NLoadingProvider
    ref="loading-ref"
    v-model:show="show"
    :mask="useMaskStyle ? maskStyle : true"
    :blur="blur"
    :duration="autoClose"
    :spin-props="{ size: 'large', stroke: '#18a058' }"
    @update:show="value => record(`update:show → ${value}`)"
  >
    <template v-if="customSlot" #icon>
      <span class="demo-loading-icon">⏳</span>
    </template>
    <template v-if="customSlot" #description>
      <NTag type="success" :bordered="false">
        自定义 description 插槽
      </NTag>
    </template>

    <NCard title="NLoadingProvider">
      <NFlex vertical size="medium">
        <NAlert type="info" :bordered="false">
          组件把 NSpin 挂到 appendTo（默认 body），支持受控 show、v-model:show、命令式 show()/hide() 与自动关闭。
        </NAlert>

        <NFlex align="center" size="small" wrap>
          <NButton type="primary" @click="handleShow">
            show({ text, duration })
          </NButton>
          <NButton @click="handleShowForever">
            常驻 show
          </NButton>
          <NButton @click="handleHide">
            hide()
          </NButton>
          <NButton dashed @click="handleHideByHandle">
            用返回的 hide 句柄关闭
          </NButton>
          <NSwitch v-model:value="show">
            <template #checked>
              v-model:show = true
            </template>
            <template #unchecked>
              v-model:show = false
            </template>
          </NSwitch>
        </NFlex>

        <NFlex align="center" size="small" wrap>
          <span class="demo-loading-label">text</span>
          <NInput v-model:value="text" style="width: 200px" size="small" />
          <span class="demo-loading-label">duration(ms)</span>
          <NInputNumber v-model:value="autoClose" :min="0" :step="500" style="width: 140px" size="small" />
          <span class="demo-loading-label">blur</span>
          <NSwitch v-model:value="blur" size="small" />
          <span class="demo-loading-label">mask 用样式对象</span>
          <NSwitch v-model:value="useMaskStyle" size="small" />
          <span class="demo-loading-label">自定义 icon/description 插槽</span>
          <NSwitch v-model:value="customSlot" size="small" />
        </NFlex>

        <div class="demo-loading-events">
          <div v-for="(item, index) in events" :key="index">
            {{ item }}
          </div>
          <span v-if="!events.length" class="demo-loading-hint">update:show 与调用日志</span>
        </div>
      </NFlex>
    </NCard>
  </NLoadingProvider>
</template>

<style scoped>
.demo-loading-label {
  min-width: 120px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-loading-icon {
  font-size: 20px;
}

.demo-loading-events {
  padding: 12px;
  font-family: monospace;
  font-size: 12px;
  line-height: 1.8;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}

.demo-loading-hint {
  opacity: 0.5;
}
</style>
