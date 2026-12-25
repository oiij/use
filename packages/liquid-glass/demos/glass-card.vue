<script setup lang="ts">
import { GlassCard } from '@oiij/liquid-glass'
import { onMounted, ref } from 'vue'

/** 今天的星期与日期：挂载后再读，免得 prerender 把当时的日期冻住。 */
const today = ref<Date | null>(null)
onMounted(() => {
  today.value = new Date()
})

function weekday() {
  return today.value
    ? today.value.toLocaleDateString('zh-CN', { weekday: 'long' })
    : '今天'
}
const day = () => today.value?.getDate() ?? '--'

/** 跑马灯的颜色：上游 basic 那六色。 */
const colours = ['#0a84ff', '#ff6b3d', '#30d158', '#ff375f', '#ffd60a', '#bf5af2']
const shift = (row: number) => colours.map((_, i) => colours[(i + row * 3) % colours.length]!)

const events = [
  { title: '设计评审', note: '10:00 · Studio', colour: '#0a84ff' },
  { title: '晨会', note: '14:30 · 4 号会议', colour: '#ff6b3d' },
]

const devices = [
  { name: '手机', level: 82 },
  { name: '耳机', level: 64 },
  { name: '手表', level: 18 },
]

/** 正在播放：38% 已播。 */
const played = 0.38

/** 壁纸：上游 widgets 那条斜切的五段色。 */
const wallpaper = 'linear-gradient(155deg, #0a84ff 0 24%, #5e5ce6 24% 46%, #bf5af2 46% 66%, #ff375f 66% 84%, #ff9f0a 84%)'
</script>

