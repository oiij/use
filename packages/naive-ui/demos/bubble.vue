<script setup lang='ts'>
import type { BubblePlacement } from '@oiij/naive-ui/components'
import { NBubble } from '@oiij/naive-ui/components'
import { NAvatar, NButton, NFlex, NInput, NRadio, NRadioGroup, NSlider, NSwitch, NTag } from 'naive-ui'
import { ref } from 'vue'

// 头像用内联 SVG，示例不依赖外网图片
const avatarSrc = 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 40 40\'%3E%3Crect width=\'40\' height=\'40\' rx=\'20\' fill=\'%2318a058\'/%3E%3Ctext x=\'20\' y=\'26\' font-size=\'18\' text-anchor=\'middle\' fill=\'%23fff\'%3EA%3C/text%3E%3C/svg%3E'

const placement = ref<BubblePlacement>('start')
const loading = ref(false)
const typing = ref(true)
const maxWidth = ref(80)
const name = ref('Vue 助手')
const datetime = ref('10:24')
const content = ref('content 属性与默认插槽都能作为正文，loading 时正文会被加载动画替换。')
</script>

<template>
  <NFlex vertical size="large">
    <div class="demo-bubble-panel">
      <!-- 主气泡：受下方控制面板驱动的全部属性 -->
      <NBubble
        :content="content"
        :placement="placement"
        :avatar="avatarSrc"
        :avatar-props="{ size: 32 }"
        :name="name"
        :datetime="datetime"
        :loading="loading"
        :typing="typing"
        :max-width="`${maxWidth}%`"
      />

      <!-- 默认插槽 + header / footer 插槽 + end 侧样式 -->
      <NBubble placement="end" name="我" datetime="10:25" :max-width="`${maxWidth}%`">
        <NFlex vertical size="small">
          <span>默认插槽可以放任意节点，比如标签：</span>
          <NFlex size="small">
            <NTag size="small" type="success">
              已同步
            </NTag>
            <NTag size="small">
              markdown
            </NTag>
          </NFlex>
        </NFlex>
        <template #header>
          <span class="demo-bubble-header">header 插槽覆盖名称与时间</span>
        </template>
        <template #footer>
          <NFlex size="small">
            <NButton size="tiny" quaternary>
              重新生成
            </NButton>
          </NFlex>
        </template>
      </NBubble>

      <!-- avatar 插槽：完全自定义头像 -->
      <NBubble name="自定义头像" datetime="10:26" content="avatar 插槽优先于 avatar 属性。">
        <template #avatar>
          <NAvatar round :size="32" style="background-color: #2080f0">
            自
          </NAvatar>
        </template>
      </NBubble>

      <!-- loading 插槽：替换默认三点动画 -->
      <NBubble loading name="加载插槽" datetime="10:27">
        <template #loading>
          <NTag size="small" type="info" :bordered="false">
            正在思考…
          </NTag>
        </template>
      </NBubble>
    </div>

    <NFlex vertical size="small">
      <NFlex align="center" size="small">
        <span class="demo-bubble-label">placement</span>
        <NRadioGroup v-model:value="placement">
          <NRadio value="start">
            start
          </NRadio>
          <NRadio value="end">
            end
          </NRadio>
        </NRadioGroup>
        <span class="demo-bubble-label">loading</span>
        <NSwitch v-model:value="loading" />
        <span class="demo-bubble-label">typing</span>
        <NSwitch v-model:value="typing" />
      </NFlex>
      <NFlex align="center" size="small">
        <span class="demo-bubble-label">maxWidth</span>
        <NSlider v-model:value="maxWidth" :min="20" :max="100" :step="5" style="width: 160px" />
        <span>{{ maxWidth }}%</span>
      </NFlex>
      <NFlex align="center" size="small">
        <span class="demo-bubble-label">name</span>
        <NInput v-model:value="name" style="width: 160px" />
        <span class="demo-bubble-label">datetime</span>
        <NInput v-model:value="datetime" style="width: 100px" />
      </NFlex>
      <NInput v-model:value="content" type="textarea" :autosize="{ minRows: 1, maxRows: 3 }" placeholder="正文内容" />
    </NFlex>
  </NFlex>
</template>

<style scoped>
.demo-bubble-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 12px;
}

.demo-bubble-header {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.7;
}

.demo-bubble-label {
  min-width: 64px;
  font-size: 12px;
  opacity: 0.65;
}
</style>
