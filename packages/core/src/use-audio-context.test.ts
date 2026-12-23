import type { UseAudioContextReturns } from './use-audio-context'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useAudioContext } from './use-audio-context'

type ParamCall = {
  name: string
  args: number[]
}

function formatCalls(calls: ParamCall[]) {
  return calls.map((call) => {
    const args = call.args.map(value => String(value)).join('@')
    return `${call.name}:${args}`
  })
}

class FakeAudioParam {
  value = 1
  calls: ParamCall[] = []

  cancelScheduledValues(time: number) {
    this.calls.push({ name: 'cancel', args: [time] })
  }

  setValueAtTime(value: number, time: number) {
    this.value = value
    this.calls.push({ name: 'set', args: [value, time] })
  }

  exponentialRampToValueAtTime(value: number, time: number) {
    this.calls.push({ name: 'ramp', args: [value, time] })
  }
}

class FakeNode {
  connect(target: unknown) {
    return target
  }

  disconnect() {}
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = []

  currentTime = 0
  state: AudioContextState = 'running'
  destination = new FakeNode()
  gain = new FakeAudioParam()
  resume = vi.fn(async () => {})

  constructor() {
    FakeAudioContext.instances.push(this)
  }

  close = vi.fn(async () => {
    this.state = 'closed'
  })

  createGain() {
    return Object.assign(new FakeNode(), { gain: this.gain })
  }

  createAnalyser() {
    return Object.assign(new FakeNode(), { fftSize: 2048 })
  }

  createBiquadFilter() {
    return Object.assign(new FakeNode(), {
      type: 'peaking',
      frequency: { value: 0 },
      Q: { value: 0 },
      gain: { value: 0 },
    })
  }

  createMediaElementSource() {
    return new FakeNode()
  }
}

class FakeAudio {
  static instances: FakeAudio[] = []

  paused = true
  currentTime = 0
  volume = 1
  playbackRate = 1
  crossOrigin = ''
  preload = ''
  src = ''
  loop = false
  pauseCount = 0
  private listeners = new Map<string, Set<() => void>>()

  constructor() {
    FakeAudio.instances.push(this)
  }

  addEventListener(type: string, handler: () => void) {
    const set = this.listeners.get(type) ?? new Set()
    set.add(handler)
    this.listeners.set(type, set)
  }

  removeEventListener(type: string, handler: () => void) {
    this.listeners.get(type)?.delete(handler)
  }

  private emit(type: string) {
    for (const handler of this.listeners.get(type) ?? []) {
      handler()
    }
  }

  play = vi.fn(async () => {
    this.paused = false
    this.emit('play')
  })

  pause = vi.fn(() => {
    this.pauseCount += 1
    this.paused = true
    this.emit('pause')
  })

  load = vi.fn()
  removeAttribute = vi.fn()
  remove = vi.fn()

  get buffered() {
    return { length: 0, end: () => 0 }
  }
}

function createApi() {
  const scope = effectScope()
  const api = scope.run(() => useAudioContext()) as UseAudioContextReturns
  return { api, dispose: () => scope.stop() }
}

describe('useAudioContext 淡入淡出', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('window', { addEventListener: vi.fn(), removeEventListener: vi.fn() })
    vi.stubGlobal('AudioContext', FakeAudioContext)
    vi.stubGlobal('Audio', FakeAudio)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    FakeAudioContext.instances = []
    FakeAudio.instances = []
  })

  it('setup 阶段不创建音频上下文与元素，首次播放时才建图', async () => {
    const { api, dispose } = createApi()
    expect(FakeAudioContext.instances).toHaveLength(0)
    expect(FakeAudio.instances).toHaveLength(0)

    await api.play('/a.mp3')
    expect(FakeAudioContext.instances).toHaveLength(1)
    expect(FakeAudio.instances).toHaveLength(1)

    dispose()
  })

  it('淡出使用指数衰减而不是 1ms 内跳变', async () => {
    const { api, dispose } = createApi()

    await api.play('/a.mp3')
    const element = FakeAudio.instances[0]!
    const gain = FakeAudioContext.instances[0]!.gain
    gain.calls.length = 0

    api.pause({ fade: true, duration: 1 })

    expect(formatCalls(gain.calls)).toEqual(['cancel:0', 'set:1@0', 'ramp:0.0001@1'])

    // 淡出走完才真正暂停
    expect(element.paused).toBe(false)
    vi.advanceTimersByTime(999)
    expect(element.paused).toBe(false)
    vi.advanceTimersByTime(1)
    expect(element.paused).toBe(true)

    dispose()
  })

  it('淡出中途恢复会取消旧定时器，不再被延迟暂停', async () => {
    const { api, dispose } = createApi()

    await api.play('/a.mp3')
    const element = FakeAudio.instances[0]!
    const pauseCount = element.pauseCount

    api.pause({ fade: true, duration: 1 })
    vi.advanceTimersByTime(300)
    api.resume()
    vi.advanceTimersByTime(2000)

    expect(element.paused).toBe(false)
    expect(element.pauseCount).toBe(pauseCount)

    dispose()
  })

  it('淡入立即开始播放并把增益从最低值拉起', async () => {
    const { api, dispose } = createApi()

    await api.play('/a.mp3')
    const element = FakeAudio.instances[0]!
    const gain = FakeAudioContext.instances[0]!.gain
    api.pause({ fade: true, duration: 1 })
    vi.advanceTimersByTime(1000)
    expect(element.paused).toBe(true)

    gain.calls.length = 0
    api.resume({ fade: true, duration: 0.5 })

    expect(element.paused).toBe(false)
    expect(formatCalls(gain.calls)).toEqual(['cancel:0', 'set:0.0001@0', 'ramp:1@0.5'])

    dispose()
  })

  it('destroy 取消未触发的淡出定时器并关闭上下文', async () => {
    const { api, dispose } = createApi()

    await api.play('/a.mp3')
    const element = FakeAudio.instances[0]!
    const context = FakeAudioContext.instances[0]!
    api.pause({ fade: true, duration: 1 })

    // destroy 通过作用域销毁触发
    dispose()

    const pauseCount = element.pauseCount
    vi.advanceTimersByTime(2000)

    expect(element.pauseCount).toBe(pauseCount)
    expect(context.state).toBe('closed')
  })
})
