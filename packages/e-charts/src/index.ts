import type { ComposeOption, ECharts, EChartsInitOpts } from 'echarts/core'
import type { MaybeRefOrGetter } from 'vue'
import { createEventHook, useDebounceFn, useElementSize } from '@vueuse/core'
import { init } from 'echarts/core'
import { nextTick, onMounted, onUnmounted, shallowRef, toRaw, toValue, watch } from 'vue'

import './register'

export type {
  ComposeOption,
  ECharts,
  EChartsInitOpts,
}

/**
 * ECharts 图表配置类型
 *
 * 默认仅包含基础图表（Bar / Line / Pie）和基础组件的选项。
 * 使用 `register()` 注册更多图表/组件后，可在此基础上通过交集类型扩展。
 *
 * @example
 * ```ts
 * import type { EChartsOption } from '@oiij/e-charts'
 * import type { RadarSeriesOption } from 'echarts/charts'
 * import type { TitleComponentOption } from 'echarts/components'
 *
 * type MyOption = EChartsOption & ComposeOption<RadarSeriesOption | TitleComponentOption>
 * ```
 */
export type EChartsOption = ComposeOption<
  | import('echarts/charts').BarSeriesOption
  | import('echarts/charts').LineSeriesOption
  | import('echarts/charts').PieSeriesOption
  | import('echarts/components').TitleComponentOption
  | import('echarts/components').LegendComponentOption
  | import('echarts/components').TooltipComponentOption
  | import('echarts/components').GridComponentOption
  | import('echarts/components').ToolboxComponentOption
  | import('echarts/components').DatasetComponentOption
>

export {
  BASE_CHARTS,
  BASE_COMPONENTS,
  BASE_FEATURES,
  BASE_RENDERERS,
  installDefaults,
  register,
} from './register'

/**
 * useECharts 选项
 */
export type UseEChartsOptions = {
  /**
   * 图表配置
   */
  chartOption?: MaybeRefOrGetter<EChartsOption>
  /**
   * 是否开启暗黑模式
   */
  darkMode?: MaybeRefOrGetter<boolean>
  /**
   * 初始化选项，透传给 `echarts.init()` 的第三个参数
   */
  initOptions?: EChartsInitOpts
  /**
   * 图表主题，透传给 `echarts.init()` 的第二个参数
   *
   * 设置后 `darkMode` 选项失效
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
   * `setOption` 时是否合并而非替换
   * @default true
   */
  notMerge?: boolean
  /**
   * 是否在 `setOption` 时懒更新（仅在 `notMerge` 为 false 时生效）
   * @default false
   */
  lazyUpdate?: boolean
}

/**
 * useECharts 返回值
 */
export type UseEChartsReturns = {
  /** 模板引用（原样返回，方便链式解构） */
  templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>
  /** ECharts 实例（可空，初始化后才有值） */
  instanceRef: ReturnType<typeof shallowRef<ECharts | null>>
  /** 初始化图表实例 */
  init: () => void
  /** 设置或更新图表配置 */
  setOption: (option?: EChartsOption) => void
  /** 销毁图表实例 */
  dispose: () => void
  /** 调整图表尺寸 */
  resize: () => void
  /** 注册 ECharts 原生事件 */
  on: ECharts['on']
  /** 取消注册 ECharts 原生事件 */
  off: ECharts['off']
  /** 实例渲染完成事件 */
  onRendered: (handler: (instance: ECharts) => void) => void
  /** 配置更新事件 */
  onUpdated: (handler: (option: EChartsOption) => void) => void
  /** 尺寸调整事件 */
  onResized: (handler: (payload: { width: number, height: number }) => void) => void
  /** 实例销毁事件 */
  onDisposed: (handler: () => void) => void
}

