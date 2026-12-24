<script setup lang="ts">
import { GlassSlideToConfirm } from '@oiij/liquid-glass'
import { ref } from 'vue'

const sent = ref(0)
const message = ref('')
const page = ref(1)

function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function send() {
  await wait(900)
  sent.value += 1
}

async function pay() {
  await wait(700)
  throw new Error('余额不足')
}

/** 假装是一次导航：只换页面编号，新内容在同一个 tick 里就位。 */
async function publish() {
  await wait(500)
}

function turnPage() {
  page.value += 1
}

function onError(error: unknown) {
  message.value = error instanceof Error ? error.message : String(error)
}
</script>

<template>
  <div class="gsc-demo">
    <div class="gsc-demo__blobs" aria-hidden="true">
      <span class="gsc-demo__blob gsc-demo__blob--sky" />
      <span class="gsc-demo__blob gsc-demo__blob--rose" />
      <span class="gsc-demo__blob gsc-demo__blob--amber" />
    </div>

    <div class="gsc-demo__stage">
      <div class="gsc-demo__row">
        <div class="gsc-demo__col">
          <GlassSlideToConfirm
            label="滑动以发送 £240"
            :action="send"
            pending-label="发送中"
            success-label="已发送"
            :reset-after="1800"
          >
            <template #icon>
              <span aria-hidden="true">✈</span>
            </template>
          </GlassSlideToConfirm>
          <span class="gsc-demo__hint">{{ sent ? `已确认 ${sent} 次` : '拖到末端，或用键盘 End / 长按空格' }}</span>
        </div>
      </div>

      <div class="gsc-demo__row">
        <div class="gsc-demo__col">
          <GlassSlideToConfirm
            label="滑动以支付"
            :action="pay"
            pending-label="支付中"
            error-label="支付失败，再滑一次"
            @error="onError"
          />
          <span class="gsc-demo__hint">{{ message || '动作失败时拇指弹回，指令换成错误文案' }}</span>
        </div>
      </div>

      <div class="gsc-demo__row">
        <div class="gsc-demo__col">
          <GlassSlideToConfirm
            label="滑动以发送并翻页"
            :action="publish"
            :sweep="{ change: turnPage, from: 'center' }"
            pending-label="发送中"
            success-label="已发送"
            :reset-after="2200"
          />
          <span class="gsc-demo__hint">第 {{ page }} 页 · 拖动时页面已随拇指倾身，确认后波浪从拇指下方开出来</span>
        </div>
      </div>

      <div class="gsc-demo__row gsc-demo__row--wrap">
        <div class="gsc-demo__col gsc-demo__col--sm">
          <GlassSlideToConfirm label="小号" size="sm" :action="send" :reset-after="1500" pending-label="处理中" success-label="完成" />
        </div>
        <div class="gsc-demo__col gsc-demo__col--sm">
          <GlassSlideToConfirm label="中号" size="md" :action="send" :reset-after="1500" pending-label="处理中" success-label="完成" />
        </div>
        <div class="gsc-demo__col gsc-demo__col--sm">
          <GlassSlideToConfirm label="大号" size="lg" :action="send" :reset-after="1500" pending-label="处理中" success-label="完成" />
        </div>
        <div class="gsc-demo__col gsc-demo__col--sm">
          <GlassSlideToConfirm label="超大" size="xl" :action="send" :reset-after="1500" pending-label="处理中" success-label="完成" />
        </div>
      </div>

      <div class="gsc-demo__row gsc-demo__row--wrap">
        <div class="gsc-demo__col">
          <GlassSlideToConfirm
            label="滑动以删除"
            fill-class-name="bg-rose-500 text-white"
            :action="send"
            :reset-after="1800"
            pending-label="删除中"
            success-label="已删除"
          />
          <span class="gsc-demo__hint">自定义填充色</span>
        </div>
        <div class="gsc-demo__col">
          <GlassSlideToConfirm
            label="滑动以确认"
            :fill="false"
            mirror
            :action="send"
            :reset-after="1800"
            pending-label="确认中"
            success-label="已确认"
          />
          <span class="gsc-demo__hint">空轨道 + 边缘镜像</span>
        </div>
        <div class="gsc-demo__col">
          <GlassSlideToConfirm label="滑动以继续" disabled :action="send" />
          <span class="gsc-demo__hint">禁用</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gsc-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 320px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gsc-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gsc-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gsc-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gsc-demo__blob--sky {
  width: 190px;
  height: 190px;
  top: -50px;
  left: 4%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gsc-demo__blob--rose {
  width: 150px;
  height: 150px;
  right: 8%;
  bottom: -40px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gsc-demo__blob--amber {
  width: 120px;
  height: 120px;
  right: 30%;
  top: 12%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gsc-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.gsc-demo__row {
  display: flex;
  gap: 18px;
}

.gsc-demo__row--wrap {
  flex-wrap: wrap;
}

.gsc-demo__col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  max-width: 360px;
}

.gsc-demo__col--sm {
  max-width: 220px;
}

.gsc-demo__hint {
  font-size: 12px;
  color: #475569;
}

.dark .gsc-demo__hint {
  color: #cbd5e1;
}
</style>
