import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'
import type { CharacterConfig, OperationConfig } from './_image-verify'
import { useDevicePixelRatio, useEventListener } from '@vueuse/core'
import { computed, readonly, ref, shallowRef, toValue, watchPostEffect } from 'vue'
import { generateCharacterCode, generateOperationCode, matchCode, renderImageVerify } from './_image-verify'

export type { CharacterConfig, OperationConfig } from './_image-verify'

/**
 * 图片验证码通用配置选项
 */
type ImageVerifyBaseOptions = {
  /**
   * 画布宽度（像素）
   * @default 120
   */
  width?: number
  /**
   * 画布高度（像素）
   * @default 40
   */
  height?: number
  /**
   * 点击画布时是否刷新验证码
   * @default true
   */
  refreshOnClick?: boolean
  /**
   * 干扰线数量
   * @default 10
   */
  disturbLine?: number
  /**
   * 干扰点数量
   * @default 40
   */
  disturbPoint?: number
}

/**
 * 图片验证码配置选项
 *
 * 通过 `type` 区分字符验证码与算术运算验证码，两者的专属配置互斥
 */
export type ImageVerifyOptions = ImageVerifyBaseOptions & (
  | {
    /**
     * 验证码类型
     * @default 'character'
     */
    type?: 'character'
    /**
     * 字符验证码配置
     */
    characterOptions?: CharacterConfig
  }
  | {
    /**
     * 验证码类型，固定为算术运算
     */
    type: 'operation'
    /**
     * 算术运算验证码配置
     */
    operationOptions?: OperationConfig
  }
)

/**
 * useImageVerify 返回类型
 */
export type UseImageVerifyReturns = {
  /**
   * Canvas 元素引用
   */
  templateRef: MaybeRefOrGetter<HTMLCanvasElement | null | undefined>
  /**
   * 用户输入的值
   */
  value: Ref<string>
  /**
   * 验证码答案
   */
  code: Readonly<Ref<string>>
  /**
   * 是否验证通过
   */
  passed: ComputedRef<boolean>
  /**
   * 验证用户输入，通过 resolve true，失败 reject 错误
   */
  validate: () => Promise<true>
  /**
   * 重置用户输入
   */
  reset: () => void
  /**
   * 刷新验证码，返回新的验证码答案
   */
  refresh: () => string
}

/**
 * 图片验证码 Composable
 *
 * 用于创建和管理图片验证码，支持字符验证码和算术运算验证码两种类型
 *
 * @param templateRef Canvas 元素的模板引用，支持普通元素、Ref 或 Getter
 * @param options 验证码配置选项，支持响应式配置
 * @returns 验证码相关的响应式数据和方法
 *
 * @example
 * ```ts
 * // 字符验证码
 * const canvasRef = ref<HTMLCanvasElement>()
 * const { value, code, passed, validate, reset, refresh } = useImageVerify(canvasRef, {
 *   type: 'character',
 *   width: 120,
 *   height: 40,
 *   characterOptions: {
 *     length: 4,
 *     characterPool: '0123456789'
 *   }
 * })
 *
 * // 验证
 * value.value = '1234'
 * await validate() // 验证通过
 *
 * // 重置
 * reset()
 *
 * // 刷新（会同时清空用户输入）
 * refresh()
 * ```
 *
 * @example
 * ```ts
 * // 算术运算验证码
 * const { value, validate } = useImageVerify(canvasRef, {
 *   type: 'operation',
 *   operationOptions: {
 *     figure: 10,
 *     arith: '+'
 *   }
 * })
 * ```
 *
 * @example
 * ```ts
 * // 响应式配置：配置变化时自动重新生成
 * const width = ref(120)
 * useImageVerify(canvasRef, () => ({
 *   type: 'character',
 *   width: width.value
 * }))
 * ```
 */
export function useImageVerify(
  templateRef: MaybeRefOrGetter<HTMLCanvasElement | null | undefined>,
  options?: MaybeRefOrGetter<ImageVerifyOptions>,
): UseImageVerifyReturns {
  const optionsValue = computed<ImageVerifyOptions>(() => options ? toValue(options) : { type: 'character' })

  const resolvedOptions = computed(() => {
    const opts = optionsValue.value
    const { width = 120, height = 40, refreshOnClick = true, disturbLine = 10, disturbPoint = 40 } = opts

    if (opts.type === 'operation') {
      return {
        type: 'operation' as const,
        width,
        height,
        refreshOnClick,
        disturbLine,
        disturbPoint,
        operationOptions: opts.operationOptions ?? {},
        characterOptions: undefined,
      }
    }

    return {
      type: 'character' as const,
      width,
      height,
      refreshOnClick,
      disturbLine,
      disturbPoint,
      characterOptions: opts.characterOptions ?? {},
      operationOptions: undefined,
    }
  })

  const canvas = computed(() => toValue(templateRef) ?? null)
  // dpr 交给 VueUse 的响应式来源，SSR 下默认为 1，屏幕切换时自动更新
  const { pixelRatio } = useDevicePixelRatio()

  const valueRef = ref('')
  const codeRef = shallowRef('')
  const code = readonly(codeRef)

  const passed = computed(() => matchCode(valueRef.value, codeRef.value))

  /**
   * 验证用户输入
   *
   * @returns Promise，验证通过 resolve true，失败 reject 错误
   *
   * @example
   * ```ts
   * try {
   *   await validate()
   *   console.log('验证通过')
   * } catch (error) {
   *   console.log('验证失败')
   * }
   * ```
   */
  function validate(): Promise<true> {
    return passed.value
      ? Promise.resolve(true)
      : Promise.reject(new Error('Failed to verify.'))
  }

  /**
   * 重置用户输入
   *
   * @example
   * ```ts
   * reset()
   * ```
   */
  function reset(): void {
    valueRef.value = ''
  }

  /**
   * 刷新验证码
   *
   * 会清空用户输入并重新生成验证码
   *
   * @returns 新的验证码答案
   *
   * @example
   * ```ts
   * const answer = refresh()
   * ```
   */
  function refresh(): string {
    reset()
    return generate()
  }

  function generate() {
    const ctx = canvas.value?.getContext('2d')
    if (!ctx)
      return ''

    const opts = resolvedOptions.value
    const { answer, display } = opts.type === 'operation'
      ? generateOperationCode(opts.operationOptions)
      : generateCharacterCode(opts.characterOptions)

    renderImageVerify(ctx, {
      width: opts.width,
      height: opts.height,
      display,
      disturbLine: opts.disturbLine,
      disturbPoint: opts.disturbPoint,
    })
    codeRef.value = answer
    return answer
  }

  function syncSize(el: HTMLCanvasElement) {
    const { width, height } = resolvedOptions.value
    const dpr = pixelRatio.value || 1

    el.width = Math.round(width * dpr)
    el.height = Math.round(height * dpr)
    el.style.width = `${width}px`
    el.style.height = `${height}px`
    el.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  watchPostEffect(() => {
    const el = canvas.value
    if (!el)
      return

    syncSize(el)
    generate()
  })

  useEventListener(templateRef, 'click', () => {
    if (resolvedOptions.value.refreshOnClick)
      refresh()
  })

  return {
    templateRef,
    value: valueRef,
    code,
    passed,
    validate,
    reset,
    refresh,
  }
}
