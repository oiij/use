import type { MaybeComputedElementRef } from '@vueuse/core'
import type { Ref } from 'vue'
import { onClickOutside, onKeyStroke, useEventListener } from '@vueuse/core'
import { ref } from 'vue'

/**
 * 上下文菜单配置选项
 *
 * @example
 * const options: UseContextMenuOptions = {
 *   closeOnClickOutside: true,
 *   closeOnEscape: true,
 *   offset: { x: 10, y: 10 }
 * }
 */
export type UseContextMenuOptions = {
  /** 是否在点击外部时关闭上下文菜单，默认为 true */
  closeOnClickOutside?: boolean
  /** 是否在按 ESC 键时关闭上下文菜单，默认为 true */
  closeOnEscape?: boolean
  /** 上下文菜单的偏移量，默认为 { x: 0, y: 0 } */
  offset?: {
    x: number
    y: number
  }
  /**
   * 菜单元素引用
   *
   * 传入后改用 `onClickOutside` 判断外部点击，点在菜单内部（禁用项、滚动条等）不再关闭菜单；
   * 省略时退化为全局 click 监听，任何点击都会关闭菜单
   */
  menuRef?: MaybeComputedElementRef<HTMLElement>
}

/**
 * 上下文菜单组合式函数
 * 提供右键菜单的显示、隐藏和位置管理功能
 *
 * @param templateRef 可选的元素引用，用于指定监听上下文菜单事件的元素，支持 ref / computed / 组件实例 / getter
 * @param options 上下文菜单配置选项
 * @returns 上下文菜单相关的状态和方法
 *
 * @example
 * // 基本用法
 * const container = ref<HTMLElement>()
 * const { x, y, show, hide } = useContextMenu(container, {
 *   closeOnClickOutside: true,
 *   closeOnEscape: true,
 *   offset: { x: 10, y: 10 }
 * })
 *
 * @example
 * // 在模板中使用
 * // <div ref="container">
 * //   右键点击此处
 * //   <div v-if="show" class="context-menu" :style="{ left: `${x}px`, top: `${y}px` }">
 * //     <div @click="hide">菜单项 1</div>
 * //   </div>
 * // </div>
 */
export function useContextMenu(templateRef?: MaybeComputedElementRef<HTMLElement>, options?: UseContextMenuOptions): UseContextMenuReturns {
  const { closeOnClickOutside = true, closeOnEscape = true, offset = { x: 0, y: 0 }, menuRef } = options ?? {}

  const x = ref(0)
  const y = ref(0)
  const show = ref(false)

  /**
   * 上下文菜单事件处理函数
   * 处理右键点击事件，在鼠标位置显示上下文菜单
   * @param e 鼠标事件对象
   * @example
   * // 手动触发
   * contextMenuEvent(new MouseEvent('contextmenu', { clientX: 100, clientY: 100 }))
   */
  function contextMenuEvent(e: MouseEvent): void {
    e.preventDefault()
    x.value = e.clientX + offset.x
    y.value = e.clientY + offset.y
    show.value = true
  }

  /**
   * 隐藏上下文菜单
   * 关闭显示的上下文菜单
   * @example
   * hide() // 隐藏菜单
   */
  function hide(): void {
    show.value = false
  }

  function handleClickOutside() {
    if (closeOnClickOutside && show.value) {
      hide()
    }
  }

  useEventListener(templateRef, 'contextmenu', contextMenuEvent)

  if (menuRef) {
    // 有菜单元素时只按「点击菜单外部」关闭，避免点在菜单内部（禁用项、滚动条）也收起来
    onClickOutside(menuRef, () => {
      if (show.value) {
        hide()
      }
    })
  }
  else {
    useEventListener('click', handleClickOutside)
  }

  onKeyStroke('Escape', () => {
    if (closeOnEscape && show.value) {
      hide()
    }
  })

  return {
    x,
    y,
    show,
    hide,
    contextMenuEvent,
  }
}

/**
 * useContextMenu 函数的返回类型
 * 包含上下文菜单的状态和方法
 *
 * @example
 * const menu: UseContextMenuReturns = useContextMenu(elRef)
 */
export type UseContextMenuReturns = {
  /** 菜单的 x 坐标（px） */
  x: Ref<number>
  /** 菜单的 y 坐标（px） */
  y: Ref<number>
  /** 菜单是否显示 */
  show: Ref<boolean>
  /** 隐藏菜单 */
  hide: () => void
  /** 在鼠标位置显示菜单 */
  contextMenuEvent: (e: MouseEvent) => void
}
