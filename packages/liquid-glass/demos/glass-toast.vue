<script setup lang="ts">
import { createToaster, GlassButton, GlassToaster, toast } from '@oiij/liquid-glass'

/** 第二个队列：放在左下角，和右上角那处互不打扰。 */
const corner = createToaster({ max: 3 })

/** 第三个队列：换成磨砂表面，摆在正上方中间。 */
const soft = createToaster({ max: 2 })

function plain() {
  toast('事件已创建')
}

function success() {
  toast.success('已保存', { description: '周五 10:00 · 团队日程' })
}

function undo() {
  toast('已归档', {
    description: '这条消息进了归档',
    action: { label: '撤销', onClick: () => { toast.info('已恢复') } },
  })
}

function stack() {
  toast.success('成功')
  toast.warning('空间不足', { description: '还剩 240 MB' })
  toast.error('保存失败', { action: { label: '重试', onClick: retry } })
}

function retry() {
  toast('重试中…')
}

function stay() {
  toast('这条留 8 秒', { description: '悬停时计时会停', duration: 8_000 })
}

async function work() {
  await toast.promise(
    new Promise(resolve => setTimeout(resolve, 1_600)),
    { loading: '正在保存…', success: '已保存', error: '保存失败' },
  )
}

function elsewhere() {
  corner.push({ title: '左下角的另一处', description: '换了位置，用的是自己的队列' })
  corner.push({ title: '它也会叠起来' })
}

function frosted() {
  soft.push({ title: '磨砂表面的提示条', description: 'surface="frosted" 走面上的磨砂与顶光' })
}
</script>

<template>
  <div class="ts-demo">
    <div class="ts-demo__stage">
      <GlassButton size="sm" @click="plain">
        普通
      </GlassButton>
      <GlassButton size="sm" @click="success">
        成功 + 描述
      </GlassButton>
      <GlassButton size="sm" @click="undo">
        带撤销
      </GlassButton>
      <GlassButton size="sm" @click="stack">
        三条一起
      </GlassButton>
      <GlassButton size="sm" @click="work">
        加载 → 结果
      </GlassButton>
      <GlassButton size="sm" @click="stay">
        留久一点
      </GlassButton>
      <GlassButton size="sm" @click="elsewhere">
        左下角那一处
      </GlassButton>
      <GlassButton size="sm" @click="frosted">
        磨砂那一处
      </GlassButton>
      <p class="ts-demo__hint">
        点「三条一起」看它们怎么叠：再点那一摞就展开成列表，
        列表头能收起、也能全部清除。每条可以拖走、点角上的叉，或者等它自己走。
      </p>
    </div>

    <!-- 放在应用根部一次即可；这里放在 demo 里，效果一样。 -->
    <GlassToaster title="通知" />
    <GlassToaster :toaster="corner" side="bottom" align="start" title="动态" />
    <GlassToaster :toaster="soft" side="top" align="center" title="磨砂" surface="frosted" />
  </div>
</template>

<style scoped>
.ts-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 260px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image:
    linear-gradient(to right, rgb(0 0 0 / 6%) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(0 0 0 / 6%) 1px, transparent 1px),
    linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
  background-size:
    40px 40px,
    40px 40px,
    100% 100%;
}

.dark .ts-demo {
  background-color: #0b1020;
  background-image:
    linear-gradient(to right, rgb(255 255 255 / 8%) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(255 255 255 / 8%) 1px, transparent 1px),
    linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.ts-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.ts-demo__hint {
  flex-basis: 100%;
  margin: 4px 0 0;
  font-size: 13px;
  line-height: 1.6;
  color: #52525b;
}

.dark .ts-demo__hint {
  color: #a1a1aa;
}
</style>
