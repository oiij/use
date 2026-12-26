import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createWakeWatcher, WAKE_GAP, WAKE_HIDDEN_GAP } from './_realtime-wake'

describe('createWakeWatcher', () => {
  let tickers: Map<number, () => void>
  let now = 0
  let doc: { visibilityState: string }

  function runTick() {
    for (const cb of [...tickers.values()]) {
      cb()
    }
  }

  beforeEach(() => {
    tickers = new Map()
    now = 0
    let seq = 0
    doc = { visibilityState: 'visible' }
    vi.spyOn(Date, 'now').mockImplementation(() => now)
    vi.stubGlobal('window', {})
    vi.stubGlobal('document', doc)
    vi.stubGlobal('setInterval', (cb: () => void) => {
      seq += 1
      tickers.set(seq, cb)
      return seq
    })
    vi.stubGlobal('clearInterval', (handle: number) => {
      tickers.delete(handle)
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('正常轮询间隔不触发唤醒', () => {
    const onWake = vi.fn()
    const watcher = createWakeWatcher({ canWake: () => true, onWake })
    watcher.start()

    now = 1000
    runTick()
    now = 2000
    runTick()

    expect(onWake).not.toHaveBeenCalled()
    watcher.stop()
  })

  it('页面隐藏期间即使跨越度超阈值也不触发', () => {
    const onWake = vi.fn()
    const watcher = createWakeWatcher({ canWake: () => true, onWake })
    watcher.start()

    doc.visibilityState = 'hidden'
    now = WAKE_GAP * 3
    runTick()
    now = WAKE_GAP * 3 + 1000
    runTick()

    expect(onWake).not.toHaveBeenCalled()
    watcher.stop()
  })

  it('单次超阈值不触发，连续确认后才唤醒', () => {
    const onWake = vi.fn()
    const watcher = createWakeWatcher({ canWake: () => true, onWake })
    watcher.start()

    now = WAKE_GAP + 5000
    runTick()
    expect(onWake).not.toHaveBeenCalled()

    now += 1000
    runTick()
    expect(onWake).toHaveBeenCalledTimes(1)
    watcher.stop()
  })

  it('长时间隐藏按阈值判定', () => {
    const watcher = createWakeWatcher({ canWake: () => true, onWake: vi.fn() })
    expect(watcher.isLongHidden(WAKE_HIDDEN_GAP - 1)).toBe(false)
    expect(watcher.isLongHidden(WAKE_HIDDEN_GAP + 1)).toBe(true)
  })

  it('禁止唤醒时不订阅共享轮询', () => {
    const watcher = createWakeWatcher({ canWake: () => false, onWake: vi.fn() })
    watcher.start()
    expect(tickers.size).toBe(0)
  })

  it('停止后释放共享轮询订阅', () => {
    const watcher = createWakeWatcher({ canWake: () => true, onWake: vi.fn() })
    watcher.start()
    expect(tickers.size).toBe(1)

    watcher.stop()
    expect(tickers.size).toBe(0)
  })
})
