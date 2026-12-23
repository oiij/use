import { EQ_FREQUENCIES } from './_audio-shared'

/**
 * 频率分析使用的 FFT 尺寸
 * 两个音频 composable 共用同一配置，保证 `getFrequencyData` 的数组长度一致
 */
export const ANALYSER_FFT_SIZE = 2048

/**
 * 断言当前环境可以创建音频图
 *
 * `useAudioContext` / `useAudioContextBuffer` 的建图逻辑延后到首次使用时执行，
 * 服务端渲染阶段调用会得到明确错误而不是 `ReferenceError: AudioContext is not defined`
 *
 * @param composableName 调用方名称，用于错误信息
 * @param requireAudioElement 是否同时要求 `Audio` 构造器（元素播放需要）
 * @throws 运行环境不支持 Web Audio 时抛出
 *
 * @example
 * ```ts
 * assertAudioGraphAvailable('useAudioContext', true)
 * ```
 */
export function assertAudioGraphAvailable(composableName: string, requireAudioElement = false): void {
  const unsupported = typeof window === 'undefined'
    || typeof AudioContext === 'undefined'
    || (requireAudioElement && typeof Audio === 'undefined')
  if (!unsupported) {
    return
  }
  const hint = requireAudioElement
    ? '服务端渲染请放到 onMounted 或 ClientOnly 内访问音频节点'
    : '服务端渲染请放到 onMounted 内调用播放方法'
  throw new Error(`${composableName} 需要在浏览器环境中使用，${hint}`)
}

/**
 * 创建统一配置的分析节点
 * @param audioContext Web Audio 上下文
 * @returns 已完成 `fftSize` 配置的 `AnalyserNode`
 *
 * @example
 * ```ts
 * const analyser = createAnalyserNode(audioContext)
 * ```
 */
export function createAnalyserNode(audioContext: AudioContext): AnalyserNode {
  const analyserNode = audioContext.createAnalyser()
  analyserNode.fftSize = ANALYSER_FFT_SIZE
  return analyserNode
}

/**
 * 读取一次频域数据
 *
 * 每次都返回新数组，避免调用方保存的引用被后续帧覆盖
 * @param analyserNode 分析节点
 * @returns 频域数据
 *
 * @example
 * ```ts
 * const data = readFrequencyData(analyserNode)
 * ```
 */
export function readFrequencyData(analyserNode: AnalyserNode): Uint8Array {
  const frequencyData = new Uint8Array(analyserNode.frequencyBinCount)
  analyserNode.getByteFrequencyData(frequencyData)
  return frequencyData
}

/**
 * 设置某个 EQ 频段的增益
 * @param filters 滤波器数组，未建图时传 `null`
 * @param index 频段索引
 * @param value 增益值（dB）
 *
 * @example
 * ```ts
 * setFilterGain(graph?.filters, 0, 10)
 * ```
 */
export function setFilterGain(filters: readonly BiquadFilterNode[] | null | undefined, index: number, value: number): void {
  const target = filters?.[index]
  if (target) {
    target.gain.value = value
  }
}

/**
 * 读取某个 EQ 频段的增益
 * @param filters 滤波器数组，未建图时传 `null`
 * @param index 频段索引
 * @returns 增益值（dB），未建图或越界时为 0
 *
 * @example
 * ```ts
 * const gain = getFilterGain(graph?.filters, 0)
 * ```
 */
export function getFilterGain(filters: readonly BiquadFilterNode[] | null | undefined, index: number): number {
  return filters?.[index]?.gain.value ?? 0
}

/**
 * 汇总全部 EQ 频段的频率与当前增益
 * @param filters 滤波器数组，未建图时传 `null`
 * @returns 形如 `[{ frequency: 32, gain: 0 }, ...]` 的数组
 *
 * @example
 * ```ts
 * const eqSettings = collectEQFrequencies(graph?.filters)
 * ```
 */
export function collectEQFrequencies(filters: readonly BiquadFilterNode[] | null | undefined): Array<{ frequency: number, gain: number }> {
  return EQ_FREQUENCIES.map((frequency, index) => ({
    frequency,
    gain: getFilterGain(filters, index),
  }))
}