<template>
  <div class="gc-demo">
    <!-- 一、两张活的卡压在滑动的色带上（上游 glass-card-basic） -->
    <p class="gc-demo__lead">
      背后两排颜色在滑，卡片的边缘把它们一只只折过去，所以这里是 <code>live</code>：每一帧都重画背后。
    </p>
    <div class="gc-stage">
      <div class="gc-stage__rows" aria-hidden="true">
        <div class="gc-row" style="--gc-dur: 40s">
          <div v-for="half in 2" :key="`a${half}`" class="gc-row__half">
            <span
              v-for="(colour, i) in shift(0)"
              :key="i"
              class="gc-pill"
              :style="{ background: colour }"
            />
          </div>
        </div>
        <div class="gc-row gc-row--reverse" style="--gc-dur: 48s">
          <div v-for="half in 2" :key="`b${half}`" class="gc-row__half">
            <span
              v-for="(colour, i) in shift(1)"
              :key="i"
              class="gc-pill"
              :style="{ background: colour }"
            />
          </div>
        </div>
      </div>

      <!-- 天气：默认就是这样——不写 surface 也是磨砂的卡片。 -->
      <GlassCard live class="gc-weather">
        <div>
          <p class="gc-weather__city">
            哈尔滨
            <svg viewBox="0 0 12 12" class="gc-weather__pin" aria-hidden="true">
              <path d="M6 0 12 10 6 8 0 10Z" fill="currentColor" />
            </svg>
          </p>
          <p class="gc-weather__temp">
            -16°
          </p>
        </div>
        <div class="gc-weather__now">
          <p class="gc-weather__sky">
            多云
          </p>
          <p class="gc-weather__range">
            高 -9° 低 -21°
          </p>
        </div>
      </GlassCard>

      <!-- 日程：默认的磨砂卡片。 -->
      <GlassCard live class="gc-agenda">
        <div class="gc-agenda__head">
          <p class="gc-agenda__day">
            {{ weekday() }}
          </p>
          <p class="gc-agenda__date">
            {{ day() }}
          </p>
        </div>
        <ul class="gc-agenda__list">
          <li v-for="event in events" :key="event.title" class="gc-agenda__item">
            <span class="gc-agenda__bar" :style="{ background: event.colour }" />
            <span>
              <span class="gc-agenda__title">{{ event.title }}</span>
              <span class="gc-agenda__note">{{ event.note }}</span>
            </span>
          </li>
        </ul>
      </GlassCard>
    </div>

    <!-- 二、壁纸上的 widget（上游 glass-card-widgets） -->
    <p class="gc-demo__lead">
      静止的壁纸上，背后什么都不动，所以不需要 <code>live</code>：像这套组件里每一块玻璃一样，它只在有变化时重画，停下来就不画。
    </p>
    <div class="gc-wall" :style="{ backgroundImage: wallpaper }">
      <div class="gc-wall__shapes" aria-hidden="true">
        <span class="gc-wall__shape gc-wall__shape--yellow" />
        <span class="gc-wall__shape gc-wall__shape--green" />
        <span class="gc-wall__shape gc-wall__shape--white" />
      </div>

      <div class="gc-wall__grid">
        <!-- 活动：一个环、一个数。 -->
        <GlassCard class="gc-tile">
          <span class="gc-ring" aria-hidden="true" />
          <div>
            <p class="gc-tile__number">
              420<span class="gc-tile__goal">/600</span>
            </p>
            <p class="gc-tile__value gc-tile__value--rose">
              活动 · 千卡
            </p>
          </div>
        </GlassCard>

        <!-- 电量：每台设备一行。 -->
        <GlassCard class="gc-tile">
          <div v-for="device in devices" :key="device.name" class="gc-batt">
            <p class="gc-batt__line">
              <span class="gc-batt__name">{{ device.name }}</span>
              <span class="gc-batt__level">{{ device.level }}%</span>
            </p>
            <span class="gc-batt__track">
              <span
                class="gc-batt__fill"
                :style="{ width: `${device.level}%`, background: device.level > 20 ? '#30d158' : '#ff375f' }"
              />
            </span>
          </div>
        </GlassCard>

        <!-- 正在播放：封面、曲名、进度。 -->
        <GlassCard class="gc-tile gc-tile--wide">
          <span class="gc-cover" aria-hidden="true" />
          <div class="gc-track">
            <p class="gc-track__eyebrow">
              Now playing
            </p>
            <p class="gc-track__title">
              Slow Liquid
            </p>
            <p class="gc-track__artist">
              Glasswork
            </p>
            <span class="gc-track__rail">
              <span class="gc-track__bar" :style="{ width: `${played * 100}%` }" />
            </span>
            <p class="gc-track__time">
              <span>1:12</span>
              <span>-2:04</span>
            </p>
          </div>
        </GlassCard>
      </div>
    </div>

    <!-- 三、参数对照：每个 prop 一句，尺寸与内边距由 class 给，圆角默认 28px -->
    <p class="gc-demo__lead">
      下面每张卡只改一个参数。默认是 <code>frosted</code>；给了 <code>tint</code> / <code>blur</code> / <code>optics</code> 就回到 <code>liquid</code>。
    </p>
    <div class="gc-params">
      <span class="gc-params__word" aria-hidden="true">LIQUID</span>

      <GlassCard class="gc-param">
        <p class="gc-param__title">
          默认
        </p>
        <p class="gc-param__note">
          不写 <code>surface</code>：磨砂。
        </p>
      </GlassCard>

      <GlassCard class="gc-param" tint-amount="clear">
        <p class="gc-param__title">
          tintAmount="clear"
        </p>
        <p class="gc-param__note">
          0：背后更透更利。
        </p>
      </GlassCard>

      <GlassCard class="gc-param" tint-amount="tinted">
        <p class="gc-param__title">
          tintAmount="tinted"
        </p>
        <p class="gc-param__note">
          1：更糊更平。
        </p>
      </GlassCard>

      <GlassCard class="gc-param" tint-color="#1d4ed899">
        <p class="gc-param__title">
          tintColor
        </p>
        <p class="gc-param__note">
          <code>#1d4ed899</code>：不透明度就是强度。
        </p>
      </GlassCard>

      <GlassCard class="gc-param" surface="clear">
        <p class="gc-param__title">
          surface="clear"
        </p>
        <p class="gc-param__note">
          不磨砂：边缘分色。
        </p>
      </GlassCard>

      <GlassCard class="gc-param" surface="liquid" :tint="0.5" :blur="6">
        <p class="gc-param__title">
          surface="liquid"
        </p>
        <p class="gc-param__note">
          <code>tint=0.5</code>、<code>blur=6</code>。
        </p>
      </GlassCard>

      <GlassCard class="gc-param gc-param--solid" material="tinted" bg-sky-500>
        <p class="gc-param__title">
          material="tinted"
        </p>
        <p class="gc-param__note">
          不透明的卡：底色由 <code>bg-*</code> 给。
        </p>
      </GlassCard>

      <GlassCard class="gc-param" :adaptive="false">
        <p class="gc-param__title">
          :adaptive="false"
        </p>
        <p class="gc-param__note">
          不跟背后走，字色也不换。
        </p>
      </GlassCard>
    </div>
  </div>
