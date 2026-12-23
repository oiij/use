import { describe, expect, it } from 'vitest'
import { useBoolean } from './use-boolean'

describe('useBoolean', () => {
  it('默认 false，setValue / setTrue / setFalse / toggle 均可用', () => {
    const { value, setValue, setTrue, setFalse, toggle } = useBoolean()

    expect(value.value).toBe(false)

    setValue(true)
    expect(value.value).toBe(true)

    setFalse()
    expect(value.value).toBe(false)

    setTrue()
    expect(value.value).toBe(true)

    toggle()
    expect(value.value).toBe(false)
    toggle()
    expect(value.value).toBe(true)
  })

  it('支持自定义初始值', () => {
    const { value } = useBoolean(true)
    expect(value.value).toBe(true)
  })

  it('toggle 忽略事件对象，不会把 MouseEvent 当作目标值', () => {
    const { value, toggle } = useBoolean()
    // 模板里 `@click="toggle"` 会把事件对象作为实参传入，运行时必须被忽略
    const toggleWithEvent = toggle as (...args: unknown[]) => void

    toggleWithEvent({ type: 'click' })
    expect(value.value).toBe(true)
  })
})
