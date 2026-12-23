import { useEventListener } from '@vueuse/core'
import { assertAudioGraphAvailable, createAnalyserNode } from './_audio-graph'
import { connectFiltersInSeries, createEQFilters } from './_audio-shared'

/**
 * `useAudioContextBuffer` 使用的音频图
 * 拓扑：`BufferSource` → `GainNode` → 10 段 EQ 串联 → `AnalyserNode` → `destination`
 */
export type BufferGraph = {
  /** Web Audio 上下文 */
  audioContext: AudioContext
  /** 总音量增益节点 */
  gainNode: GainNode
  /** 频谱分析节点 */
  analyserNode: AnalyserNode
  /** 10 段均衡器滤波器 */
  filters: BiquadFilterNode[]
  /** 滤波器链末端节点 */
  filterNode: BiquadFilterNode
}

/**
 * 创建音频图配置
 */
export type CreateBufferGraphOptions = {
  /** 建图时写入的初始音量（0-1） */
  initialVolume: number
  /** 上下文状态变化回调，用于把 `AudioContextState` 同步到外部响应式状态 */
  onStateChange?: (state: AudioContextState) => void
}

/**
 * 创建音频缓冲区播放所需的音频图
 * 浏览器不支持 Web Audio 时会抛出错误，由调用方在首次使用时触发
 * @param options 建图配置
 * @returns 创建完成的音频图
 * @example
 * const graph = createBufferGraph({
 *   initialVolume: 0.8,
 *   onStateChange: state => (status.value = state),
 * })
 */
export function createBufferGraph(options: CreateBufferGraphOptions): BufferGraph {
  const { initialVolume, onStateChange } = options
  assertAudioGraphAvailable('useAudioContextBuffer')

  const audioContext = new AudioContext()
  const gainNode = audioContext.createGain()
  const analyserNode = createAnalyserNode(audioContext)
  const filters = createEQFilters(audioContext)
  const filterNode = connectFiltersInSeries(filters, gainNode)

  gainNode.connect(filterNode)
  filterNode.connect(analyserNode)
  analyserNode.connect(audioContext.destination)

  // 用 useEventListener 持有句柄，随作用域自动解绑，避免 destroy 后仍残留闭包
  useEventListener(audioContext, 'statechange', () => {
    onStateChange?.(audioContext.state)
  })
  // 建图时补齐 setup 阶段设置的音量，避免首次播放才生效
  gainNode.gain.value = initialVolume

  return { audioContext, gainNode, analyserNode, filters, filterNode }
}
