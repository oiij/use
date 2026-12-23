import type { Ref } from 'vue'
import { createEventHook, tryOnScopeDispose, useEventListener, useTimeoutFn } from '@vueuse/core'
import { readonly, ref } from 'vue'
import { isEditableElement } from './_utils'

/**
 * 扫码输入配置选项
 * @example
 * const options: UseScanCodeOptions = {
 *   timeout: 100
 * }
 */
export type UseScanCodeOptions = {
  /**
   * 两次按键输入之间允许的最大间隔（毫秒）
   * 超过该间隔会丢弃缓冲区内容，重新开始识别，默认为 100
   */
  timeout?: number
  /**
   * 是否忽略在可编辑控件（input / textarea / select / contenteditable）中的按键，默认为 true
   * 关闭后全局按键都会被识别，容易把正常打字误判为扫码
   */
  ignoreEditable?: boolean
}

/**
 * 扫码输入监听钩子函数
 *
 * 用于监听键盘输入，识别扫码枪输入的内容。扫码枪通常会快速连续输入字符，
 * 并在最后发送一个 Enter 键。此钩子通过检测输入速度和 Enter 键来识别扫码输入。
 *
 * @param options 扫码输入配置选项
 * @returns 扫码相关的状态和事件监听方法
 *
 * @example
 * ```ts
 * const { code, scanning, onScan } = useScanCode()
 *
 * onScan((value) => {
 *   console.log('扫码结果:', value)
 * })
 * ```
 */
export function useScanCode(options: UseScanCodeOptions = {}): UseScanCodeReturns {
  const { timeout = 100, ignoreEditable = true } = options

  const codeRef = ref('')
  const scanning = ref(false)

  let buffer = ''

  const onScanEvent = createEventHook<string>()

  // 超时重置交由 useTimeoutFn 管理，句柄可随时取消，避免残留定时器改写缓冲区
  const { start: startResetTimer, stop: stopResetTimer } = useTimeoutFn(reset, timeout, { immediate: false })

  function reset() {
    scanning.value = false
    buffer = ''
  }

  /**
   * 监听扫码完成事件
   * 当扫码枪输入完成（以 Enter 结束）时触发回调
   * @param fn 扫码完成后的回调函数，参数为扫码内容
   * @returns 取消监听的函数
   * @example
   * const off = onScan((value) => console.log('扫码结果:', value))
   * off() // 取消监听
   */
  function onScan(fn: (code: string) => void): () => void {
    const { off } = onScanEvent.on(fn)
    return off
  }

  function onKeyDown(ev: KeyboardEvent) {
    // 输入法组合过程中的按键不参与识别，避免候选词输入的字母被当成分片
    if (ev.isComposing) {
      return
    }
    if (ignoreEditable && isEditableElement(ev.target)) {
      return
    }

    const { key } = ev

    if (key === 'Enter') {
      stopResetTimer()
      const value = buffer
      scanning.value = false
      buffer = ''
      if (value) {
        codeRef.value = value
        onScanEvent.trigger(value)
      }
      return
    }

    // 只处理可打印字符，忽略 Shift、Tab、方向键等
    if (key.length !== 1) {
      return
    }

    if (!scanning.value) {
      scanning.value = true
      buffer = ''
    }

    buffer += key
    startResetTimer()
  }

  useEventListener('keydown', onKeyDown)

  tryOnScopeDispose(stopResetTimer)

  return {
    code: readonly(codeRef),
    scanning: readonly(scanning),
    onScan,
  }
}

/**
 * useScanCode 函数的返回类型
 * @example
 * const scanner: UseScanCodeReturns = useScanCode()
 */
export type UseScanCodeReturns = {
  /** 最近一次扫码识别到的内容 */
  code: Readonly<Ref<string>>
  /** 是否正在接收扫码输入 */
  scanning: Readonly<Ref<boolean>>
  /** 监听扫码完成事件，返回取消监听的函数 */
  onScan: (fn: (code: string) => void) => () => void
}
