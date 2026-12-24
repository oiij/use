<script setup lang="ts">
import { GlassButton } from '@oiij/liquid-glass'
import { ref } from 'vue'

const saved = ref(false)
const count = ref(0)
const tints = [0, 0.25, 0.5, 0.75, 1]
const sizes = ['sm', 'md', 'lg', 'xl'] as const

/** 返回 Promise 的 onClick：按钮悬挂到落定为止，期间不接新的按压。 */
async function save() {
  await new Promise(resolve => setTimeout(resolve, 1200))
  saved.value = true
}
</script>

<template>
  <div class="gb-demo">
    <div class="gb-demo__stage">
      <!-- material：清透玻璃弯折页面，着色玻璃取宿主自己的底色。 -->
      <section class="gb-demo__row">
        <p class="gb-demo__label">
          material
        </p>
        <div class="gb-demo__items">
          <GlassButton size="lg">
            清透
          </GlassButton>
          <GlassButton size="lg" material="tinted" class="bg-blue-600 text-white">
            保存
          </GlassButton>
          <GlassButton size="lg" material="tinted" class="bg-rose-600 text-white">
            删除
          </GlassButton>
          <GlassButton size="lg" material="tinted" class="border border-black/15 bg-white text-neutral-900">
            分享
          </GlassButton>
        </div>
      </section>

      <!-- tint：0 让背后透过来，1 整个盖住，中间按比例盖。每个压在自己的实心圆盘上才看得见。 -->
      <section class="gb-demo__row">
        <p class="gb-demo__label">
          tint
        </p>
        <div class="gb-demo__items">
          <div v-for="t in tints" :key="t" class="gb-demo__disc">
            <span class="gb-demo__disc-bg" aria-hidden="true" />
            <GlassButton :tint="t" size="lg" class="w-14 px-0">
              {{ t }}
            </GlassButton>
          </div>
        </div>
      </section>

      <!-- size：高 32 / 40 / 48 / 64。 -->
      <section class="gb-demo__row">
        <p class="gb-demo__label">
          size
        </p>
        <div class="gb-demo__items">
          <GlassButton v-for="s in sizes" :key="s" :size="s" material="tinted" class="bg-emerald-600 text-white">
            {{ s }}
          </GlassButton>
        </div>
      </section>

      <!-- icon + iconPosition；只有图标时必须给 aria-label。 -->
      <section class="gb-demo__row">
        <p class="gb-demo__label">
          icon
        </p>
        <div class="gb-demo__items">
          <GlassButton size="lg" icon-position="start">
            <template #icon>
              <span aria-hidden="true">←</span>
            </template>
            返回
          </GlassButton>
          <GlassButton size="lg" material="tinted" class="bg-violet-600 text-white">
            <template #icon>
              <span aria-hidden="true">→</span>
            </template>
            继续
          </GlassButton>
          <GlassButton size="lg" material="tinted" aria-label="新增" class="w-12 bg-amber-500 px-0 text-neutral-950">
            <template #icon>
              <span aria-hidden="true">＋</span>
            </template>
          </GlassButton>
        </div>
      </section>

      <!-- pull：两个按钮相距 10px，按住一个往邻居拖，两块玻璃会连成一体；右侧的关掉了跟随。 -->
      <section class="gb-demo__row">
        <p class="gb-demo__label">
          pull
        </p>
        <div class="gb-demo__items">
          <div class="gb-demo__pair">
            <GlassButton size="lg" material="tinted" class="bg-neutral-900 text-white">
              按住拖
            </GlassButton>
            <GlassButton size="lg" :pull="false">
              原地不动
            </GlassButton>
          </div>
        </div>
      </section>

      <!-- 标签变化：逐字从模糊与暗处进来（GlassSwap），点一下走一遍。 -->
      <section class="gb-demo__row">
        <p class="gb-demo__label">
          swap
        </p>
        <div class="gb-demo__items">
          <GlassButton @click="count++">
            点了 {{ count }} 次
          </GlassButton>
          <GlassButton tempo="quick" @click="saved = !saved">
            {{ saved ? '已切换' : '切换标签' }}
          </GlassButton>
        </div>
      </section>

      <!-- pending：onClick 返回 Promise，按钮悬挂到落定（1.2s），期间不接第二次按压。 -->
      <section class="gb-demo__row">
        <p class="gb-demo__label">
          pending
        </p>
        <div class="gb-demo__items">
          <GlassButton @click="save">
            {{ saved ? '已保存' : '保存（1.2s）' }}
          </GlassButton>
        </div>
      </section>

      <!-- asChild：玻璃挂到你自己的元素上（这里是 <a>），它自己的 href 与事件都留着。 -->
      <section class="gb-demo__row">
        <p class="gb-demo__label">
          asChild
        </p>
        <div class="gb-demo__items">
          <GlassButton as-child>
            <a href="#glass-button">锚点链接</a>
          </GlassButton>
          <GlassButton tag="a" href="#glass-button">
            tag="a"
          </GlassButton>
        </div>
      </section>

      <!-- 本地扩展：三表面与表单提交。 -->
      <section class="gb-demo__row">
        <p class="gb-demo__label">
          surface
        </p>
        <div class="gb-demo__items">
          <form class="gb-demo__items" @submit.prevent="count++">
            <GlassButton surface="frosted">
              磨砂面
            </GlassButton>
            <GlassButton surface="hybrid">
              混合面
            </GlassButton>
            <GlassButton surface="clear">
              纯清透
            </GlassButton>
            <GlassButton type="submit" tempo="quick">
              提交 {{ count }}
            </GlassButton>
          </form>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* 中性底色：清透玻璃透出的就是这一层，按压的白光才不会被背景染上颜色。 */
.gb-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 320px;
  padding: 34px 26px;
  background-color: #f4f4f5;
}

.dark .gb-demo {
  background-color: #131315;
}

.gb-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.gb-demo__row {
  display: grid;
  grid-template-columns: 88px 1fr;
  align-items: center;
  gap: 14px;
}

.gb-demo__label {
  margin: 0;
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.55;
}

.gb-demo__items {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

/* 按钮本身 10px 一档，按住一个往邻居拖，两块玻璃会连成一体 */
.gb-demo__pair {
  display: flex;
  gap: 10px;
}

/* tint 的 0 与 1 之间只看得见背后有颜色时，所以各配一个实心圆盘 */
.gb-demo__disc {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.gb-demo__disc-bg {
  position: absolute;
  inset: 0;
  left: 50%;
  top: 50%;
  width: 56px;
  height: 56px;
  transform: translate(-50%, -50%);
  border-radius: 999px;
  background: #ff6b35;
}
</style>
