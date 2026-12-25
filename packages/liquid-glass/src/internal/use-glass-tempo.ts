import type { ComputedRef } from 'vue'
import type { GlassTempo } from '../engine/engine'
import { computed, onBeforeUnmount, ref } from 'vue'
import { glassTempo, onGlassTempo } from '../engine/engine'

/**
 * 一个组件的快慢：自己的 `tempo` 优先，其次页面的（`setGlassTempo`），页面改了跟着变。
 *
 * 上游是 React 的 `useGlassTempo`（`useSyncExternalStore`）；Vue 没有外部 store 订阅，这里自己
 * 接引擎的 `onGlassTempo`，卸载时摘掉。要在 `setup` 里调用。
 *
 * @example
 * ```ts
 * const tempo = useGlassTempo(() => props.tempo)
 * watchEffect(() => (el.dataset.glassTempo = tempo.value))
 * ```
 *
 * **Returns** 当前生效的 `GlassTempo`（响应式）。
 */
export function useGlassTempo(own?: () => GlassTempo | undefined): ComputedRef<GlassTempo> {
  const page = ref(glassTempo())
  const stop = onGlassTempo(() => {
    page.value = glassTempo()
  })
  onBeforeUnmount(stop)
  return computed(() => own?.() ?? page.value)
}
