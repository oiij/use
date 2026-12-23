import type { UseContextMenuReturns } from './use-context-menu'
import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useContextMenu } from './use-context-menu'

function createApi(...args: Parameters<typeof useContextMenu>) {
  const scope = effectScope()
  const api = scope.run(() => useContextMenu(...args)) as UseContextMenuReturns
  return { api, dispose: () => scope.stop() }
}

function fakeContextMenuEvent(clientX: number, clientY: number) {
  const preventDefault = vi.fn()
  return { event: { preventDefault, clientX, clientY } as unknown as MouseEvent, preventDefault }
}

describe('useContextMenu', () => {
  it('右键事件按偏移量定位并展开菜单', () => {
    const { api, dispose } = createApi(undefined, { offset: { x: 5, y: -5 } })
    const { event, preventDefault } = fakeContextMenuEvent(10, 20)

    api.contextMenuEvent(event)

    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(api.x.value).toBe(15)
    expect(api.y.value).toBe(15)
    expect(api.show.value).toBe(true)

    api.hide()
    expect(api.show.value).toBe(false)

    dispose()
  })

  it('不再回显 templateRef', () => {
    const { api, dispose } = createApi()

    expect('templateRef' in api).toBe(false)
    expect(typeof api.contextMenuEvent).toBe('function')

    dispose()
  })
})
