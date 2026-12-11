/** 输入框尺寸：32 / 40 / 48 px */
export type GlassInputSize = 'sm' | 'md' | 'lg'

/**
 * `GlassInput` 通过模板 ref 暴露的方法。
 *
 * @example
 * ```vue
 * <GlassInput ref="field" />
 * <button @click="field?.clear()">清空</button>
 * ```
 */
export type GlassInputExpose = {
  /** 聚焦输入框 */
  focus: () => void
  /** 让输入框失焦 */
  blur: () => void
  /** 清空内容并重新聚焦 */
  clear: () => void
  /** 原生 input 元素 */
  input: HTMLInputElement | null
}

/**
 * 校验失败时的横向抖动：`translateX` 的关键帧（px）、总时长（ms）与每一段的缓动。
 * 数值来自上游 Lué Studio 的联系表单，不要随意调整。
 *
 * @example
 * ```ts
 * el.animate(INPUT_SHAKE.x.map(x => ({ transform: `translateX(${x}px)` })), { duration: INPUT_SHAKE.ms })
 * ```
 */
export const INPUT_SHAKE = {
  x: [0, -2, 2, -2, 2, 0],
  ms: 200,
  ease: 'cubic-bezier(.42,0,1,1)',
} as const
