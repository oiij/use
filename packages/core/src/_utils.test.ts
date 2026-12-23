import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { isEditableElement, watchRefOrGetter } from './_utils'

describe('isEditableElement', () => {
  it('识别原生可编辑控件', () => {
    expect(isEditableElement({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true)
    expect(isEditableElement({ tagName: 'TEXTAREA' } as unknown as EventTarget)).toBe(true)
    expect(isEditableElement({ tagName: 'SELECT' } as unknown as EventTarget)).toBe(true)
  })

  it('识别 contenteditable 区域', () => {
    expect(isEditableElement({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true)
  })

  it('普通元素与空目标不算可编辑', () => {
    expect(isEditableElement({ tagName: 'DIV' } as unknown as EventTarget)).toBe(false)
    expect(isEditableElement({ tagName: 'DIV', isContentEditable: false } as unknown as EventTarget)).toBe(false)
    expect(isEditableElement(null)).toBe(false)
    expect(isEditableElement(undefined)).toBe(false)
    expect(isEditableElement('INPUT' as unknown as EventTarget)).toBe(false)
  })
})

describe('watchRefOrGetter', () => {
  it('镜像普通值、ref 与 getter', async () => {
    expect(watchRefOrGetter('static').value).toBe('static')

    const source = ref('a')
    const mirrored = watchRefOrGetter(source)
    expect(mirrored.value).toBe('a')

    source.value = 'b'
    await nextTick()
    expect(mirrored.value).toBe('b')

    const getter = watchRefOrGetter(() => source.value.length)
    expect(getter.value).toBe(1)
  })

  it('回调只在源变化时触发，写入镜像不会回环', async () => {
    const source = ref(1)
    const handler = vi.fn()
    const mirrored = watchRefOrGetter(source, handler)

    source.value = 2
    await nextTick()
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith(2)

    mirrored.value = 99
    await nextTick()
    expect(handler).toHaveBeenCalledTimes(1)
    expect(mirrored.value).toBe(99)
  })
})
