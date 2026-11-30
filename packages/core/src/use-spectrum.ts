import type { MaybeRefOrGetter, ShallowRef } from 'vue'
import type { SpectrumOptions } from './_spectrum-types'
import { useRafFn } from '@vueuse/core'
import { computed, toValue, watch } from 'vue'
import { smoothInto } from './_spectrum-math'
import { createSpectrumRendererState, spectrumRenderers } from './_spectrum-renderers'
import { resolveSpectrumOptions } from './_spectrum-types'

export type {
  SpectrumBarOptions,
  SpectrumCircleBarOptions,
  SpectrumCircleLineOptions,
  SpectrumColor,
  SpectrumLineOptions,
  SpectrumOptions,
  SpectrumType,
} from './_spectrum-types'

/**
 * useSpectrum 返回的控制对象
 * @example
 * const { render, pause, resume, isActive } = useSpectrum(canvasRef, getFrequencyData)
 */
export type UseSpectrumReturns = {
  /**
   * 手动渲染一帧，`manual` 为 true 时使用
   * @example
   * render()
   */
  render: () => void
  /**
   * 暂停渲染循环
   * @example
   * pause()
   */
  pause: () => void
  /**
   * 恢复渲染循环
   * @example
   * resume()
   */
  resume: () => void
  /**
   * 渲染循环是否运行中
   * @example
   * watch(isActive, (active) => console.log(active))
   */
  isActive: Readonly<ShallowRef<boolean>>
}

/**
 * 音频频谱可视化
 *
 * 基于 Canvas 绘制音频频率数据，支持柱状、线性、环形柱状、环形线性四种类型。
 * 画布尺寸与设备像素比变化会自动适配，配置与频率数据均支持响应式。
 *
 * @param canvas Canvas 元素或其引用/取值函数
 * @param frequencyData 返回频率数据的函数或响应式数据，数据范围 0-255
 * @param options 频谱配置选项
 * @returns 渲染控制对象
 *
 * @example
 * ```ts
 * const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas-ref')
 * const { pause, resume } = useSpectrum(canvasRef, getFrequencyData, {
 *   type: 'bar',
 *   color: ['#00FFAA', '#0088FF'],
 *   smoothing: 0.3,
 * })
 * ```
 *
 * @example
 * ```ts
 * // 响应式切换类型与颜色
 * const options = ref<SpectrumOptions>({ type: 'line', color: '#FF6B6B' })
 * const { resume } = useSpectrum(canvasRef, getFrequencyData, options)
 * options.value = { type: 'circle-line', color: ['#FF6B6B', '#FFE4E6'] }
 * ```
 *
 * @example
 * ```ts
 * // 手动渲染
 * const { render } = useSpectrum(canvasRef, getFrequencyData, { manual: true })
 * render()
 * ```
 */
export function useSpectrum(
  canvas: MaybeRefOrGetter<HTMLCanvasElement | null | undefined>,
  frequencyData: MaybeRefOrGetter<Uint8Array | undefined>,
  options?: MaybeRefOrGetter<SpectrumOptions>,
): UseSpectrumReturns {
  const config = computed(() => resolveSpectrumOptions(toValue(options)))
  const rendererState = createSpectrumRendererState()

  let smoothingBuffer = new Float32Array(0)
  let currentCanvas: HTMLCanvasElement | null = null
  let context: CanvasRenderingContext2D | null = null
  let pixelWidth = 0
  let pixelHeight = 0
  let warned = false

  function getContext(canvasElement: HTMLCanvasElement): CanvasRenderingContext2D | null {
    if (canvasElement !== currentCanvas) {
      currentCanvas = canvasElement
      context = canvasElement.getContext('2d')
      pixelWidth = 0
      pixelHeight = 0
      rendererState.styles.clear()
    }
    if (!context) {
      if (!warned) {
        warned = true
        console.warn('[useSpectrum] 无法获取 canvas 2d 上下文')
      }
      return null
    }
    const width = canvasElement.clientWidth
    const height = canvasElement.clientHeight
    if (width === 0 || height === 0) {
      return null
    }
    const dpr = window.devicePixelRatio || 1
    const nextWidth = Math.round(width * dpr)
    const nextHeight = Math.round(height * dpr)
    if (nextWidth !== pixelWidth || nextHeight !== pixelHeight) {
      canvasElement.width = nextWidth
      canvasElement.height = nextHeight
      pixelWidth = nextWidth
      pixelHeight = nextHeight
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0)
    return context
  }

  /**
   * 手动渲染一帧
   *
   * 未开启 `manual` 时通常无需调用，RAF 循环会自动渲染。
   * @example
   * ```ts
   * const { render } = useSpectrum(canvasRef, getFrequencyData, { manual: true })
   * render()
   * ```
   */
  function render(): void {
    const canvasElement = toValue(canvas)
    if (!canvasElement) {
      return
    }
    const ctx = getContext(canvasElement)
    if (!ctx) {
      return
    }
    const width = canvasElement.clientWidth
    const height = canvasElement.clientHeight
    ctx.clearRect(0, 0, width, height)

    const data = toValue(frequencyData)
    if (!data || data.length === 0) {
      return
    }
    if (smoothingBuffer.length !== data.length) {
      smoothingBuffer = new Float32Array(data.length)
    }
    const current = config.value
    smoothInto(smoothingBuffer, data, current.smoothing)
    spectrumRenderers[current.type]({ ctx, width, height }, smoothingBuffer, current, rendererState)
  }

  const { pause: pauseLoop, resume: resumeLoop, isActive } = useRafFn(render, { immediate: false })

  /**
   * 暂停渲染循环
   * @example
   * ```ts
   * const { pause } = useSpectrum(canvasRef, getFrequencyData)
   * pause()
   * ```
   */
  function pause(): void {
    pauseLoop()
  }

  /**
   * 恢复渲染循环
   * @example
   * ```ts
   * const { resume } = useSpectrum(canvasRef, getFrequencyData)
   * resume()
   * ```
   */
  function resume(): void {
    resumeLoop()
  }

  watch(
    () => config.value.manual,
    (manual) => {
      if (manual) {
        pauseLoop()
      }
      else {
        resumeLoop()
      }
    },
    { immediate: true },
  )

  return {
    render,
    pause,
    resume,
    isActive,
  }
}
