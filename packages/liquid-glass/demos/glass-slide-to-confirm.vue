<script setup lang="ts">
import { GlassSlideToConfirm } from '@oiij/liquid-glass'
import { onBeforeUnmount, onMounted, ref } from 'vue'

const sent = ref(0)
const message = ref('')
const page = ref(1)
const snoozed = ref(0)
const clock = ref('')

let tick = 0

function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/** 上游闹钟卡里的时钟：挂载后才读，服务端渲染不会印出机器时间。 */
function now() {
  return new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
}

onMounted(() => {
  clock.value = now()
  tick = window.setInterval(() => void (clock.value = now()), 1000)
})

onBeforeUnmount(() => window.clearInterval(tick))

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
      <!-- 上游 `glass-slide-to-confirm-compact`：`xl` 的轨道收窄到 256px，标签只有一个词 -->
      <section class="gsc-sec">
        <p class="gsc-sec__title">
          短而厚：xl 轨道收在 256px 里
        </p>
        <div class="gsc-demo__col gsc-demo__col--compact">
          <GlassSlideToConfirm
            label="Send"
            size="xl"
            :action="() => wait(1400)"
            pending-label="Sending"
            success-label="Sent"
            :reset-after="2600"
          />
        </div>
        <span class="gsc-demo__hint">1.4 秒后才成功；成功后 2.6 秒轨道打开，拇指飞回起点</span>
      </section>

      <!-- 上游 `glass-slide-to-confirm-mirror`：躺倒的闹钟。左边自己的时钟，右边 Snooze 与滑块 -->
      <section class="gsc-sec">
        <p class="gsc-sec__title">
          闹钟：空轨道 + 边缘镜像
        </p>
        <div class="gsc-alarm">
          <div class="gsc-alarm__clock">
            <p class="gsc-alarm__caption">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 1.5M5 3.5 3 5.5M19 3.5 21 5.5" />
              </svg>
              <span>该 <b>起床</b> 了</span>
            </p>
            <p class="gsc-alarm__time" :class="{ 'gsc-alarm__time--wait': !clock }">
              {{ clock || '00:00' }}
            </p>
          </div>
          <div class="gsc-alarm__actions">
            <button type="button" class="gsc-alarm__snooze" @click="snoozed += 1">
              Snooze
            </button>
            <GlassSlideToConfirm
              label="滑动以停止"
              size="xl"
              :fill="false"
              mirror
              fill-class-name="gsc-fill-invert"
              success-label="Stopped"
              :reset-after="2600"
              :action="() => {}"
            >
              <template #icon>
                <span class="gsc-alarm__mark" aria-hidden="true" />
              </template>
            </GlassSlideToConfirm>
          </div>
        </div>
        <span class="gsc-demo__hint">
          轨道没有填充（`fill={false}`）：拇指不拖颜色，只把标签带弯，图标在亮页是深色、暗页是白的。
          按住时拇指边缘映出上面那枚橙色按钮{{ snoozed ? ` · 已推后 ${snoozed} 次` : '' }}
        </span>
      </section>

      <!-- 其余能力：失败、整页转场、四档尺寸、自定义填充、禁用 -->
      <section class="gsc-sec">
        <p class="gsc-sec__title">
          失败、整页转场与尺寸
        </p>
        <div class="gsc-demo__row gsc-demo__row--wrap">
          <div class="gsc-demo__col">
            <GlassSlideToConfirm
              label="滑动以发送 ¥240"
              :action="send"
              pending-label="发送中"
              success-label="已发送"
              :reset-after="1800"
            >
              <template #icon>
                <span aria-hidden="true">✈</span>
              </template>
            </GlassSlideToConfirm>
            <span class="gsc-demo__hint">{{ sent ? `已确认 ${sent} 次 · 自定义图标原地换成对勾` : '拖到末端，或用键盘 End / 长按空格' }}</span>
          </div>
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

        <div class="gsc-demo__row gsc-demo__row--wrap">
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
          <div class="gsc-demo__col">
            <GlassSlideToConfirm
              label="滑动以删除"
              fill-class-name="gsc-fill-rose"
              :action="send"
              :reset-after="1800"
              pending-label="删除中"
              success-label="已删除"
            />
            <span class="gsc-demo__hint">自定义填充色（`fillClassName`）</span>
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
            <GlassSlideToConfirm label="禁用" disabled :action="send" />
          </div>
        </div>
      </section>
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
  gap: 26px;
}

.gsc-sec {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.gsc-sec__title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: #334155;
}

.dark .gsc-sec__title {
  color: #cbd5e1;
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

.gsc-demo__col--compact {
  max-width: 256px;
}

.gsc-demo__hint {
  font-size: 12px;
  color: #475569;
}

.dark .gsc-demo__hint {
  color: #cbd5e1;
}

.gsc-alarm {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
  max-width: 640px;
}

@media (min-width: 640px) {
  .gsc-alarm {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.gsc-alarm__clock {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.gsc-alarm__caption {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 17px;
  font-weight: 300;
  color: #525252;
}

.dark .gsc-alarm__caption {
  color: #a3a3a3;
}

.gsc-alarm__caption b {
  font-weight: 600;
}

.gsc-alarm__time {
  margin: 0;
  font-size: 64px;
  font-weight: 600;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: #171717;
}

.dark .gsc-alarm__time {
  color: #fff;
}

.gsc-alarm__time--wait {
  visibility: hidden;
}

.gsc-alarm__actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  max-width: 288px;
}

.gsc-alarm__snooze {
  height: 96px;
  width: 100%;
  border: 0;
  border-radius: 999px;
  background-color: #f97316;
  color: #fff;
  font-size: 20px;
  font-weight: 600;
  cursor: pointer;
  outline: none;
  transition: transform 150ms;
}

.gsc-alarm__snooze:focus-visible {
  box-shadow:
    0 0 0 2px #f97316,
    0 0 0 4px #fff;
}

@media (prefers-reduced-motion: no-preference) {
  .gsc-alarm__snooze:active {
    transform: scale(0.97);
  }
}

/* 拇指的自定义图标：一块方的实心色，随 `currentColor` 走 */
.gsc-alarm__mark {
  display: block;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background-color: currentColor;
}
</style>

<style>
/* `fillClassName` 写在组件内部的元素上，scoped 命中不到，单独放在这里。
   `fill={false}` 时它只给成功那一下的圆盘与文字上色。 */
.gsc-fill-invert {
  background-color: #171717;
  color: #fff;
}

.dark .gsc-fill-invert,
[data-theme='dark'] .gsc-fill-invert {
  background-color: #fff;
  color: #171717;
}

.gsc-fill-rose {
  background-color: #f43f5e;
  color: #fff;
}
</style>
