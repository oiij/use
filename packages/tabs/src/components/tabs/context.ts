import type { InjectionKey } from 'vue'
import type { TabsIconMode, TabsOption, TabsVariant } from './types'
import { inject } from 'vue'

/** Tabs 子树共享的上下文 */
export type TabsContext = {
  /** 当前样式变体 */
  variant: () => TabsVariant
  /** 当前图标显示模式 */
  iconMode: () => TabsIconMode
  /** 是否开启减少动画 */
  isReducedMotion: () => boolean
  /** 判断某个 key 是否为当前选中项 */
  isActive: (key: string) => boolean
  /** 判断某个 key 是否可获得 Tab 焦点 */
  isTabStop: (key: string) => boolean
  /** 判断某个选项是否被禁用 */
  isDisabled: (option: TabsOption) => boolean
  /** 选中指定项 */
  select: (option: TabsOption) => void
  /** 触发关闭事件 */
  close: (option: TabsOption) => void
  /** 键盘导航 */
  handleKeydown: (event: KeyboardEvent, index: number) => void
  /** 注册或注销标签元素，用于指示器测量 */
  registerTab: (key: string, element: HTMLElement | null) => void
}

export const tabsKey: InjectionKey<TabsContext> = Symbol('oiij-tabs')

/** 在 TabsTrigger 中获取所属 Tabs 的上下文 */
export function useTabsContext(): TabsContext {
  const context = inject(tabsKey, null)
  if (!context)
    throw new Error('TabsTrigger must be used inside <Tabs>')
  return context
}
