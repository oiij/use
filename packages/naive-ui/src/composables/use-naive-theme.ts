/**
 * 用于处理 Naive UI 主题的组合式 API
 * 提供主题切换、语言设置、颜色管理等功能
 */
import type { GlobalTheme, GlobalThemeOverrides, NDateLocale } from 'naive-ui'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'
import type { NaiveThemePreset } from '../themes/types'
import type { Colors } from './_helper'
import { merge } from 'es-toolkit'
import { darkTheme, dateEnUS, dateZhCN, enUS, zhCN } from 'naive-ui'
import { computed, ref } from 'vue'
import { createWritableRef, getColors, getDarkColors } from './_helper'

/**
 * 多语言配置映射类型
 * @template T 语言代码类型
 */
export type Locales<T extends string = string> = Record<T, {
  /**
   * 语言显示名称
   */
  name: string
  /**
   * Naive UI 日期语言包
   */
  dateLocale: NDateLocale
  /**
   * Naive UI 组件语言包
   */
  locale: typeof zhCN
}>

const naiveLocaleMap: Locales<'zh-CN' | 'en-US'> = {
  'zh-CN': {
    name: '简体中文',
    dateLocale: dateZhCN,
    locale: zhCN,
  },
  'en-US': {
    name: 'English',
    dateLocale: dateEnUS,
    locale: enUS,
  },
}

/**
 * 主题配置选项
 * @template T 语言代码类型
 */
export type UseNaiveThemeOptions<T extends string> = {
  /**
   * 语言代码，支持响应式引用或普通值
   * @default 'zh-CN'
   */
  language?: MaybeRefOrGetter<T>
  /**
   * 暗黑模式开关，支持响应式引用或普通值
   * @default false
   */
  darkMode?: MaybeRefOrGetter<boolean>
  /**
   * 主题颜色配置
   * @default undefined
   */
  colors?: Colors
  /**
   * 全局主题覆盖，`common` 中的配置优先于由 `colors` 派生的颜色
   * @default undefined
   */
  globalThemeOverrides?: GlobalThemeOverrides
  /**
   * 主题预设，按暗黑模式自动选用浅色或暗色覆盖
   * 优先级：`globalThemeOverrides` > `preset` > 由 `colors` 派生的颜色
   * @default undefined
   */
  preset?: NaiveThemePreset
  /**
   * 自定义语言包，会覆盖内置的 `zh-CN` / `en-US`
   * @default undefined
   */
  locales?: Partial<Locales<T>>
  /**
   * 暗黑模式颜色配置，函数入参为已按内置规则生成的暗色基础色
   * @default undefined，使用内置 getDarkColors 生成
   */
  darkColors?: Colors | ((colors: Colors) => Colors)
}

function omitUndefined<T extends object>(value: T): T {
  const result: Record<string, unknown> = {}
  for (const key in value) {
    const item = (value as Record<string, unknown>)[key]
    if (item !== undefined)
      result[key] = item
  }
  return result as T
}

/**
 * 用于处理 Naive UI 主题的组合式 API
 * @template T 语言代码类型
 * @param options 配置选项
 * @returns 主题管理对象
 * @example
 * ```ts
 * const {
 *   language,
 *   darkMode,
 *   theme,
 *   themeColors,
 *   themeOverrides,
 *   locale,
 *   setColor
 * } = useNaiveTheme({
 *   language: 'zh-CN',
 *   darkMode: false,
 *   colors: { primary: '#1890ff' },
 *   globalThemeOverrides: { common: { fontSize: '14px' } }
 * })
 * ```
 */
