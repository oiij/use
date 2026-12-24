<script setup lang='ts'>
import type { CSSProperties } from 'vue'
import type { BubbleProps } from './index'
import { useStyle } from '@oiij/css-render'
import { colord } from 'colord'
import { NAvatar, useThemeVars } from 'naive-ui'
import { computed } from 'vue'
import { bubbleCssr, cName } from './bubble.cssr'

const {
  content = '',
  placement = 'start',
  avatar,
  avatarProps,
  name = '',
  datetime = '',
  loading = false,
  typing = false,
  maxWidth = '80%',
} = defineProps<BubbleProps>()

useStyle(cName, bubbleCssr())

const themeVars = useThemeVars()
const isEnd = computed(() => placement === 'end')

/** 浅色气泡背景上的正文色（不随主题翻转，深色主题下同样是深色字） */
const INK_COLOR = 'rgba(0, 0, 0, 0.9)'

/**
 * 判断背景色是否为浅色
 * `end` 气泡的背景是主题 `primaryColor`，浅色 primary（自定义浅色主题）下白字会看不清
 * @param color 背景色
 * @returns 是否为浅色
 */
function isLightColor(color?: string): boolean {
  if (!color)
    return false
  try {
    return colord(color).isLight()
  }
  catch {
    return false
  }
}

const style = computed(() => {
  const vars = themeVars.value
  // 深色 primary 用白字，浅色 primary 换成固定墨色，保证对比度
  // 不能用主题的 textColor1：深色主题下它本身就是近白色，遇到浅色 primary（如 #63e2b7）就是白底白字（实测对比度 1.2）
  const lightPrimary = isLightColor(vars.primaryColor)
  return {
    '--n-bubble-color': isEnd.value ? vars.primaryColor : vars.actionColor,
    // 正文色跟着气泡底色走：end 的底色是 primary，需要按 primary 明暗决定字色
    '--n-bubble-text-color': isEnd.value ? (lightPrimary ? INK_COLOR : '#fff') : vars.textColor1,
    // meta 色（header 的名称/时间、footer）永远渲染在彩色气泡**外面**，底色是页面背景，
    // 因此不能跟着 primary 走白色，否则浅色页面上就是白底白字（实测对比度 1.06）
    '--n-bubble-meta-color': vars.textColor3,
    '--n-bubble-font-size': vars.fontSize,
    '--n-bubble-max-width': typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth,
  } as CSSProperties
})
</script>

<template>
  <div :class="[cName, { [`${cName}--end`]: isEnd, [`${cName}--typing`]: typing && !loading }]" :style="style">
    <div v-if="avatar || $slots.avatar" :class="`${cName}__avatar`">
      <slot name="avatar">
        <NAvatar round :src="avatar" v-bind="avatarProps" />
      </slot>
    </div>
    <div :class="`${cName}__body`">
      <div v-if="name || datetime || $slots.header" :class="`${cName}__header`">
        <slot name="header">
          <span v-if="name" :class="`${cName}__name`">{{ name }}</span>
          <span v-if="datetime" :class="`${cName}__datetime`">{{ datetime }}</span>
        </slot>
      </div>
      <div :class="`${cName}__content`">
        <slot v-if="loading" name="loading">
          <span :class="`${cName}__dots`">
            <i />
            <i />
            <i />
          </span>
        </slot>
        <slot v-else>
          {{ content }}
        </slot>
      </div>
      <div v-if="$slots.footer" :class="`${cName}__footer`">
        <slot name="footer" />
      </div>
    </div>
  </div>
</template>
