<script setup lang="ts">
import { createToaster, GlassButton, GlassToastAction, GlassToastClose, GlassToastDescription, GlassToaster, GlassToastTitle, toast } from '@oiij/liquid-glass'

/** 第二个队列：放在左下角，和右上角那处互不打扰。 */
const corner = createToaster({ max: 3 })

/** 第三个队列：换成磨砂表面，摆在正上方中间。 */
const soft = createToaster({ max: 2 })

/** 第四个队列：内容自己摆，靠 `#toast` 插槽 + 组合式部件。 */
const rich = createToaster({ max: 2 })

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

function slow() {
  const id = toast('正在发布…', {
    description: '动作返回 Promise 的那段时间，按钮保持 pending，提示条不会自己走',
    duration: 0,
    action: {
      label: '发布',
      onClick: async () => {
        await new Promise(resolve => setTimeout(resolve, 1_800))
        toast.update(id, { title: '已发布', description: '按钮在等它，等完才放手', type: 'success', duration: 3_000 })
      },
    },
  })
}

function custom() {
  rich.push({
    title: '新邮件',
    description: '设计评审纪要 · 三封未读的新回复在等着你，描述会把这段长文字折成两行',
    type: 'info',
    duration: 8_000,
    cancel: { label: '知道了' },
    data: { folder: '设计组' },
  })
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
      <GlassButton size="sm" @click="slow">
        等一会儿的动作
      </GlassButton>
      <GlassButton size="sm" @click="custom">
        自定义渲染
      </GlassButton>
      <p class="ts-demo__hint">
        点「三条一起」看它们怎么叠：再点那一摞就展开成列表，
        列表头能收起、也能全部清除。每条可以拖走、点角上的叉，或者等它自己走。
        键盘上按 <kbd>Esc</kbd> 请走最新那条，<kbd>F6</kbd> 落到列表头。
      </p>
    </div>

    <!-- 放在应用根部一次即可；这里放在 demo 里，效果一样。 -->
    <GlassToaster title="通知" pending-announcement="正在发布" />
    <GlassToaster :toaster="corner" side="bottom" align="start" title="动态" />
    <GlassToaster :toaster="soft" side="top" align="center" title="磨砂" aria-label="磨砂提示" surface="frosted" />
    <!-- 内容自己摆：件套从 <GlassToast> 的上下文里取那一条的数据，data 是给自己的载荷。 -->
    <GlassToaster :toaster="rich" side="bottom" align="end" title="收件箱" aria-label="收件箱消息">
      <template #toast="{ item }">
        <div class="ts-rich">
          <span class="ts-rich__tag">{{ (item.data as { folder?: string })?.folder ?? '收件箱' }}</span>
          <div class="ts-rich__body">
            <GlassToastTitle />
            <GlassToastDescription />
          </div>
          <GlassToastClose />
          <GlassToastAction />
        </div>
      </template>
    </GlassToaster>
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

.ts-rich {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
}

.ts-rich__tag {
  flex: none;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: #4338ca;
  background: rgb(79 70 229 / 12%);
}

.dark .ts-rich__tag {
  color: #c7d2fe;
  background: rgb(165 180 252 / 18%);
}

.ts-rich__body {
  flex: 1 1 auto;
  min-width: 0;
}
</style>