</template>

<style scoped>
.gc-demo {
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: #171717;
}

:is(.dark, [data-theme='dark']) .gc-demo {
  color: #fff;
}

.gc-demo__lead {
  margin: 18px 0 0;
  font-size: 13px;
  line-height: 1.7;
  opacity: 0.72;
}

.gc-demo__lead code {
  font-size: 12px;
}

/* 一、色带 + 两张活卡 */
.gc-stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  overflow: hidden;
  margin-top: 12px;
  padding: 56px 16px;
  border-radius: 20px;
  background: linear-gradient(135deg, #f8fafc, #eef2ff 55%, #fdf2f8);
  mask-image: linear-gradient(90deg, transparent 0, #000 10%, #000 90%, transparent 100%);
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 10%, #000 90%, transparent 100%);
}

:is(.dark, [data-theme='dark']) .gc-stage {
  background: linear-gradient(135deg, #0e0e11, #17171c 55%, #101013);
}

.gc-stage__rows {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
}

.gc-row {
  display: flex;
  width: max-content;
  animation: gc-marquee var(--gc-dur, 40s) linear infinite;
}

.gc-row--reverse {
  animation-direction: reverse;
}

.gc-row__half {
  display: flex;
  flex-shrink: 0;
  gap: 12px;
  padding-right: 12px;
}

.gc-pill {
  display: block;
  width: 96px;
  height: 48px;
  flex-shrink: 0;
  border-radius: 999px;
}

@keyframes gc-marquee {
  to {
    transform: translateX(-50%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .gc-row {
    animation: none;
  }
}

.gc-weather {
  position: relative;
  display: flex;
  width: 176px;
  height: 176px;
  flex-direction: column;
  justify-content: space-between;
  padding: 16px;
}

.gc-weather__city {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  font-size: 13px;
  font-weight: 600;
}

.gc-weather__pin {
  width: 10px;
  height: 10px;
}

.gc-weather__temp {
  margin: 2px 0 0;
  font-size: 44px;
  font-weight: 300;
  line-height: 1;
  letter-spacing: -0.04em;
}

.gc-weather__now {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
}

.gc-weather__sky,
.gc-weather__range {
  margin: 0;
}

.gc-weather__range {
  opacity: 0.8;
}

.gc-agenda {
  position: relative;
  display: flex;
  width: 256px;
  height: 176px;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px;
}

.gc-agenda__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.gc-agenda__day {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.gc-agenda__date {
  margin: 0;
  font-size: 34px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.05em;
  font-variant-numeric: tabular-nums;
}

.gc-agenda__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.gc-agenda__item {
  display: flex;
  align-items: stretch;
  gap: 10px;
}

.gc-agenda__bar {
  width: 4px;
  flex-shrink: 0;
  border-radius: 999px;
}

.gc-agenda__title {
  display: block;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.25;
}

.gc-agenda__note {
  display: block;
  font-size: 11px;
  font-weight: 500;
  opacity: 0.8;
}

/* 二、壁纸上的 widget */
.gc-wall {
  position: relative;
  display: flex;
  justify-content: center;
  overflow: hidden;
  margin-top: 12px;
  padding: 40px 12px;
  border-radius: 24px;
}

.gc-wall__shapes {
  position: absolute;
  inset: 0;
}

.gc-wall__shape {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gc-wall__shape--yellow {
  top: -40px;
  left: 8%;
  width: 160px;
  height: 160px;
  background: #ffd60a;
}

.gc-wall__shape--green {
  top: 38%;
  right: 6%;
  width: 224px;
  height: 224px;
  background: #30d158;
}

.gc-wall__shape--white {
  bottom: -64px;
  left: 22%;
  width: 192px;
  height: 192px;
  background: #fff;
}

.gc-wall__grid {
  position: relative;
  display: grid;
  width: 100%;
  max-width: 316px;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.gc-tile {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  aspect-ratio: 1;
  padding: 14px;
  color: #171717;
}

.gc-tile--wide {
  grid-column: span 2;
  flex-direction: row;
  align-items: center;
  gap: 14px;
  aspect-ratio: auto;
  padding: 14px;
}

.gc-ring {
  display: block;
  width: 64px;
  aspect-ratio: 1;
  border-radius: 999px;
  background: conic-gradient(#ff375f 70%, rgb(255 55 95 / 0.22) 0);
  mask-image: radial-gradient(farthest-side, transparent calc(100% - 9px), #000 calc(100% - 8px));
  -webkit-mask-image: radial-gradient(farthest-side, transparent calc(100% - 9px), #000 calc(100% - 8px));
}

.gc-tile__number {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}

.gc-tile__goal {
  opacity: 0.5;
}

.gc-tile__value {
  margin: 4px 0 0;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
}

.gc-tile__value--rose {
  color: #ff375f;
}

.gc-batt {
  display: block;
}

.gc-batt__line {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
}

.gc-batt__name {
  flex: 1;
}

.gc-batt__level {
  opacity: 0.6;
  font-variant-numeric: tabular-nums;
}

.gc-batt__track {
  display: block;
  height: 4px;
  overflow: hidden;
  margin-top: 6px;
  border-radius: 999px;
  background: rgb(0 0 0 / 0.15);
}

.gc-batt__fill {
  display: block;
  height: 100%;
  border-radius: 999px;
}

.gc-cover {
  width: 72px;
  height: 72px;
  flex-shrink: 0;
  border-radius: 16px;
  background:
    radial-gradient(circle at 30% 30%, #ffd60a 0 22%, transparent 23%), linear-gradient(135deg, #ff375f, #5e5ce6);
}

.gc-track {
  min-width: 0;
  flex: 1;
}

.gc-track__eyebrow {
  margin: 0;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.6;
}

.gc-track__title {
  overflow: hidden;
  margin: 4px 0 0;
  font-size: 17px;
  font-weight: 600;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gc-track__artist {
  overflow: hidden;
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  opacity: 0.6;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gc-track__rail {
  display: block;
  height: 4px;
  overflow: hidden;
  margin-top: 12px;
  border-radius: 999px;
  background: rgb(0 0 0 / 0.15);
}

.gc-track__bar {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: currentColor;
}

.gc-track__time {
  display: flex;
  justify-content: space-between;
  margin: 6px 0 0;
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  opacity: 0.6;
}

/* 三、参数对照 */
.gc-params {
  position: relative;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
  overflow: hidden;
  margin-top: 12px;
  padding: 40px 20px;
  border-radius: 20px;
  background-image:
    repeating-linear-gradient(104deg, rgb(255 255 255 / 0) 0 22px, rgb(255 255 255 / 0.32) 22px 46px),
    linear-gradient(135deg, #38bdf8, #34d399 48%, #fbbf24);
}

/* 暗色页：底也跟着暗下来，字与卡片才跟着换成浅色（真实的深色页面不会是一块亮彩色）。 */
:is(.dark, [data-theme='dark']) .gc-params {
  background-image:
    repeating-linear-gradient(104deg, rgb(255 255 255 / 0) 0 22px, rgb(255 255 255 / 0.07) 22px 46px),
    linear-gradient(135deg, #0b2a3d, #0b2e22 48%, #3d3208);
}

.gc-params__word {
  position: absolute;
  top: 50%;
  left: 50%;
  font-size: 120px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: rgb(17 24 39 / 0.14);
  transform: translate(-50%, -50%);
  pointer-events: none;
  white-space: nowrap;
}

:is(.dark, [data-theme='dark']) .gc-params__word {
  color: rgb(255 255 255 / 0.12);
}

.gc-param--solid {
  color: #fff;
}

.gc-param {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 120px;
  padding: 14px;
}

.gc-param__title {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
}

.gc-param__note {
  margin: 4px 0 0;
  font-size: 11px;
  line-height: 1.5;
  opacity: 0.7;
}

.gc-param__note code {
  font-size: 10px;
}
</style>
