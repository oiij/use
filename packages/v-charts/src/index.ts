import type { IInitOption, ISpec } from '@visactor/vchart'
import type { MaybeRefOrGetter } from 'vue'
import { VChart } from '@visactor/vchart'
import { createEventHook, useDebounceFn, useElementSize } from '@vueuse/core'
import { nextTick, onMounted, onUnmounted, shallowRef, toRaw, toValue, watch } from 'vue'

import './register'

export type {
  IInitOption,
  ISpec,
}

export {
  BASE_CHARTS,
  installDefaults,
  register,
  REGISTER_BASE,
  REGISTER_CARTESIAN,
  REGISTER_POLAR,
} from './register'
export { VChart } from '@visactor/vchart'

/**
 * useVCharts 选项
 */
export type UseVChartsOptions = {
  /**
   * 图表配置（VChart Spec）
   */
  chartOption?: MaybeRefOrGetter<ISpec>
  /**
   * 是否开启暗黑模式
   */
  darkMode?: MaybeRefOrGetter<boolean>
  /**
   * 初始化选项，透传给 `new VChart(spec, options)` 的第二个参数
   */
  initOptions?: IInitOption
  /**
   * 图表主题
   *
   * 设置后 `darkMode` 选项失效。支持 VChart 内置主题名称（`'light'` / `'dark'` / `'vite'` 等）或自定义 `ITheme` 对象
   */
  theme?: MaybeRefOrGetter<string | object>
  /**
   * 是否手动模式
   *
   * 开启后不会自动初始化实例、自动监听容器尺寸变化，需手动调用 `init()` / `dispose()`
   * @default false
   */
  manual?: boolean
  /**
   * 更新 spec 时是否强制合并而非替换
   * @default false
   */
  forceMerge?: boolean
}

/**
 * useVCharts 返回值
 */
export type UseVChartsReturns = {
  /** 模板引用（原样返回，方便链式解构） */
  templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>
  /** VChart 实例（可空，初始化后才有值） */
  instanceRef: ReturnType<typeof shallowRef<VChart | null>>
  /** 初始化图表实例 */
  init: () => void
  /** 设置或更新图表配置 */
  setOption: (option?: ISpec) => void
  /** 销毁图表实例 */
  dispose: () => void
  /** 调整图表尺寸 */
  resize: () => void
  /** 注册 VChart 原生事件 */
  on: VChart['on']
  /** 取消注册 VChart 原生事件 */
  off: VChart['off']
  /** 实例渲染完成事件 */
  onRendered: (handler: (instance: VChart) => void) => void
  /** 配置更新事件 */
  onUpdated: (handler: (option: ISpec) => void) => void
  /** 尺寸调整事件 */
  onResized: (handler: (payload: { width: number, height: number }) => void) => void
  /** 实例销毁事件 */
  onDisposed: (handler: () => void) => void
}

/**
 * 使用 VCharts
 *
 * 在 Vue 组件中按需引入并管理 VChart 实例的生命周期，自动处理容器尺寸监听、暗黑模式切换、配置响应式更新。
 *
 * @param templateRef - 图表容器的模板引用（Vue3.5+ `useTemplateRef` 返回函数形式也兼容）
 * @param options - 图表选项
 * @returns VChart 实例和工具方法
 *
 * @example
 * ```vue
 * <script setup>
 * import { useTemplateRef } from 'vue'
 * import { useVCharts } from '@oiij/v-charts'
 *
 * const chartRef = useTemplateRef('chart')
 *
 * const { onRendered, setOption, dispose } = useVCharts(chartRef, {
 *   chartOption: {
 *     type: 'bar',
 *     data: [{ x: 'A', y: 10 }],
 *     xField: 'x',
 *     yField: 'y',
 *   },
 * })
 *
 * onRendered((instance) => {
 *   console.log('图表渲染完成', instance)
 * })
 * </script>
 *
 * <template>
 *   <div ref="chart" style="width: 100%; height: 400px;"></div>
 * </template>
 * ```
 */
