/**
 * shadcn/ui 风格的 Naive UI 主题预设
 * 以中性色板、细边框、小圆角与扁平化控件为核心，提供浅色与暗色两套主题覆盖
 */
import type { GlobalThemeOverrides } from 'naive-ui'
import type { NaiveThemePreset } from './types'
import { colord } from 'colord'

/**
 * shadcn/ui 主题色板
 */
type ShadcnPalette = {
  /** 页面背景色 */
  background: string
  /** 前景文字色 */
  foreground: string
  /** 卡片背景色 */
  card: string
  /** 浮层背景色 */
  popover: string
  /** 主色 */
  primary: string
  /** 主色上的文字色 */
  primaryForeground: string
  /** 次级背景色 */
  secondary: string
  /** 弱化背景色 */
  muted: string
  /** 弱化文字色 */
  mutedForeground: string
  /** 危险色 */
  destructive: string
  /** 信息色 */
  info: string
  /** 成功色 */
  success: string
  /** 警告色 */
  warning: string
  /** 边框色 */
  border: string
  /** 焦点环色 */
  ring: string
}

/** shadcn/ui 浅色色板（zinc） */
const lightPalette: ShadcnPalette = {
  background: '#ffffff',
  foreground: '#09090b',
  card: '#ffffff',
  popover: '#ffffff',
  primary: '#18181b',
  primaryForeground: '#fafafa',
  secondary: '#f4f4f5',
  muted: '#f4f4f5',
  mutedForeground: '#71717a',
  destructive: '#ef4444',
  info: '#2563eb',
  success: '#16a34a',
  warning: '#d97706',
  border: '#e4e4e7',
  ring: '#a1a1aa',
}

/** shadcn/ui 暗色色板（zinc） */
const darkPalette: ShadcnPalette = {
  background: '#09090b',
  foreground: '#fafafa',
  card: '#09090b',
  popover: '#09090b',
  primary: '#fafafa',
  primaryForeground: '#18181b',
  secondary: '#27272a',
  muted: '#27272a',
  mutedForeground: '#a1a1aa',
  destructive: '#7f1d1d',
  info: '#3b82f6',
  success: '#22c55e',
  warning: '#f59e0b',
  border: '#27272a',
  ring: '#d4d4d8',
}

/**
 * 为颜色追加透明度
 * @param color - 原始颜色值
 * @param alpha - 透明度，0 ~ 1
 * @returns 带透明度的颜色值，非法输入时原样返回
 */
function withAlpha(color: string, alpha: number): string {
  const instance = colord(color)
  return instance.isValid() ? instance.alpha(alpha).toRgbString() : color
}

/**
 * 根据背景色获取可读的前景文字色
 * @param color - 背景色
 * @returns 深色背景返回浅色文字，浅色背景返回深色文字
 */
function readableForeground(color: string): string {
  const instance = colord(color)
  return instance.isValid() && instance.isDark() ? '#fafafa' : '#09090b'
}

/**
 * 生成 shadcn/ui 风格的公共主题变量
 * @param palette - 色板
 * @param dark - 是否为暗色模式
 * @param radius - 基准圆角
 * @returns 公共主题变量覆盖
 */
