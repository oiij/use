import type { BladeController, View } from '@tweakpane/core'
import type { BladeApi } from 'tweakpane'
import type { PaneConfig } from 'tweakpane/dist/types/pane/pane-config'
import type { Ref } from 'vue'
import * as EssentialsPlugin from '@tweakpane/plugin-essentials'
import { Pane } from 'tweakpane'
import { ref, watchEffect } from 'vue'
import { useDisposable } from '../utils/_utils'

/**
 * FPS 图表控制器
 */
export type FPSGraph = {
  /** 开始记录一帧 */
  begin: () => void
  /** 结束记录一帧 */
  end: () => void
} & BladeApi<BladeController<View>>

/**
 * 控制面板选项
 */
export type PaneOptions = PaneConfig & {
  /**
   * 是否显示面板
   * @default true
   */
  show?: boolean
}

/**
 * usePane 返回类型
 */
export type UsePaneReturns = {
  /** 控制面板实例 */
  pane: Pane
  /** FPS 图表控制器 */
  fpsGraph: FPSGraph
  /** 可见性控制 */
  show: Ref<boolean>
  /** 销毁面板，可重复调用 */
  dispose: () => void
}

/**
 * 使用 Tweakpane 调试面板
 *
 * @param options - 面板选项
 * @returns 面板实例、FPS 图表与可见性控制
 *
 * @example
 * ```ts
 * import { usePane } from '@oiij/three-js/plugins'
 *
 * const { pane, fpsGraph, show } = usePane()
 *
 * pane.addBinding(scene, 'background')
 * show.value = false
 * ```
 */
export function usePane(options?: PaneOptions): UsePaneReturns {
  const { show: initialShow = true, container: customContainer, ...paneOptions } = options ?? {}

  let container = customContainer
  let created = false
  if (!container) {
    const element = document.createElement('div')
    element.style.position = 'fixed'
    element.style.top = '10px'
    element.style.right = '10px'
    element.style.zIndex = '10000'
    document.body.appendChild(element)
    container = element
    created = true
  }

  const pane = new Pane({ container, ...paneOptions })
  pane.registerPlugin(EssentialsPlugin)
  const fpsGraph = pane.addBlade({ view: 'fpsgraph', label: 'fpsgraph' }) as FPSGraph

  const show = ref(initialShow)
  watchEffect(() => {
    pane.hidden = !show.value
  })

  const dispose = useDisposable(() => {
    pane.dispose()
    if (created)
      container?.remove()
  })

  return { pane, fpsGraph, show, dispose }
}
