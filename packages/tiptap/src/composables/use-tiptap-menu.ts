import type { Editor } from '@tiptap/core'
import type { ComputedRef, ShallowRef } from 'vue'
import { computed, ref, watch } from 'vue'

/**
 * 菜单动作定义
 */
export type TiptapMenuAction<TName extends string = string> = {
  /**
   * 动作唯一名称
   */
  name: TName
  /**
   * 动作标题，用于按钮文字提示
   */
  label: string
  /**
   * 是否处于激活状态
   */
  isActive?: (editor: Editor) => boolean
  /**
   * 是否禁用
   */
  isDisabled?: (editor: Editor) => boolean
  /**
   * 执行动作
   */
  run?: (editor: Editor) => void
}

/**
 * 菜单状态
 */
export type TiptapMenuState<TName extends string = string> = {
  active: Record<TName, boolean>
  disabled: Record<TName, boolean>
}

/**
 * 使用 TipTap 菜单返回值类型
 */
export type UseTiptapMenuReturns<TName extends string = string> = {
  /**
   * 动作激活与禁用状态，跟随编辑器事务自动刷新
   */
  state: ComputedRef<TiptapMenuState<TName>>
  /**
   * 执行动作
   */
  exec: (name: TName) => void
}

/**
 * 使用 TipTap 菜单
 *
 * 监听编辑器事务，集中计算所有动作的激活与禁用状态，避免在模板中重复调用 `isActive`。
 *
 * @param editor - 编辑器实例
 * @param actions - 动作列表
 * @returns 菜单状态与执行方法
 *
 * @example
 * ```ts
 * const actions = [
 *   { name: 'bold', label: '加粗', isActive: e => e.isActive('bold'), run: e => e.chain().focus().toggleBold().run() },
 * ] as const
 *
 * const { state, exec } = useTiptapMenu(editor, actions)
 * exec('bold')
 * ```
 *
 * Returns
 * `state` 为所有动作的激活与禁用状态，`exec` 用于执行指定动作。
 */
export function useTiptapMenu<TName extends string>(
  editor: ShallowRef<Editor | null>,
  actions: readonly TiptapMenuAction<TName>[],
): UseTiptapMenuReturns<TName> {
  const version = ref(0)

  watch(
    editor,
    (instance, _previous, onCleanup) => {
      if (!instance) {
        return
      }
      const refresh = (): void => {
        version.value++
      }
      instance.on('transaction', refresh)
      onCleanup(() => instance.off('transaction', refresh))
    },
    { immediate: true },
  )

  const state = computed<TiptapMenuState<TName>>(() => {
    void version.value
    const instance = editor.value
    const active = {} as Record<TName, boolean>
    const disabled = {} as Record<TName, boolean>
    for (const action of actions) {
      active[action.name] = instance ? (action.isActive?.(instance) ?? false) : false
      disabled[action.name] = instance ? (action.isDisabled?.(instance) ?? false) : true
    }
    return { active, disabled }
  })

  /**
   * 执行动作
   *
   * @param name - 动作名称
   *
   * Returns
   * 无返回值。
   */
  function exec(name: TName): void {
    const instance = editor.value
    if (!instance) {
      return
    }
    actions.find(action => action.name === name)?.run?.(instance)
  }

  return { state, exec }
}