function createCommon(palette: ShadcnPalette, dark: boolean, radius: string): GlobalThemeOverrides['common'] {
  const { background, foreground, card, popover, primary, secondary, muted, mutedForeground, border } = palette

  const radiusSmall = `calc(${radius} - 4px)`
  const textColor2 = dark ? '#d4d4d8' : '#3f3f46'
  const iconColor = dark ? '#a1a1aa' : '#71717a'
  const hoverColor = dark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)'
  const pressedColor = dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'
  const tableColorHover = dark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.03)'
  const tableColorStriped = dark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'
  const scrollbarColor = dark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)'
  const scrollbarColorHover = dark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)'

  return {
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, \'Helvetica Neue\', Arial, \'Noto Sans\', sans-serif',
    fontFamilyMono: 'ui-monospace, SFMono-Regular, \'SF Mono\', Menlo, Consolas, \'Liberation Mono\', monospace',
    fontSize: '14px',
    fontSizeMini: '12px',
    fontSizeTiny: '12px',
    fontSizeSmall: '13px',
    fontSizeMedium: '14px',
    fontSizeLarge: '15px',
    fontSizeHuge: '16px',
    lineHeight: '1.5',
    borderRadius: radius,
    borderRadiusSmall: radiusSmall,
    heightMini: '28px',
    heightTiny: '28px',
    heightSmall: '32px',
    heightMedium: '36px',
    heightLarge: '40px',
    heightHuge: '44px',
    baseColor: dark ? '#09090b' : '#ffffff',
    primaryColor: primary,
    primaryColorHover: withAlpha(primary, 0.9),
    primaryColorPressed: withAlpha(primary, 0.8),
    primaryColorSuppl: withAlpha(primary, 0.9),
    infoColor: palette.info,
    infoColorHover: withAlpha(palette.info, 0.9),
    infoColorPressed: withAlpha(palette.info, 0.8),
    infoColorSuppl: withAlpha(palette.info, 0.9),
    successColor: palette.success,
    successColorHover: withAlpha(palette.success, 0.9),
    successColorPressed: withAlpha(palette.success, 0.8),
    successColorSuppl: withAlpha(palette.success, 0.9),
    warningColor: palette.warning,
    warningColorHover: withAlpha(palette.warning, 0.9),
    warningColorPressed: withAlpha(palette.warning, 0.8),
    warningColorSuppl: withAlpha(palette.warning, 0.9),
    errorColor: palette.destructive,
    errorColorHover: withAlpha(palette.destructive, 0.9),
    errorColorPressed: withAlpha(palette.destructive, 0.8),
    errorColorSuppl: withAlpha(palette.destructive, 0.9),
    textColorBase: foreground,
    textColor1: foreground,
    textColor2,
    textColor3: mutedForeground,
    textColorDisabled: dark ? '#52525b' : '#a1a1aa',
    placeholderColor: mutedForeground,
    placeholderColorDisabled: dark ? '#52525b' : '#d4d4d8',
    iconColor,
    iconColorHover: foreground,
    iconColorPressed: foreground,
    iconColorDisabled: dark ? '#52525b' : '#d4d4d8',
    opacity1: dark ? '0.9' : '1',
    opacity2: '0.82',
    opacity3: '0.52',
    opacity4: '0.28',
    opacity5: '0.12',
    dividerColor: border,
    borderColor: border,
    closeIconColor: mutedForeground,
    closeIconColorHover: foreground,
    closeIconColorPressed: foreground,
    closeColorHover: hoverColor,
    closeColorPressed: pressedColor,
    clearColor: mutedForeground,
    clearColorHover: foreground,
    clearColorPressed: foreground,
    scrollbarColor,
    scrollbarColorHover,
    scrollbarWidth: '8px',
    scrollbarHeight: '8px',
    scrollbarBorderRadius: '9999px',
    progressRailColor: muted,
    railColor: border,
    popoverColor: popover,
    tableColor: card,
    cardColor: card,
    modalColor: popover,
    bodyColor: background,
    tagColor: muted,
    avatarColor: muted,
    invertedColor: dark ? '#fafafa' : '#18181b',
    inputColor: background,
    codeColor: muted,
    tabColor: muted,
    actionColor: muted,
    tableHeaderColor: muted,
    hoverColor,
    tableColorHover,
    tableColorStriped,
    pressedColor,
    opacityDisabled: '0.5',
    inputColorDisabled: muted,
    buttonColor2: secondary,
    buttonColor2Hover: hoverColor,
    buttonColor2Pressed: pressedColor,
    boxShadow1: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    boxShadow2: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    boxShadow3: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  }
}

/**
 * shadcn 主题覆盖配置项
 */
export type ShadcnThemeOverridesOptions = {
  /**
   * 是否为暗色主题
   * @default false
   */
  dark?: boolean
  /**
   * 主色，取值范围为合法的颜色值
   * @default 浅色主题为 #18181b，暗色主题为 #fafafa
   */
  primary?: string
  /**
   * 基准圆角
   * @default '8px'
   */
  radius?: string
}

/**
 * 创建 shadcn/ui 风格的 Naive UI 主题覆盖
 * @param options - 主题覆盖配置项
 * @returns 可直接传给 `NConfigProvider` 的 `themeOverrides`
 * @example
 * ```ts
 * import { shadcnThemeOverrides } from '@oiij/naive-ui'
 *
 * const overrides = createShadcnThemeOverrides({ primary: '#2563eb' })
 * ```
 */
