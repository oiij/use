import type { Ref } from 'vue'
import { getCurrentScope, onScopeDispose, readonly, ref } from 'vue'

/** 当前环境是否要求降低动效；服务端渲染或不支持 `matchMedia` 时按「不要求」处理。 */
export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * 「降低动效」偏好的响应式版本：值随系统设置变化，组件销毁时自动摘掉监听。
 *
 * 必须在 `setup()` 顶层或其它活动作用域内调用，否则只能拿到创建时的快照。
 *
 * @example
 * ```ts
 * const reduced = useReducedMotion()
 * if (reduced.value)
 *   return
 * ```
 */
export function useReducedMotion(): Readonly<Ref<boolean>> {
  const reduced = ref(prefersReducedMotion())
  if (typeof matchMedia === 'function') {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      reduced.value = query.matches
    }
    query.addEventListener('change', sync)
    if (getCurrentScope())
      onScopeDispose(() => query.removeEventListener('change', sync))
  }
  return readonly(reduced)
}
