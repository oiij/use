import type { Ref } from 'vue'
import type { TabsTheme, TabsThemeMode } from './types'
import { usePreferredDark } from '@vueuse/core'
import { onMounted, onScopeDispose, ref, watch } from 'vue'

/** 解析后的完整主题色板 */
export type ResolvedTabsTheme = Required<Omit<TabsTheme, 'mode'>>

type ResolvedMode = 'light' | 'dark'

/** 内置主题色板，对齐 beui 设计令牌 */
export const TABS_PALETTES: Record<ResolvedMode, ResolvedTabsTheme> = {
  light: {
    background: 'oklch(97% 0 0)',
    foreground: 'oklch(50% 0 0)',
    activeBackground: '#171717',
    activeForeground: '#fafafa',
    border: 'oklch(15% 0 0 / 0.06)',
    hoverBackground: 'oklch(15% 0 0 / 0.04)',
    closeColor: 'oklch(50% 0 0)',
    shadow: 'none',
  },
  dark: {
    background: '#1c1c1c',
    foreground: 'oklch(62% 0 0)',
    activeBackground: '#f5f5f5',
    activeForeground: '#151515',
    border: 'rgb(255 255 255 / 0.05)',
    hoverBackground: 'rgb(255 255 255 / 0.04)',
    closeColor: 'oklch(62% 0 0)',
    shadow: 'none',
  },
}

/** 合并模式色板与自定义覆盖项 */
export function resolveTabsTheme(theme: TabsThemeMode | TabsTheme, pageDark: boolean): {
  mode: ResolvedMode
  palette: ResolvedTabsTheme
} {
  const custom = typeof theme === 'object' ? theme : undefined
  const requested = custom?.mode ?? (typeof theme === 'string' ? theme : 'auto')
  const mode: ResolvedMode = requested === 'auto' ? (pageDark ? 'dark' : 'light') : requested
  const palette = { ...TABS_PALETTES[mode] }

  if (custom) {
    for (const key of Object.keys(palette) as (keyof ResolvedTabsTheme)[]) {
      const value = custom[key]
      if (value)
        palette[key] = value
    }
  }

  return { mode, palette }
}

/**
 * 检测页面暗色模式
 *
 * 优先读取 `html` 上的 `data-theme` / `data-color-mode` 属性，
 * 其次读取 `dark` / `light` class，最后回退到系统偏好。
 */
export function usePageDark(): Ref<boolean> {
  const preferredDark = usePreferredDark()
  const pageDark = ref(false)
  let observer: MutationObserver | undefined

  function read(): void {
    if (typeof document === 'undefined')
      return

    const root = document.documentElement
    const explicit = root.dataset.theme ?? root.dataset.colorMode

    if (explicit === 'dark' || explicit === 'light') {
      pageDark.value = explicit === 'dark'
      return
    }
    if (root.classList.contains('dark')) {
      pageDark.value = true
      return
    }
    if (root.classList.contains('light')) {
      pageDark.value = false
      return
    }

    pageDark.value = preferredDark.value
  }

  onMounted(() => {
    read()
    observer = new MutationObserver(read)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'data-color-mode'],
    })
  })

  watch(preferredDark, read)
  onScopeDispose(() => observer?.disconnect())

  return pageDark
}