export function createShadcnThemeOverrides(options?: ShadcnThemeOverridesOptions): GlobalThemeOverrides {
  const { dark = false, radius = '8px' } = options ?? {}
  const base = dark ? darkPalette : lightPalette
  const primary = options?.primary ?? base.primary
  const primaryForeground = readableForeground(primary)
  const palette: ShadcnPalette = { ...base, primary, primaryForeground }

  const radiusSmall = `calc(${radius} - 4px)`
  const radiusMedium = `calc(${radius} - 2px)`
  const focusRing = `0 0 0 3px ${withAlpha(palette.ring, 0.5)}`
  const mutedShadow = '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)'
  const solidTextColor = '#ffffff'

  return {
    common: createCommon(palette, dark, radius),
    Button: {
      heightTiny: '28px',
      heightSmall: '32px',
      heightMedium: '36px',
      heightLarge: '40px',
      borderRadiusTiny: radiusMedium,
      borderRadiusSmall: radiusMedium,
      borderRadiusMedium: radiusMedium,
      borderRadiusLarge: radius,
      fontSizeTiny: '12px',
      fontSizeSmall: '13px',
      fontSizeMedium: '14px',
      fontSizeLarge: '15px',
      fontWeight: '500',
      fontWeightStrong: '600',
      paddingTiny: '0 10px',
      paddingSmall: '0 12px',
      paddingMedium: '0 16px',
      paddingLarge: '0 20px',
      color: palette.card,
      colorHover: palette.secondary,
      colorPressed: palette.muted,
      colorFocus: palette.secondary,
      textColor: palette.foreground,
      textColorHover: palette.foreground,
      textColorPressed: palette.foreground,
      textColorFocus: palette.foreground,
      border: `1px solid ${palette.border}`,
      borderHover: `1px solid ${palette.border}`,
      borderPressed: `1px solid ${palette.border}`,
      borderFocus: `1px solid ${palette.border}`,
      colorPrimary: palette.primary,
      colorHoverPrimary: withAlpha(palette.primary, 0.9),
      colorPressedPrimary: withAlpha(palette.primary, 0.8),
      colorFocusPrimary: withAlpha(palette.primary, 0.9),
      textColorPrimary: palette.primaryForeground,
      textColorHoverPrimary: palette.primaryForeground,
      textColorPressedPrimary: palette.primaryForeground,
      textColorFocusPrimary: palette.primaryForeground,
      borderPrimary: '1px solid transparent',
      borderHoverPrimary: '1px solid transparent',
      borderPressedPrimary: '1px solid transparent',
      borderFocusPrimary: '1px solid transparent',
      colorInfo: palette.info,
      colorHoverInfo: withAlpha(palette.info, 0.9),
      colorPressedInfo: withAlpha(palette.info, 0.8),
      colorFocusInfo: withAlpha(palette.info, 0.9),
      textColorInfo: solidTextColor,
      textColorHoverInfo: solidTextColor,
      textColorPressedInfo: solidTextColor,
      textColorFocusInfo: solidTextColor,
      borderInfo: '1px solid transparent',
      borderHoverInfo: '1px solid transparent',
      borderPressedInfo: '1px solid transparent',
      borderFocusInfo: '1px solid transparent',
      colorSuccess: palette.success,
      colorHoverSuccess: withAlpha(palette.success, 0.9),
      colorPressedSuccess: withAlpha(palette.success, 0.8),
      colorFocusSuccess: withAlpha(palette.success, 0.9),
      textColorSuccess: solidTextColor,
      textColorHoverSuccess: solidTextColor,
      textColorPressedSuccess: solidTextColor,
      textColorFocusSuccess: solidTextColor,
      borderSuccess: '1px solid transparent',
      borderHoverSuccess: '1px solid transparent',
      borderPressedSuccess: '1px solid transparent',
      borderFocusSuccess: '1px solid transparent',
      colorWarning: palette.warning,
      colorHoverWarning: withAlpha(palette.warning, 0.9),
      colorPressedWarning: withAlpha(palette.warning, 0.8),
      colorFocusWarning: withAlpha(palette.warning, 0.9),
      textColorWarning: solidTextColor,
      textColorHoverWarning: solidTextColor,
      textColorPressedWarning: solidTextColor,
      textColorFocusWarning: solidTextColor,
      borderWarning: '1px solid transparent',
      borderHoverWarning: '1px solid transparent',
      borderPressedWarning: '1px solid transparent',
      borderFocusWarning: '1px solid transparent',
      colorError: palette.destructive,
      colorHoverError: withAlpha(palette.destructive, 0.9),
      colorPressedError: withAlpha(palette.destructive, 0.8),
      colorFocusError: withAlpha(palette.destructive, 0.9),
      textColorError: solidTextColor,
      textColorHoverError: solidTextColor,
      textColorPressedError: solidTextColor,
      textColorFocusError: solidTextColor,
      borderError: '1px solid transparent',
      borderHoverError: '1px solid transparent',
      borderPressedError: '1px solid transparent',
      borderFocusError: '1px solid transparent',
      waveOpacity: '0',
    },
    Input: {
      heightTiny: '28px',
      heightSmall: '32px',
      heightMedium: '36px',
      heightLarge: '40px',
      borderRadius: radiusMedium,
      fontSizeTiny: '12px',
      fontSizeSmall: '13px',
      fontSizeMedium: '14px',
      fontSizeLarge: '15px',
      color: palette.card,
      colorHover: palette.card,
      colorFocus: palette.card,
      textColor: palette.foreground,
      placeholderColor: palette.mutedForeground,
      border: `1px solid ${palette.border}`,
      borderHover: `1px solid ${palette.ring}`,
      borderFocus: `1px solid ${palette.ring}`,
      boxShadowFocus: focusRing,
      iconColor: palette.mutedForeground,
      iconColorHover: palette.foreground,
      iconColorPressed: palette.foreground,
      paddingTiny: '0 8px',
      paddingSmall: '0 10px',
      paddingMedium: '0 12px',
      paddingLarge: '0 14px',
    },
    Card: {
      borderRadius: radius,
      color: palette.card,
      textColor: palette.foreground,
      titleTextColor: palette.foreground,
      borderColor: palette.border,
      titleFontWeight: '600',
      titleFontSizeMedium: '16px',
      paddingMedium: '24px',
      paddingLarge: '24px',
      boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    },
    InternalSelection: {
      heightTiny: '28px',
      heightSmall: '32px',
      heightMedium: '36px',
      heightLarge: '40px',
      borderRadius: radiusMedium,
      fontSizeTiny: '12px',
      fontSizeSmall: '13px',
      fontSizeMedium: '14px',
      fontSizeLarge: '15px',
      color: palette.card,
      colorActive: palette.card,
      textColor: palette.foreground,
      placeholderColor: palette.mutedForeground,
      border: `1px solid ${palette.border}`,
      borderHover: `1px solid ${palette.ring}`,
      borderActive: `1px solid ${palette.ring}`,
      borderFocus: `1px solid ${palette.ring}`,
      boxShadowHover: 'none',
      boxShadowActive: focusRing,
      boxShadowFocus: focusRing,
      arrowColor: palette.mutedForeground,
    },
    InternalSelectMenu: {
      borderRadius: radius,
      color: palette.popover,
      optionHeightMedium: '36px',
      optionFontSizeMedium: '14px',
      optionTextColor: palette.foreground,
      optionTextColorActive: palette.foreground,
      optionColorPending: palette.muted,
      optionColorActive: palette.muted,
      optionColorActivePending: palette.muted,
      optionCheckColor: palette.foreground,
      groupHeaderTextColor: palette.mutedForeground,
      actionDividerColor: palette.border,
    },
    Popover: {
      borderRadius: radius,
      color: palette.popover,
      textColor: palette.foreground,
      dividerColor: palette.border,
      boxShadow: mutedShadow,
      padding: '12px 16px',
    },
    Dropdown: {
      borderRadius: radius,
      color: palette.popover,
      optionHeightMedium: '36px',
      fontSizeMedium: '14px',
      optionTextColor: palette.foreground,
      optionTextColorHover: palette.foreground,
      optionTextColorActive: palette.foreground,
      optionColorHover: palette.muted,
      optionColorActive: palette.muted,
      prefixColor: palette.mutedForeground,
      suffixColor: palette.mutedForeground,
      groupHeaderTextColor: palette.mutedForeground,
      dividerColor: palette.border,
      padding: '4px',
    },
    Tooltip: {
      borderRadius: radiusMedium,
      color: palette.foreground,
      textColor: palette.background,
      boxShadow: mutedShadow,
    },
    DataTable: {
      borderRadius: radius,
      thColor: palette.muted,
      thColorHover: palette.secondary,
      tdColor: palette.card,
      tdColorHover: dark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.03)',
      tdColorStriped: dark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)',
      borderColor: palette.border,
      tdTextColor: palette.foreground,
      thTextColor: palette.mutedForeground,
      thFontWeight: '500',
      fontSizeMedium: '14px',
      thPaddingMedium: '12px 16px',
      tdPaddingMedium: '12px 16px',
    },
    Menu: {
      borderRadius: radiusMedium,
      itemHeight: '36px',
      fontSize: '14px',
      color: palette.card,
      itemColorHover: palette.muted,
      itemColorActive: palette.muted,
      itemColorActiveHover: palette.muted,
      itemColorActiveCollapsed: palette.muted,
      itemTextColor: palette.mutedForeground,
      itemTextColorHover: palette.foreground,
      itemTextColorActive: palette.foreground,
      itemTextColorActiveHover: palette.foreground,
      itemTextColorChildActive: palette.foreground,
      itemIconColor: palette.mutedForeground,
      itemIconColorHover: palette.foreground,
      itemIconColorActive: palette.foreground,
      itemIconColorChildActive: palette.foreground,
      arrowColor: palette.mutedForeground,
      arrowColorHover: palette.foreground,
      arrowColorActive: palette.foreground,
      groupTextColor: palette.mutedForeground,
      dividerColor: palette.border,
    },
    Tabs: {
      tabFontWeight: '500',
      tabFontWeightActive: '600',
      tabBorderRadius: radiusMedium,
      tabColorSegment: palette.card,
      colorSegment: palette.muted,
      tabTextColorLine: palette.mutedForeground,
      tabTextColorHoverLine: palette.foreground,
      tabTextColorActiveLine: palette.foreground,
      tabTextColorBar: palette.mutedForeground,
      tabTextColorHoverBar: palette.foreground,
      tabTextColorActiveBar: palette.foreground,
      tabTextColorSegment: palette.mutedForeground,
      tabTextColorHoverSegment: palette.foreground,
      tabTextColorActiveSegment: palette.foreground,
      tabBorderColor: palette.border,
      tabColor: palette.card,
      barColor: palette.foreground,
      paneTextColor: palette.foreground,
    },
    Dialog: {
      borderRadius: radius,
      color: palette.popover,
      textColor: palette.mutedForeground,
      titleTextColor: palette.foreground,
      titleFontWeight: '600',
      titleFontSize: '18px',
      fontSize: '14px',
      padding: '24px',
      border: `1px solid ${palette.border}`,
    },
    Modal: {
      color: palette.popover,
      textColor: palette.foreground,
      boxShadow: mutedShadow,
    },
    Tag: {
      borderRadius: radiusMedium,
      heightTiny: '20px',
      heightSmall: '22px',
      heightMedium: '24px',
      heightLarge: '28px',
      fontSizeTiny: '11px',
      fontSizeSmall: '12px',
      fontSizeMedium: '12px',
      fontSizeLarge: '13px',
      color: palette.muted,
      textColor: palette.foreground,
      border: '1px solid transparent',
      padding: '0 8px',
    },
    Switch: {
      railColor: palette.border,
      railColorActive: palette.primary,
      buttonColor: palette.card,
      buttonBoxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.1)',
      boxShadowFocus: `0 0 0 2px ${palette.background}, 0 0 0 4px ${withAlpha(palette.ring, 0.5)}`,
      railBorderRadiusSmall: '9999px',
      railBorderRadiusMedium: '9999px',
      railBorderRadiusLarge: '9999px',
      buttonBorderRadiusSmall: '9999px',
      buttonBorderRadiusMedium: '9999px',
      buttonBorderRadiusLarge: '9999px',
    },
    Checkbox: {
      borderRadius: radiusSmall,
      sizeMedium: '16px',
      color: palette.card,
      colorChecked: palette.primary,
      checkMarkColor: palette.background,
      border: `1px solid ${palette.ring}`,
      borderChecked: `1px solid ${palette.primary}`,
      borderFocus: `1px solid ${palette.ring}`,
      boxShadowFocus: focusRing,
    },
    Radio: {
      radioSizeMedium: '16px',
      color: palette.card,
      colorActive: 'transparent',
      boxShadow: `inset 0 0 0 1px ${palette.ring}`,
      boxShadowHover: `inset 0 0 0 1px ${palette.foreground}`,
      boxShadowActive: `inset 0 0 0 1px ${palette.primary}`,
      boxShadowFocus: `inset 0 0 0 1px ${palette.primary}, ${focusRing}`,
      dotColorActive: palette.primary,
      buttonBorderRadius: radiusMedium,
      buttonBorderColor: palette.border,
      buttonBorderColorHover: palette.ring,
      buttonBorderColorActive: palette.primary,
      buttonColor: palette.card,
      buttonColorActive: palette.primary,
      buttonTextColor: palette.foreground,
      buttonTextColorHover: palette.foreground,
      buttonTextColorActive: palette.primaryForeground,
    },
    Pagination: {
      itemBorderRadius: radiusMedium,
      itemSizeMedium: '32px',
      itemFontSizeMedium: '14px',
      itemColor: palette.card,
      itemColorHover: palette.muted,
      itemColorActive: palette.primary,
      itemTextColor: palette.mutedForeground,
      itemTextColorHover: palette.foreground,
      itemTextColorActive: palette.primaryForeground,
      itemBorder: `1px solid ${palette.border}`,
      itemBorderHover: `1px solid ${palette.border}`,
      itemBorderActive: `1px solid ${palette.primary}`,
      buttonColor: palette.card,
      buttonColorHover: palette.muted,
      buttonBorder: `1px solid ${palette.border}`,
      buttonBorderHover: `1px solid ${palette.border}`,
      buttonIconColor: palette.mutedForeground,
      buttonIconColorHover: palette.foreground,
      jumperTextColor: palette.mutedForeground,
    },
    Form: {
      labelFontWeight: '500',
      labelTextColor: palette.foreground,
      feedbackTextColor: palette.mutedForeground,
      asteriskColor: palette.destructive,
      labelFontSizeTopMedium: '14px',
      labelFontSizeLeftMedium: '14px',
    },
    Alert: {
      borderRadius: radius,
      border: `1px solid ${palette.border}`,
      color: palette.card,
      titleTextColor: palette.foreground,
      contentTextColor: palette.mutedForeground,
      iconColor: palette.mutedForeground,
      titleFontWeight: '600',
      padding: '12px 16px',
    },
    Message: {
      borderRadius: radius,
      color: palette.popover,
      textColor: palette.foreground,
      border: `1px solid ${palette.border}`,
      boxShadow: mutedShadow,
      padding: '10px 16px',
    },
    Notification: {
      borderRadius: radius,
      color: palette.popover,
      textColor: palette.foreground,
      headerTextColor: palette.foreground,
      descriptionTextColor: palette.mutedForeground,
      headerFontWeight: '600',
      boxShadow: mutedShadow,
    },
    Divider: {
      color: palette.border,
      textColor: palette.mutedForeground,
      fontWeight: '500',
    },
    Breadcrumb: {
      itemTextColor: palette.mutedForeground,
      itemTextColorHover: palette.foreground,
      itemTextColorPressed: palette.foreground,
      itemTextColorActive: palette.foreground,
      itemColorHover: palette.muted,
      itemColorPressed: palette.muted,
      separatorColor: palette.ring,
      itemBorderRadius: radiusMedium,
      fontWeightActive: '500',
    },
    Layout: {
      color: palette.background,
      textColor: palette.foreground,
      headerColor: palette.background,
      footerColor: palette.background,
      siderColor: palette.background,
      headerBorderColor: palette.border,
      footerBorderColor: palette.border,
      siderBorderColor: palette.border,
      colorEmbedded: palette.muted,
    },
    DatePicker: {
      panelColor: palette.popover,
      panelTextColor: palette.foreground,
      panelBorderRadius: radius,
      panelBoxShadow: mutedShadow,
      itemBorderRadius: radiusMedium,
      itemColorIncluded: palette.muted,
      itemColorHover: palette.muted,
      itemColorActive: palette.primary,
      itemTextColor: palette.foreground,
      itemTextColorActive: palette.primaryForeground,
      itemTextColorCurrent: palette.primary,
      calendarTitleTextColor: palette.foreground,
      calendarDaysTextColor: palette.mutedForeground,
      panelHeaderDividerColor: palette.border,
      calendarDaysDividerColor: palette.border,
      calendarDividerColor: palette.border,
      panelActionDividerColor: palette.border,
    },
  }
}

/**
 * shadcn/ui 风格的浅色主题覆盖
 */
export const shadcnThemeOverrides: GlobalThemeOverrides = createShadcnThemeOverrides()

/**
 * shadcn/ui 风格的暗色主题覆盖
 */
export const shadcnDarkThemeOverrides: GlobalThemeOverrides = createShadcnThemeOverrides({ dark: true })

/**
 * shadcn/ui 主题预设，可直接传给 `useNaiveTheme` 的 `preset` 选项
 * @example
 * ```ts
 * import { shadcnPreset, useNaiveTheme } from '@oiij/naive-ui'
 *
 * const { theme, darkMode, themeOverrides } = useNaiveTheme({ preset: shadcnPreset })
 * ```
 */
export const shadcnPreset: NaiveThemePreset = {
  name: 'shadcn',
  light: shadcnThemeOverrides,
  dark: shadcnDarkThemeOverrides,
}
