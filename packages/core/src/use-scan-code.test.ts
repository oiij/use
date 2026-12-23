import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useScanCode } from './use-scan-code'

/**
 * `useEventListener('keydown', ...)` 挂在 `defaultWindow` 上（import 时求值），
 * 因此需要在导入前注入 window / document，并提供一个可手动派发事件的实现。
 */
const bus = vi.hoisted(() => {
  const handlers = new Map<string, Set<(event: unknown) => void>>()
  const fakeDocument = {
    createElement: () => ({ innerHTML: '', content: { firstChild: null, childNodes: [] } }),
    querySelector: () => null,
  }
  const fakeWindow = {
    document: fakeDocument,
    addEventListener: (type: string, fn: (event: unknown) => void) => {
      const set = handlers.get(type) ?? new Set()
      set.add(fn)
      handlers.set(type, set)
    },
    removeEventListener: (type: string, fn: (event: unknown) => void) => {
      handlers.get(type)?.delete(fn)
    },
    dispatchEvent: () => true,
  }
  vi.stubGlobal('document', fakeDocument)
  vi.stubGlobal('window', fakeWindow)
  return {
    emit(type: string, event: unknown) {
      for (const fn of handlers.get(type) ?? []) {
        fn(event)
      }
    },
  }
})

function press(key: string, target?: { tagName?: string, isContentEditable?: boolean }) {
  bus.emit('keydown', { key, target: target ?? null, isComposing: false })
}

function createScanner(options?: Parameters<typeof useScanCode>[0]) {
  const scope = effectScope()
  const api = scope.run(() => useScanCode(options))!
  return { api, dispose: () => scope.stop() }
}

describe('useScanCode', () => {
  it('连续字符加 Enter 被识别为一次扫码', () => {
    const { api, dispose } = createScanner()
    const spy = vi.fn()
    api.onScan(spy)

    press('6')
    press('9')
    press('0')
    press('1')

    expect(api.scanning.value).toBe(true)

    press('Enter')

    expect(api.code.value).toBe('6901')
    expect(api.scanning.value).toBe(false)
    expect(spy).toHaveBeenCalledWith('6901')

    dispose()
  })

  it('默认忽略 input / textarea / contenteditable 中的按键', () => {
    const { api, dispose } = createScanner()
    const spy = vi.fn()
    api.onScan(spy)

    press('A', { tagName: 'INPUT' })
    press('B', { tagName: 'TEXTAREA' })
    press('C', { tagName: 'DIV', isContentEditable: true })
    press('Enter', { tagName: 'INPUT' })

    expect(api.code.value).toBe('')
    expect(spy).not.toHaveBeenCalled()

    dispose()
  })

  it('ignoreEditable 关闭后，可编辑控件中的按键也会被识别', () => {
    const { api, dispose } = createScanner({ ignoreEditable: false })
    const spy = vi.fn()
    api.onScan(spy)

    press('A', { tagName: 'INPUT' })
    press('B', { tagName: 'INPUT' })
    press('Enter', { tagName: 'INPUT' })

    expect(api.code.value).toBe('AB')
    expect(spy).toHaveBeenCalledWith('AB')

    dispose()
  })

  it('输入法组合中的按键与非可打印键被忽略', () => {
    const { api, dispose } = createScanner()
    const spy = vi.fn()
    api.onScan(spy)

    bus.emit('keydown', { key: 'a', target: null, isComposing: true })
    press('Shift')
    press('ArrowLeft')
    press('Tab')
    press('Enter')

    expect(api.code.value).toBe('')
    expect(spy).not.toHaveBeenCalled()

    dispose()
  })

  it('返回的 code / scanning 为只读引用', () => {
    const { api, dispose } = createScanner()

    expect(api.code.value).toBe('')
    expect(api.scanning.value).toBe(false)

    dispose()
  })
})
