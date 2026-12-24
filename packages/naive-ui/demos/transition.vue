<script setup lang='ts'>
import type { TransitionName } from '@oiij/naive-ui/components'
import { NTransition } from '@oiij/naive-ui/components'
import { NButton, NFlex, NSelect, NSlider, NSwitch } from 'naive-ui'
import { ref } from 'vue'

// 内置动画名，与 transition.cssr.ts 的 transitionNames 一致
const transitionNames: TransitionName[] = [
  'fade',
  'fade-up',
  'fade-down',
  'fade-left',
  'fade-right',
  'zoom',
  'zoom-up',
  'zoom-down',
  'zoom-left',
  'zoom-right',
  'slide-up',
  'slide-down',
  'slide-left',
  'slide-right',
]

const name = ref<TransitionName>('fade-up')
const show = ref(true)
const showAll = ref(true)
const duration = ref(300)
const appear = ref(true)

const nameOptions = transitionNames.map(item => ({ label: item, value: item }))
</script>

<template>
  <NFlex vertical size="large">
    <NFlex align="center" size="small">
      <span class="demo-transition-label">name</span>
      <NSelect v-model:value="name" :options="nameOptions" style="width: 160px" size="small" />
      <NButton size="small" @click="show = !show">
        {{ show ? '隐藏' : '显示' }}
      </NButton>
      <span class="demo-transition-label">duration</span>
      <NSlider v-model:value="duration" :min="100" :max="1000" :step="50" style="width: 140px" />
      <span>{{ duration }}ms</span>
      <span class="demo-transition-label">appear</span>
      <NSwitch v-model:value="appear" size="small" />
    </NFlex>

    <div class="demo-transition-stage">
      <NTransition
        :name="name"
        :transition-props="{ duration, appear }"
      >
        <div v-if="show" class="demo-transition-box">
          {{ name }}
        </div>
      </NTransition>
    </div>

    <NFlex align="center" size="small">
      <span class="demo-transition-label">全部内置动画</span>
      <NButton size="small" @click="showAll = !showAll">
        {{ showAll ? '全部隐藏' : '全部显示' }}
      </NButton>
      <span class="demo-transition-hint">（mode 为 out-in，逐个切换时会等上一个动画结束）</span>
    </NFlex>

    <div class="demo-transition-grid">
      <NTransition
        v-for="item in transitionNames"
        :key="item"
        :name="item"
        :transition-props="{ duration }"
      >
        <div v-if="showAll" class="demo-transition-cell">
          {{ item }}
        </div>
      </NTransition>
    </div>

    <div>
      <div class="demo-transition-label">
        自定义 name：类名前缀为 n-（库的 bem 命名空间），自己写对应 6 个类即可
      </div>
      <div class="demo-transition-stage">
        <NTransition name="my-pop">
          <div v-if="show" class="demo-transition-box demo-transition-box--custom">
            my-pop
          </div>
        </NTransition>
      </div>
    </div>
  </NFlex>
</template>

<style scoped>
.demo-transition-label {
  min-width: 140px;
  font-size: 13px;
  opacity: 0.75;
}

.demo-transition-hint {
  font-size: 12px;
  opacity: 0.5;
}

.demo-transition-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 120px;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 12px;
}

.demo-transition-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 160px;
  height: 64px;
  font-size: 13px;
  color: #fff;
  background-color: #18a058;
  border-radius: 8px;
}

.demo-transition-box--custom {
  background-color: #2080f0;
}

.demo-transition-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.demo-transition-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 112px;
  height: 40px;
  font-size: 12px;
  background-color: var(--vp-c-bg-alt, #f2f2f5);
  border-radius: 6px;
}

/* 自定义过渡：n-<name>-enter-from / enter-active / enter-to 与 leave 三件套 */
.n-my-pop-enter-active,
.n-my-pop-leave-active {
  transition:
    transform 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.3s;
}

.n-my-pop-enter-from,
.n-my-pop-leave-to {
  opacity: 0;
  transform: scale(0.6) rotate(-8deg);
}
</style>