export function useVCharts(templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>, options?: UseVChartsOptions): UseVChartsReturns {
  const {
    chartOption,
    darkMode,
    initOptions,
    theme,
    manual = false,
    forceMerge = false,
  } = options ?? {}

  const instanceRef = shallowRef<VChart | null>(null)

  const onRenderedEvent = createEventHook<[VChart]>()
  const onUpdatedEvent = createEventHook<[ISpec]>()
  const onResizedEvent = createEventHook<[{ width: number, height: number }]>()
  const onDisposedEvent = createEventHook()

  function getEl(): HTMLElement | undefined {
    return toValue(templateRef) ?? undefined
  }

  /**
   * 设置或更新图表配置
   *
   * @param option - 图表配置（VChart Spec），省略时取 options.chartOption 当前值
   *
   * @example
   * ```ts
   * const { setOption } = useVCharts(chartRef)
   * setOption({ type: 'line', data: [...] })
   * ```
   */
  function setOption(option?: ISpec): void {
    const resolved = toRaw(option ?? toValue(chartOption))
    if (resolved && instanceRef.value) {
      instanceRef.value.updateSpecSync(resolved, forceMerge)
      onUpdatedEvent.trigger(resolved)
    }
  }

  /**
   * 初始化图表实例
   *
   * @example
   * ```ts
   * const { init } = useVCharts(chartRef, { manual: true })
   * init()
   * ```
   */
  async function initInstance(): Promise<void> {
    if (instanceRef.value) {
      return
    }
    await nextTick()
    if (instanceRef.value) {
      return
    }
    const el = getEl()
    if (!el) {
      return
    }

    const resolvedTheme = toValue(theme) ?? (toValue(darkMode) ? 'dark' : 'light')

    // 首次初始化时传入空 spec，后续通过 setOption 更新（避免 spec 类型联合歧义，见 Experience 1284349）
    const initSpec = {} as ISpec

    instanceRef.value = new VChart(initSpec, {
      dom: el,
      theme: resolvedTheme as string,
      ...initOptions,
    })

    onRenderedEvent.trigger(instanceRef.value)
    setOption()
  }

  /**
   * 销毁图表实例
   *
   * @example
   * ```ts
   * const { dispose } = useVCharts(chartRef)
   * dispose()
   * ```
   */
  function dispose(): void {
    instanceRef.value?.release()
    instanceRef.value = null
    onDisposedEvent.trigger()
  }

  /**
   * 调整图表尺寸
   *
   * @example
   * ```ts
   * const { resize } = useVCharts(chartRef)
   * window.addEventListener('resize', () => resize())
   * ```
   */
  function resize(): void {
    const el = getEl()
    if (!el || !instanceRef.value) {
      return
    }
    const rect = el.getBoundingClientRect()
    instanceRef.value.resizeSync(rect.width, rect.height)
    onResizedEvent.trigger({ width: rect.width, height: rect.height })
  }

  const debouncedResize = useDebounceFn(resize, 100)

  // ===== watch =====

  // 配置更新自动 setOption
  watch(() => toValue(chartOption), () => setOption(), { deep: true })

  // 主题变化销毁重建
  watch(() => toValue(theme), () => {
    dispose()
    initInstance()
  })
  watch(() => toValue(darkMode), () => {
    dispose()
    initInstance()
  })

  // 自动模式下监听容器尺寸
  if (!manual) {
    const { width, height } = useElementSize(templateRef)
    watch([width, height], ([w, h]) => {
      if (w > 0 && h > 0) {
        debouncedResize()
        initInstance()
      }
    }, { immediate: true })
  }

  // 自动模式下挂载时初始化
  if (!manual) {
    onMounted(() => initInstance())
  }

  onUnmounted(() => dispose())

  // ===== VChart 原生事件代理 =====

  /**
   * 注册 VChart 原生事件
   *
   * 签名与 `VChart#on` 一致，支持两种重载：
   * - `on(eventType, handler)`
   * - `on(eventType, query, handler)`
   *
   * 实例未初始化时为无操作。
   *
   * @example
   * ```ts
   * const { on } = useVCharts(chartRef)
   *
   * on('click', (params) => {
   *   console.log(params.datum)
   * })
   *
   * on('click', { markName: 'bar' }, (params) => {
   *   console.log('只响应指定图元', params.datum)
   * })
   * ```
   */
  const on: VChart['on'] = (eventName: string, queryOrHandler?: any, maybeHandler?: any): void => {
    const instance = instanceRef.value
    if (!instance) {
      return
    }
    if (typeof queryOrHandler === 'function') {
      instance.on(eventName, queryOrHandler)
    }
    else {
      instance.on(eventName, queryOrHandler, maybeHandler)
    }
  }

  /**
   * 取消注册 VChart 原生事件
   *
   * 签名与 `VChart#off` 一致，省略 `handler` 时移除该事件的全部监听。
   * 实例未初始化时为无操作。
   *
   * @example
   * ```ts
   * const { on, off } = useVCharts(chartRef)
   *
   * const handleClick = (params) => console.log(params.datum)
   * on('click', handleClick)
   * off('click', handleClick) // 移除单个监听
   * off('click') // 移除 click 的全部监听
   * ```
   */
  const off: VChart['off'] = (eventName: string, handler?: any): void => {
    instanceRef.value?.off(eventName, handler)
  }

  return {
    templateRef,
    instanceRef,
    init: initInstance,
    setOption,
    dispose,
    resize,
    on,
    off,
    onRendered: onRenderedEvent.on,
    onUpdated: onUpdatedEvent.on,
    onResized: onResizedEvent.on,
    onDisposed: onDisposedEvent.on,
  }
}
