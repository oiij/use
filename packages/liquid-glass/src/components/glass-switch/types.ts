/** 开关尺寸：轨道 22 / 28 / 36 px 高 */
export type GlassSwitchSize = 'sm' | 'md' | 'lg'

/**
 * 标签相对开关的位置。
 *
 * @example
 * ```vue
 * <GlassSwitch label="通知" label-side="left" />
 * ```
 */
export type GlassSwitchLabelSide = 'left' | 'right'

/**
 * 局部明暗覆盖，不传时跟随页面（`class="dark"` / `class="light"`）、最近的 `data-theme` 或系统偏好。
 *
 * @example
 * ```vue
 * <GlassSwitch theme="dark" />
 * ```
 */
export type GlassSwitchTheme = 'light' | 'dark'
