<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { TabsTriggerProps } from './types'
import { computed, onBeforeUnmount } from 'vue'
import { useTabsContext } from './context'
import { VNodeChildRender } from './render'
import TabsTriggerIcon from './TabsTriggerIcon.vue'

defineOptions({
  name: 'TabsTrigger',
})

const { option, index } = defineProps<TabsTriggerProps>()

const ctx = useTabsContext()

const active = computed(() => ctx.isActive(option.key))
const disabled = computed(() => ctx.isDisabled(option))
const loading = computed(() => typeof option.loading === 'function' ? option.loading(option) : Boolean(option.loading))
const blocked = computed(() => disabled.value || loading.value)
const closable = computed(() => typeof option.closable === 'function' ? option.closable(option) : Boolean(option.closable))
const closeLabel = computed(() => typeof option.label === 'string' ? `关闭 ${option.label}` : '关闭标签')
const tabIndex = computed(() => blocked.value ? -1 : ctx.isTabStop(option.key) ? 0 : -1)

function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented)
    return
  ctx.select(option)
}

function setElement(element: Element | ComponentPublicInstance | null): void {
  ctx.registerTab(option.key, element instanceof HTMLElement ? element : null)
}

onBeforeUnmount(() => ctx.registerTab(option.key, null))
</script>

<template>
  <div
    :ref="setElement"
    v-bind="option.props"
    role="tab"
    class="o-tabs__tab"
    :class="[`is-${ctx.variant()}`, { 'is-active': active, 'is-disabled': disabled, 'is-loading': loading }]"
    :data-tabs-key="option.key"
    :aria-selected="active"
    :aria-disabled="blocked"
    :aria-busy="loading"
    :tabindex="tabIndex"
    @click="handleClick"
    @keydown="ctx.handleKeydown($event, index)"
  >
    <span
      v-if="loading"
      class="o-tabs__spinner"
      aria-hidden="true"
    />
    <TabsTriggerIcon
      v-else-if="option.icon"
      :icon="option.icon"
      :active="active"
    />
    <span class="o-tabs__label">
      <VNodeChildRender :content="option.label" />
    </span>
    <button
      v-if="closable && !loading"
      type="button"
      class="o-tabs__close"
      :aria-label="closeLabel"
      tabindex="-1"
      @click.stop="ctx.close(option)"
      @keydown.stop
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M4 4l8 8M12 4l-8 8" />
      </svg>
    </button>
  </div>
</template>
