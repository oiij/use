import type { MaybeRefOrGetter, ShallowRef } from 'vue'
import type { SpectrumOptions } from './_spectrum-types'
import { useDevicePixelRatio, useDocumentVisibility, useElementSize, useRafFn } from '@vueuse/core'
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

  // 尺寸与 dpr 交给 VueUse 的响应式来源，避免每帧读 clientWidth 触发强制布局
  const canvasTarget = computed(() => toValue(canvas) ?? null)
  const { width: measuredWidth, height: measuredHeight } = useElementSize(canvasTarget)
  const { pixelRatio } = useDevicePixelRatio()

  /**
   * 取画布 CSS 尺寸
   * ResizeObserver 尚未回调（首帧或非浏览器环境）时回退到实时读取，保证手动 `render()` 可用
   */
  function readSize(canvasElement: HTMLCanvasElement) {
    return {
      width: measuredWidth.value || canvasElement.clientWidth,
      height: measuredHeight.value || canvasElement.clientHeight,
    }
  }

  let smoothingBuffer = new Float32Array(0)
  /** 缓冲是否已用首帧数据初始化，避免高平滑值下从 0 缓慢爬升 */
  let smoothingSeeded = false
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
    const { width, height } = readSize(canvasElement)
    if (width === 0 || height === 0) {
      return null
    }
    const dpr = pixelRatio.value || 1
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
    const { width, height } = readSize(canvasElement)
    ctx.clearRect(0, 0, width, height)

    const data = toValue(frequencyData)
    if (!data || data.length === 0) {
      return
    }
    if (smoothingBuffer.length !== data.length) {
      smoothingBuffer = new Float32Array(data.length)
      smoothingSeeded = false
    }
    const current = config.value
    smoothInto(smoothingBuffer, data, current.smoothing, !smoothingSeeded)
    smoothingSeeded = true
    spectrumRenderers[current.type]({ ctx, width, height }, smoothingBuffer, current, rendererState)
  }

  const { pause: pauseLoop, resume: resumeLoop, isActive } = useRafFn(render, { immediate: false })

  /** 是否由调用方主动暂停，用于区分标签页隐藏导致的暂停 */
  let manualPaused = false
  const visibility = useDocumentVisibility()

  // 标签页隐藏时不再出帧，恢复可见后仅在调用方未主动暂停时自动继续
  watch(visibility, (state) => {
    if (state === 'hidden') {
      pauseLoop()
      return
    }
    if (!manualPaused) {
      resumeLoop()
    }
  })

  /**
   * 暂停渲染循环
   * @example
   * ```ts
   * const { pause } = useSpectrum(canvasRef, getFrequencyData)
   * pause()
   * ```
   */
  function pause(): void {
    manualPaused = true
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
    manualPaused = false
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
