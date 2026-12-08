import type { InjectionKey, Ref } from 'vue'
import type { AoraBotAppearance } from '../components/aora-bot/types'
import { inject, shallowRef } from 'vue'

/**
 * 外观默认值的注入 key
 */
export const AORA_BOT_APPEARANCE_KEY: InjectionKey<Ref<AoraBotAppearance>> = Symbol('aora-bot-appearance')

const EMPTY_APPEARANCE: AoraBotAppearance = Object.freeze({})
const EMPTY_CONTEXT = shallowRef<AoraBotAppearance>(EMPTY_APPEARANCE)

/**
 * 读取当前子树生效的外观默认值
 *
 * 在 `AoraBotAppearanceProvider` 之外调用时返回空对象。返回值是响应式的，
 * Provider 的 props 变化后自动更新。
 *
 * @returns 外观默认值的响应式引用
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { useAoraBotAppearance } from '@oiij/aora-bot'
 * import { computed } from 'vue'
 *
 * const appearance = useAoraBotAppearance()
 * const face = computed(() => appearance.value.face ?? 'cute')
 * </script>
 * ```
 *
 * **Returns** 当前子树生效的外观默认值引用
 */
export function useAoraBotAppearance(): Ref<AoraBotAppearance> {
  return inject(AORA_BOT_APPEARANCE_KEY, EMPTY_CONTEXT)
}
