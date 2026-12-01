<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { ChromeTabItemEmits, ChromeTabItemProps } from './types'
import { computed, h } from 'vue'
import { tabsItemCssName } from './chrome-tabs.cssr'
import LineMdLoadingTwotoneLoop from './icons/LineMdLoadingTwotoneLoop.vue'
import RiCloseLine from './icons/RiCloseLine.vue'
import { resolveBoolean, resolveContent } from './utils'

const { option, itemKey, itemIndex, active, showLine, loading, focusable, iconSize = 20 } = defineProps<ChromeTabItemProps>()

const emit = defineEmits<ChromeTabItemEmits>()

const disabled = computed(() => resolveBoolean(option.disabled, itemKey, itemIndex))
const closable = computed(() => resolveBoolean(option.closable, itemKey, itemIndex))
const tabindex = computed(() => disabled.value || !focusable ? -1 : 0)

function renderLabel(): VNodeChild {
  const content = resolveContent(option.label, itemKey, itemIndex)
  return typeof content === 'string' || typeof content === 'number'
    ? h('span', { class: `${tabsItemCssName}__label` }, content)
    : content
}

function renderIcon(): VNodeChild {
  if (loading)
    return resolveContent(option.loadingIcon, itemKey, itemIndex) ?? h(LineMdLoadingTwotoneLoop)
  return resolveContent(option.icon, itemKey, itemIndex)
}
</script>

<template>
  <div
    :class="[
      tabsItemCssName,
      option.class,
      {
        [`${tabsItemCssName}--active`]: active,
        [`${tabsItemCssName}--disabled`]: disabled,
      },
    ]"
    :style="option.style"
    role="tab"
    :aria-selected="active ? 'true' : 'false'"
    :aria-disabled="disabled || undefined"
    :tabindex="tabindex"
    :data-tab-index="itemIndex"
    @click="emit('select', $event)"
    @contextmenu="emit('contextmenu', $event)"
  >
    <div :class="`${tabsItemCssName}__content`">
      <div :class="`${tabsItemCssName}__icon`" :style="{ fontSize: `${iconSize}px` }">
        <component :is="renderIcon" />
      </div>
      <div :class="`${tabsItemCssName}__slot`">
        <component :is="renderLabel" />
      </div>
      <button
        v-if="closable"
        type="button"
        tabindex="-1"
        aria-label="Close"
        :class="`${tabsItemCssName}__close`"
        @click.stop="emit('close', $event)"
      >
        <RiCloseLine />
      </button>
    </div>
    <div :class="`${tabsItemCssName}__background`">
      <svg width="10" height="10" aria-hidden="true"><path d="M 0 10 A 10 10 0 0 0 10 0 L 10 10 Z" /></svg>
      <div :class="`${tabsItemCssName}__block`" />
      <svg width="10" height="10" aria-hidden="true"><path d="M 0 0 A 10 10 0 0 0 10 10 L 0 10 Z" /></svg>
    </div>
    <div
      :class="[
        `${tabsItemCssName}__line`,
        { [`${tabsItemCssName}__line--show`]: showLine },
      ]"
    />
  </div>
</template>

<style scoped>

</style>
