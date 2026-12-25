<script setup lang="ts">
import { computed } from 'vue'
import { useToast } from './toast-context'

defineOptions({ name: 'GlassToastAction' })

/**
 * 提示上的动作按钮（比如「撤销」）：给了 `href` 就是链接，否则是按钮。
 * 处理函数返回 Promise 时按钮保持 pending（`aria-busy`、透明度 0.6）、提示条不超时。
 */
const { item, pending, hold, announcePending } = useToast()
const action = computed(() => item.value.action)

async function run(event: MouseEvent) {
  const act = action.value
  const job = act?.onClick ?? act?.onAction
  if (!job)
    return
  if (pending.value) {
    event.preventDefault()
    return
  }
  const work = job()
  if (!work || typeof work.then !== 'function')
    return
  pending.value = true
  hold(true)
  // 队列配了 `pendingAnnouncement` 就让读屏说一句：按钮上的字读屏不一定再念。
  announcePending()
  try {
    await work
  }
  catch {
    // 用户自己的活儿失败了也把按钮放开：提示条还在这儿。
  }
  finally {
    pending.value = false
    hold(false)
  }
}
</script>

<template>
  <a
    v-if="action?.href"
    class="lg-toast__btn"
    :href="action.href"
    :aria-busy="pending ? 'true' : undefined"
    @click="run"
  >{{ action.label }}</a>
  <button
    v-else-if="action"
    type="button"
    class="lg-toast__btn"
    :aria-busy="pending ? 'true' : undefined"
    @click.stop="run"
  >
    {{ action.label }}
  </button>
</template>