export function useNaiveTheme<T extends string>(options?: UseNaiveThemeOptions<T>): UseNaiveThemeReturns<T> {
  const { language, darkMode, colors, globalThemeOverrides, preset, locales, darkColors } = options ?? {}

  const languageRef = createWritableRef<T>(language, 'zh-CN' as T)

  const darkModeRef = createWritableRef<boolean>(darkMode, false)

  const colorsRef = ref<Colors>({ ...colors }) as Ref<Colors>

  const themeColors = computed<Colors>(() => {
    if (!darkModeRef.value)
      return colorsRef.value

    const base = omitUndefined({ ...colorsRef.value, ...getDarkColors(colorsRef.value) })
    const override = typeof darkColors === 'function' ? darkColors(base) : darkColors
    return { ...base, ...omitUndefined(override ?? {}) }
  })

  /**
   * 设置主题颜色
   * @param v 颜色配置
   * @example
   * ```ts
   * setColor({ primary: '#1890ff' })
   * ```
   */
  function setColor(v: Partial<Colors>): void {
    colorsRef.value = { ...colorsRef.value, ...v }
  }

  const theme = computed(() => {
    return darkModeRef.value ? darkTheme : undefined
  })

  // 覆写合并只与 preset 片段和外部 globalThemeOverrides 的引用有关，命中缓存时不再深合并
  let mergedOverridesCache: {
    preset: GlobalThemeOverrides | undefined
    global: GlobalThemeOverrides | undefined
    dark: boolean
    result: GlobalThemeOverrides
  } | null = null

  function getMergedOverrides(presetOverrides: GlobalThemeOverrides | undefined, global: GlobalThemeOverrides | undefined, dark: boolean): GlobalThemeOverrides {
    if (
      mergedOverridesCache
      && mergedOverridesCache.preset === presetOverrides
      && mergedOverridesCache.global === global
      && mergedOverridesCache.dark === dark
    ) {
      return mergedOverridesCache.result
    }
    const result = merge(presetOverrides ?? {}, global ?? {}) as GlobalThemeOverrides
    mergedOverridesCache = { preset: presetOverrides, global, dark, result }
    return result
  }

  const themeOverrides: ComputedRef<GlobalThemeOverrides> = computed(() => {
    const { primary, info, success, warning, error } = getColors(themeColors.value)

    const commonColors = omitUndefined({
      primaryColor: primary?.color,
      primaryColorHover: primary?.hover,
      primaryColorPressed: primary?.pressed,
      primaryColorSuppl: primary?.suppl,
      infoColor: info?.color,
      infoColorHover: info?.hover,
      infoColorPressed: info?.pressed,
      infoColorSuppl: info?.suppl,
      successColor: success?.color,
      successColorHover: success?.hover,
      successColorPressed: success?.pressed,
      successColorSuppl: success?.suppl,
      warningColor: warning?.color,
      warningColorHover: warning?.hover,
      warningColorPressed: warning?.pressed,
      warningColorSuppl: warning?.suppl,
      errorColor: error?.color,
      errorColorHover: error?.hover,
      errorColorPressed: error?.pressed,
      errorColorSuppl: error?.suppl,
    })

    const presetOverrides = preset ? (darkModeRef.value ? preset.dark : preset.light) : undefined

    const { common: mergedCommon, ...mergedExtra } = getMergedOverrides(presetOverrides, globalThemeOverrides, darkModeRef.value)

    return {
      common: { ...commonColors, ...mergedCommon },
      ...mergedExtra,
    }
  })

  const localesMerge = { ...naiveLocaleMap, ...locales } as Locales<T>

  const localeMap = localesMerge as LoadableLocales

  const locale = computed(() => {
    return localeMap[languageRef.value] ?? localeMap['zh-CN'] ?? naiveLocaleMap['zh-CN']
  })

  return {
    language: languageRef,
    darkMode: darkModeRef,
    theme,
    colors: colorsRef,
    themeColors,
    themeOverrides,
    locales: localesMerge,
    locale,
    setColor,
  }
}

type LoadableLocales = Record<string, Locales[string]>

/**
 * useNaiveTheme 返回类型
 */
export type UseNaiveThemeReturns<T extends string = string> = {
  language: Ref<T>
  darkMode: Ref<boolean>
  theme: ComputedRef<GlobalTheme | undefined>
  colors: Ref<Colors>
  themeColors: ComputedRef<Colors>
  themeOverrides: ComputedRef<GlobalThemeOverrides>
  locales: Locales<T>
  locale: ComputedRef<Locales<T>[T]>
  setColor: (v: Partial<Colors>) => void
}
