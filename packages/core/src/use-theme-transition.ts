import type { MaybeRefOrGetter, Ref } from 'vue'
import type { ThemeRevealOptions, ThemeRevealOrigin, ThemeRevealPoint, ThemeRevealType } from './_theme-reveal'
import type { UseThemeReturns } from './use-theme'
import { readonly, toValue } from 'vue'
import { revealRunning, runThemeReveal } from './_theme-reveal'
import { useTheme } from './use-theme'

/**
 * 主题切换动画的原点坐标（视口坐标系，单位 px）
 *
 * @example
 * const point: ThemeTransitionPoint = { x: 200, y: 300 }
 */
export type ThemeTransitionPoint = ThemeRevealPoint

/**
 * 主题切换动画的原点
 * - `MouseEvent`：以鼠标点击位置为原点
 * - `Element`：以元素中心为原点
 * - `ThemeTransitionPoint`：以指定坐标（视口坐标系）为原点
 * - 省略：以视口中心为原点
 *
 * @example
 * toggle(event) // 点击位置
 * toggle(buttonRef.value) // 元素中心
 * toggle({ x: 0, y: 0 }) // 指定坐标
 */
export type ThemeTransitionOrigin = ThemeRevealOrigin

/**
 * 主题切换动画类型
 * - `reveal`：带高斯模糊的圆形遮罩从原点扩散（默认）
 * - `circle`：硬边圆形从原点扩散，基于 `clip-path`，无额外资源
 * - `fade`：新主题整体淡入
 * - `wipe`：从原点所在侧（左/右）线性擦除展开
 *
 * @example
 * const animation: ThemeTransitionAnimation = 'wipe'
 */
export type ThemeTransitionAnimation = ThemeRevealType

/**
 * 主题切换过渡动画配置选项
 *
 * 只包含动画相关配置，主题本身的配置由 `useTheme` 负责
 *
 * @example
 * const options: UseThemeTransitionOptions = {
 *   animation: 'circle',
 *   duration: 820,
 *   blur: 2,
 *   scale: 2.5,
 * }
 */
export type UseThemeTransitionOptions = ThemeRevealOptions

/**
 * useThemeTransition 函数的返回类型
 * 只包含过渡动画相关的状态与方法
 *
 * @example
 * const transition: UseThemeTransitionReturns = useThemeTransition(theme)
 */
export type UseThemeTransitionReturns = {
  /** 当前是否正在执行主题切换动画（同一页面共享） */
  isTransitioning: Readonly<Ref<boolean>>
  /** 切换暗色/亮色模式，可传入动画原点 */
  toggle: (origin?: ThemeRevealOrigin) => Promise<void>
  /** 设置颜色模式，可传入动画原点 */
  setMode: (mode: 'dark' | 'light' | 'auto', origin?: ThemeRevealOrigin) => Promise<void>
}

/**
 * 为主题切换加上过渡动画
 *
 * 只负责「动画」这一件事：主题状态由 `useTheme` 提供，默认取用页面共享的主题实例，
 * 也可以显式传入一个实例（必须是页面共享的那一份，否则动画作用于 `isDark` 的另一个副本）。
 *
 * 动画基于 View Transitions API，支持 `reveal`（模糊圆形扩散，默认）、
 * `circle`（硬边圆形扩散）、`fade`（整体淡入）、`wipe`（线性擦除）四种类型。
 * 键盘触发（`clientX`、`clientY` 均为 0）时以触发元素中心为原点；
 * 目标主题与当前一致时只同步状态，不播放动画。
 *
 * @param theme 主题实例，省略时使用 `useTheme()` 的共享实例
 * @param options 过渡动画配置，支持传入 ref 或 getter 以便动态调整
 * @returns 过渡动画的状态与 `toggle`、`setMode` 方法
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { useTheme, useThemeTransition } from '@oiij/use'
 *
 * const theme = useTheme()
 * const { isDark } = theme
 * const { toggle } = useThemeTransition(theme)
 * </script>
 *
 * <template>
 *   <button @click="toggle">
 *     {{ isDark ? '切换到亮色' : '切换到暗色' }}
 *   </button>
 * </template>
 * ```
 *
 * @example
 * ```ts
 * // 直接使用共享主题实例，并动态切换动画类型
 * const animation = ref<ThemeTransitionAnimation>('fade')
 * const { setMode } = useThemeTransition(undefined, () => ({
 *   animation: animation.value,
 *   duration: 600,
 * }))
 *
 * await setMode('dark', toggleButtonRef.value)
 * ```
 */
export function useThemeTransition(
  theme: UseThemeReturns = useTheme(),
  options?: MaybeRefOrGetter<UseThemeTransitionOptions>,
): UseThemeTransitionReturns {
  async function setMode(mode: 'dark' | 'light' | 'auto', origin?: ThemeRevealOrigin): Promise<void> {
    const target = mode === 'auto'
      ? (theme.preferredDark.value ? 'dark' : 'light')
      : mode

    // 目标主题与当前一致时只同步存储（例如切到 auto），不播放动画
    if (theme.isDark.value === (target === 'dark')) {
      theme.setColorMode(mode)
      return
    }

    await runThemeReveal(() => theme.setColorMode(mode), origin, toValue(options))
  }

  async function toggle(origin?: ThemeRevealOrigin): Promise<void> {
    await setMode(theme.isDark.value ? 'light' : 'dark', origin)
  }

  return {
    isTransitioning: readonly(revealRunning),
    toggle,
    setMode,
  }
}
