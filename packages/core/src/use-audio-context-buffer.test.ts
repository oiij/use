import type { UseAudioContextBufferReturns } from './use-audio-context-buffer'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'

type BufferModule = typeof import('./use-audio-context-buffer')

const rafQueue = new Map<number, (time: number) => void>()
let rafId = 0
let cancelCount = 0

const fakeWindow = {
  requestAnimationFrame(callback: (time: number) => void) {
    rafId += 1
    rafQueue.set(rafId, callback)
    return rafId
  },
  cancelAnimationFrame(id: number) {
    cancelCount += 1
    rafQueue.delete(id)
  },
}

function flushFrame(time = 16) {
  const pending = [...rafQueue.entries()]
  rafQueue.clear()
  for (const [, callback] of pending) {
    callback(time)
  }
}

class FakeAudioParam {
  value = 1
  cancelScheduledValues() {}
  setValueAtTime(value: number) {
    this.value = value
  }

  exponentialRampToValueAtTime(value: number) {
    this.value = value
  }

  linearRampToValueAtTime(value: number) {
    this.value = value
  }
}

class FakeBufferSource {
  buffer: unknown = null
  detune = { value: 0 }
  playbackRate = { value: 1 }
  onended: (() => void) | null = null
  connect(target: unknown) {
    return target
  }

  disconnect() {}
  start = vi.fn()
  stop = vi.fn()
}

function createNode(extra: Record<string, unknown> = {}) {
  return Object.assign({
    connect: (target: unknown) => target,
    disconnect() {},
  }, extra)
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = []

  currentTime = 0
  state: AudioContextState = 'running'
  destination = createNode()
  sources: FakeBufferSource[] = []
  gains: { gain: FakeAudioParam }[] = []

  constructor() {
    FakeAudioContext.instances.push(this)
  }

  createGain() {
    const node = createNode({ gain: new FakeAudioParam() }) as unknown as { gain: FakeAudioParam }
    this.gains.push(node)
    return node
  }

  createAnalyser() {
    return createNode({ fftSize: 2048, frequencyBinCount: 1024, getByteTimeDomainData() {}, getByteFrequencyData() {} })
  }

  createBiquadFilter() {
    return createNode({ type: 'peaking', frequency: { value: 0 }, Q: { value: 0 }, gain: { value: 0 } })
  }

  createBufferSource() {
    const source = new FakeBufferSource()
    this.sources.push(source)
    return source
  }

  addEventListener() {}
  removeEventListener() {}

  decodeAudioData = vi.fn(async () => ({ duration: 10, length: 441_000, sampleRate: 44_100, numberOfChannels: 2 }))
  resume = vi.fn(async () => {})
  suspend = vi.fn(async () => {})
  close = vi.fn(async () => {
    this.state = 'closed'
  })
}

let useAudioContextBuffer: BufferModule['useAudioContextBuffer']

function createApi(options?: Parameters<BufferModule['useAudioContextBuffer']>[0]) {
  const scope = effectScope()
  const api = scope.run(() => useAudioContextBuffer(options)) as UseAudioContextBufferReturns
  return { api, dispose: () => scope.stop() }
}

describe('useAudioContextBuffer 帧循环', () => {
  beforeAll(async () => {
    vi.stubGlobal('window', fakeWindow)
    vi.stubGlobal('document', {})
    vi.stubGlobal('AudioContext', FakeAudioContext)
    ;({ useAudioContextBuffer } = await import('./use-audio-context-buffer'))
  })

  beforeEach(() => {
    rafQueue.clear()
    cancelCount = 0
    FakeAudioContext.instances = []
  })

  afterEach(() => {
    rafQueue.clear()
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  it('setup 阶段不创建上下文，时域数据每帧新建数组', async () => {
    const { api, dispose } = createApi({ analyser: true })
    expect(FakeAudioContext.instances).toHaveLength(0)

    const payloads: Uint8Array[] = []
    api.onByteTimeDomainData((data) => {
      payloads.push(data)
    })

    await api.playBuffer(new Uint8Array([1, 2, 3]))
    expect(FakeAudioContext.instances).toHaveLength(1)

    flushFrame()
    flushFrame()

    expect(payloads).toHaveLength(2)
    expect(payloads[0]).not.toBe(payloads[1])

    dispose()
  })

  it('播放时才注册帧回调，暂停后取消且不再出帧', async () => {
    const { api, dispose } = createApi()
    let ticks = 0
    api.onTimeUpdate(() => {
      ticks += 1
    })

    expect(rafQueue.size).toBe(0)

    await api.playBuffer(new Uint8Array([1, 2, 3]))

    expect(rafQueue.size).toBe(1)
    flushFrame()
    expect(ticks).toBeGreaterThan(0)

    const beforeTicks = ticks
    api.pause({ fade: false })

    expect(cancelCount).toBeGreaterThan(0)
    expect(rafQueue.size).toBe(0)
    flushFrame()
    expect(ticks).toBe(beforeTicks)

    dispose()
  })

  it('播放结束与 stop 都会取消帧回调', async () => {
    const { api, dispose } = createApi()

    await api.playBuffer(new Uint8Array([1, 2, 3]))
    const context = FakeAudioContext.instances[0]!
    expect(rafQueue.size).toBe(1)

    context.sources[0]!.onended?.()
    expect(rafQueue.size).toBe(0)

    api.resume()
    expect(rafQueue.size).toBe(1)
    api.stop()
    expect(rafQueue.size).toBe(0)

    dispose()
  })

  it('destroy 取消帧回调并关闭上下文', async () => {
    const { api, dispose } = createApi()

    await api.playBuffer(new Uint8Array([1, 2, 3]))
    const context = FakeAudioContext.instances[0]!
    expect(rafQueue.size).toBe(1)

    api.destroy()

    expect(rafQueue.size).toBe(0)
    expect(context.state).toBe('closed')

    dispose()
  })

  it('setVolume / setDetune 更新只读状态并写入节点，越界音量被钳制', async () => {
    const { api, dispose } = createApi({ volume: 0.5 })

    expect(api.volume.value).toBe(0.5)
    api.setVolume(0.8)
    expect(api.volume.value).toBe(0.8)
    api.setVolume(2)
    expect(api.volume.value).toBe(1)

    api.setDetune(-100)
    expect(api.detune.value).toBe(-100)

    await api.playBuffer(new Uint8Array([1, 2, 3]))
    const context = FakeAudioContext.instances[0]!
    // 建图时用当前音量初始化增益，保证 setVolume 早于建图也生效
    expect(context.gains[0]!.gain.value).toBe(1)

    dispose()
  })

  it('内部记账与原始值不再对外暴露', () => {
    const { api, dispose } = createApi()

    for (const key of ['startFlag', 'pauseFlag', 'currentTimeRaw', 'durationRaw', 'progressRaw']) {
      expect(key in api).toBe(false)
    }
    expect('setDetune' in api).toBe(true)

    dispose()
  })
})
