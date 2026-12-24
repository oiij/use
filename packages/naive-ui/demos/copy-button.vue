<script setup lang='ts'>
import { NCopyButton } from '@oiij/naive-ui/components'
import { NAlert, NDivider, NFlex, NInput, NSelect, NSwitch, NTag } from 'naive-ui'
import { ref } from 'vue'

const value = ref('pnpm add @oiij/naive-ui')
const copiedList = ref<string[]>([])
function onCopied(v?: string) {
  copiedList.value = [v ?? '', ...copiedList.value].slice(0, 5)
}

// 反馈开关
const showTooltip = ref(true)
const successIcon = ref(true)
const successDuration = ref(1500)
const tooltipText = ref('复制')
const successText = ref('复制成功')
const durationOptions = [
  { label: '800 ms', value: 800 },
  { label: '1500 ms（默认）', value: 1500 },
  { label: '3000 ms', value: 3000 },
  { label: '常驻，直到下次复制（0）', value: 0 },
]

// config 直接透传给 @vueuse/core 的 useClipboard
const legacyConfig = { legacy: true } as const
</script>

<template>
  <NFlex vertical size="large">
    <NAlert type="info" :bordered="false">
      默认按钮 tiny + quaternary：点一下复制，图标切成对勾并弹入，提示文案同时变成「复制成功」，<code>successDuration</code> 后自动还原。
    </NAlert>

    <NFlex align="center" size="small">
      <NInput v-model:value="value" style="width: 320px" placeholder="待复制的内容" />
      <NCopyButton :value="value" @copied="onCopied" />
    </NFlex>

    <NDivider title-placement="left">
      可配置反馈
    </NDivider>

    <NFlex align="center" size="large" wrap>
      <NFlex align="center" size="small">
        <span class="demo-label">showTooltip</span>
        <NSwitch v-model:value="showTooltip" />
      </NFlex>
      <NFlex align="center" size="small">
        <span class="demo-label">successIcon</span>
        <NSwitch v-model:value="successIcon" />
      </NFlex>
      <NFlex align="center" size="small">
        <span class="demo-label">successDuration</span>
        <NSelect v-model:value="successDuration" :options="durationOptions" style="width: 220px" size="small" />
      </NFlex>
    </NFlex>

    <NFlex align="center" size="small" wrap>
      <NInput v-model:value="tooltipText" style="width: 160px" size="small" placeholder="tooltip 文案" />
      <NInput v-model:value="successText" style="width: 160px" size="small" placeholder="successTooltip 文案" />
      <NCopyButton
        :value="value"
        :show-tooltip="showTooltip"
        :success-icon="successIcon"
        :success-duration="successDuration"
        :tooltip="tooltipText"
        :success-tooltip="successText"
        :button-props="{ size: 'small', tertiary: true, type: 'primary' }"
        @copied="onCopied"
      />
    </NFlex>

    <NDivider title-placement="left">
      不显示 Tooltip
    </NDivider>

    <NFlex align="center" size="large" wrap>
      <!-- 只靠对勾图标反馈，完全不弹提示层 -->
      <NCopyButton
        :value="value"
        :show-tooltip="false"
        :button-props="{ size: 'small', bordered: true }"
        @copied="onCopied"
      />
      <NCopyButton
        :value="value"
        :show-tooltip="false"
        :success-duration="0"
        :button-props="{ size: 'small', dashed: true, type: 'success' }"
        @copied="onCopied"
      >
        <template #success-icon>
          <span class="demo-check">✓</span>
        </template>
      </NCopyButton>
    </NFlex>

    <NDivider title-placement="left">
      自定义图标与提示层
    </NDivider>

    <NFlex align="center" size="large" wrap>
      <NCopyButton
        :value="value"
        :tooltip-props="{ placement: 'bottom', trigger: 'hover' }"
        :button-props="{ size: 'small', tertiary: true, type: 'primary' }"
        @copied="onCopied"
      >
        <template #icon>
          <span>⧉</span>
        </template>
        <template #success-icon>
          <span>✔</span>
        </template>
      </NCopyButton>

      <!-- tooltip 插槽可放任意内容，复制成功后仍然只渲染这个插槽 -->
      <NCopyButton
        :value="value"
        :tooltip-props="{ placement: 'right' }"
        :button-props="{ size: 'small', round: true }"
        @copied="onCopied"
      >
        <template #tooltip>
          <span class="demo-tooltip">点我复制 <b>命令</b></span>
        </template>
      </NCopyButton>

      <!-- legacy 降级方案，兼容无 navigator.clipboard 的环境 -->
      <NCopyButton
        :value="value"
        :config="legacyConfig"
        :button-props="{ size: 'small', bordered: true }"
        @copied="onCopied"
      >
        <template #icon>
          <span>legacy</span>
        </template>
      </NCopyButton>

      <!-- 复制 JSON -->
      <NCopyButton
        :value="JSON.stringify({ name: 'naive-ui', version: '0.0.93' })"
        :tooltip-props="{ placement: 'left' }"
        :button-props="{ size: 'small', dashed: true }"
        @copied="onCopied"
      />
    </NFlex>

    <div>
      <div class="demo-copy-title">
        copied 事件（最近 5 条）
      </div>
      <NFlex vertical size="small">
        <NTag v-for="(item, index) in copiedList" :key="index" size="small" :bordered="false">
          {{ item }}
        </NTag>
        <span v-if="!copiedList.length" class="demo-copy-empty">还没有复制记录</span>
      </NFlex>
    </div>
  </NFlex>
</template>

<style scoped>
.demo-label {
  font-size: 12px;
  opacity: 0.65;
}

.demo-copy-title {
  margin-bottom: 8px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-copy-empty {
  font-size: 12px;
  opacity: 0.5;
}

.demo-check {
  color: var(--vp-c-green-1, #18a058);
  font-weight: 700;
}

.demo-tooltip b {
  color: var(--vp-c-indigo-1, #2080f0);
}
</style>
