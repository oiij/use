<script setup lang="ts">
import { computed } from 'vue'
import { useToast } from './toast-context'

defineOptions({ name: 'GlassToastClose' })

/**
 * 文字形态的关闭钮（「知道了」），与动作并排。
 * 先把 `cancel` 的活儿跑完（返回 Promise 就等它），再把自己关掉。
 */
const { item, hold, close } = useToast()
const cancel = computed(() => item.value.cancel)

async function press() {
  const act = cancel.value
  if (!act)
    return
  const work = (act.onClick ?? act.onCancel)?.()
  if (work && typeof work.then === 'function') {
    hold(true)
    try {
      await work
    }
    catch {
      // 失败了也关：用户已经按过「知道了」。
    }
    finally {
      hold(false)
    }
  }
  close()
}
</script>

<template>
  <button
    v-if="cancel"
    type="button"
    class="lg-toast__btn lg-toast__btn--plain"
    @click.stop="press"
  >
    {{ cancel.label }}
  </button>
</template>
