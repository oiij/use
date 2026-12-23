import type { Ref } from 'vue'
import { useToggle } from '@vueuse/core'

/**
 * 布尔值状态管理的组合式函数
 *
 * 内部复用 VueUse 的 `useToggle`，只是为了 `setValue / setTrue / setFalse` 这层更直白的命名而保留；
 * 需要自定义真/假值或数组式解构时请直接使用 `useToggle`
 *
 * @param initValue 初始布尔值，默认为 false
 * @returns 包含状态和操作方法的对象
 *
 * @example
 * // 基本用法
 * const { value: isOpen, setTrue, setFalse, toggle } = useBoolean()
 *
 * // 初始值为 true
 * const { value: isVisible, setValue } = useBoolean(true)
 *
 * @example
 * // 使用场景示例
 * function handleClick() {
 *   toggle() // 切换状态
 * }
 *
 * function openModal() {
 *   setTrue() // 设置为 true
 * }
 *
 * function closeModal() {
 *   setFalse() // 设置为 false
 * }
 */
export function useBoolean(initValue: boolean = false): UseBooleanReturns {
  const [value, toggleValue] = useToggle(initValue)

  /**
   * 设置布尔值
   * 直接设置布尔状态为指定值
   * @param v 要设置的布尔值
   * @example
   * setValue(true)  // 设置为 true
   * setValue(false) // 设置为 false
   */
  function setValue(v: boolean): void {
    value.value = v
  }

  /**
   * 设置为 true
   * 将布尔状态设置为 true
   * @example
   * setTrue() // 状态变为 true
   */
  function setTrue(): void {
    setValue(true)
  }

  /**
   * 设置为 false
   * 将布尔状态设置为 false
   * @example
   * setFalse() // 状态变为 false
   */
  function setFalse(): void {
    setValue(false)
  }

  /**
   * 切换布尔值
   *
   * 包一层丢弃实参：模板里写 `@click="toggle"` 时 Vue 会传入 `MouseEvent`，
   * 而 `useToggle` 会把首个参数当成目标值写入
   * @example
   * toggle() // 状态取反
   */
  return {
    value,
    setValue,
    setTrue,
    setFalse,
    toggle: () => {
      toggleValue()
    },
  }
}

/**
 * useBoolean 函数的返回类型
 * 包含布尔值状态和操作方法
 *
 * @example
 * const bool: UseBooleanReturns = useBoolean(false)
 */
export type UseBooleanReturns = {
  /** 当前布尔状态 */
  value: Ref<boolean>
  /** 设置布尔状态为指定值 */
  setValue: (v: boolean) => void
  /** 设置为 true */
  setTrue: () => void
  /** 设置为 false */
  setFalse: () => void
  /** 切换布尔状态 */
  toggle: () => void
}