/**
 * 使用 ECharts
 *
 * 在 Vue 组件中按需引入并管理 ECharts 实例的生命周期，自动处理容器尺寸监听、暗黑模式切换、配置响应式更新。
 *
 * @param templateRef - 图表容器的模板引用（Vue3.5+ `useTemplateRef` 也返回函数形式，兼容）
 * @param options - 图表选项
 * @returns ECharts 实例和工具方法
 *
 * @example
 * ```vue
 * <script setup>
 * import { ref, useTemplateRef } from 'vue'
 * import { useECharts } from '@oiij/e-charts'
 *
 * const chartRef = useTemplateRef('chart')
 * const opt = ref({
 *   title: { text: '示例图表' },
 *   series: [{ type: 'bar', data: [10, 20, 30] }],
 * })
 *
 * const { onRendered, setOption, dispose } = useECharts(chartRef, {
 *   chartOption: opt,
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
export function useECharts(templateRef: MaybeRefOrGetter<HTMLElement | null | undefined>, options?: UseEChartsOptions): UseEChartsReturns {
  const {
    chartOption,
    darkMode,
    initOptions,
    theme,
    manual = false,
    notMerge = false,
    lazyUpdate = false,
  } = options ?? {}

  const instanceRef = shallowRef<ECharts | null>(null)

  const onRenderedEvent = createEventHook<[ECharts]>()
  const onUpdatedEvent = createEventHook<[EChartsOption]>()
  const onResizedEvent = createEventHook<[{ width: number, height: number }]>()
  const onDisposedEvent = createEventHook()

  function getEl(): HTMLElement | undefined {
    return toValue(templateRef) ?? undefined
  }

  /**
   * 设置或更新图表配置
   *
   * @param option - 图表配置，省略时取 options.chartOption 当前值
   *
   * @example
   * ```ts
   * const { setOption } = useECharts(chartRef)
   * setOption({ series: [{ type: 'line', data: [1, 2, 3] }] })
   * ```
   */
  function setOption(option?: EChartsOption): void {
    const resolved = toRaw(option ?? toValue(chartOption))
    if (resolved && instanceRef.value) {
      instanceRef.value.setOption(resolved as any, notMerge, lazyUpdate)
      onUpdatedEvent.trigger(resolved)
    }
  }

  /**
   * 初始化图表实例
   *
   * @example
   * ```ts
   * const { init } = useECharts(chartRef, { manual: true })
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

    const resolvedTheme = toValue(theme) ?? (toValue(darkMode) ? 'dark' : 'default')
    instanceRef.value = init(el, resolvedTheme, { ...initOptions })

    onRenderedEvent.trigger(instanceRef.value)
    setOption()
  }

  /**
   * 销毁图表实例
   *
   * @example
   * ```ts
   * const { dispose } = useECharts(chartRef)
   * dispose()
   * ```
   */
  function dispose(): void {
    instanceRef.value?.dispose()
    instanceRef.value = null
    onDisposedEvent.trigger()
  }

  /**
   * 调整图表尺寸
   *
   * @example
   * ```ts
   * const { resize } = useECharts(chartRef)
   * window.addEventListener('resize', () => resize())
   * ```
   */
  function resize(): void {
    const el = getEl()
    if (!el || !instanceRef.value) {
      return
    }
    const rect = el.getBoundingClientRect()
    instanceRef.value.resize()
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

  // ===== ECharts 原生事件代理 =====

  /**
   * 注册 ECharts 原生事件
   *
   * 签名与 `ECharts#on` 完全一致，支持两种重载：
   * - `on(eventName, handler, context?)`
   * - `on(eventName, query, handler, context?)`
   *
   * 事件名与回调参数类型均由 ECharts 推导，例如 `'click'` 得到 `ECElementEvent`，`'rendered'` 无参数。
   * 实例未初始化时为无操作。
   *
   * @returns 当前 ECharts 实例；实例未初始化时为 `undefined`
   *
   * @example
   * ```ts
   * const { on } = useECharts(chartRef)
   *
   * on('click', (params) => {
   *   console.log(params.name, params.value)
   * })
   *
   * on('click', { seriesIndex: 0 }, (params) => {
   *   console.log('只响应第 1 个系列', params.value)
   * })
   * ```
   */
  const on: ECharts['on'] = (eventName: string, ...args: any[]): any => {
    const instance = instanceRef.value
    if (!instance) {
      return undefined
    }
    return (instance.on as (eventName: string, ...args: any[]) => ECharts)(eventName, ...args)
  }

  /**
   * 取消注册 ECharts 原生事件
   *
   * 签名与 `ECharts#off` 一致：省略 `handler` 移除该事件的全部监听，省略 `eventName` 移除全部监听。
   * 实例未初始化时为无操作。
   *
   * @returns 当前 ECharts 实例；实例未初始化时为 `undefined`
   *
   * @example
   * ```ts
   * const { on, off } = useECharts(chartRef)
   *
   * const handleClick = (params) => console.log(params.name)
   * on('click', handleClick)
   * off('click', handleClick) // 移除单个监听
   * off('click') // 移除 click 的全部监听
   * ```
   */
  const off: ECharts['off'] = (eventName?: string, handler?: (...args: any[]) => void): any => {
    const instance = instanceRef.value
    if (!instance) {
      return undefined
    }
    return (instance.off as (eventName?: string, handler?: (...args: any[]) => void) => ECharts)(eventName, handler)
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
