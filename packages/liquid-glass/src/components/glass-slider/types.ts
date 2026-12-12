/** 滑杆尺寸：轨道 8 / 12 / 18 / 26 px 高 */
export type GlassSliderSize = 'sm' | 'md' | 'lg' | 'xl'

/**
 * 局部明暗覆盖，不传时跟随页面（`class="dark"` / `class="light"`）、最近的 `data-theme` 或系统偏好。
 *
 * @example
 * ```vue
 * <GlassSlider theme="dark" />
 * ```
 */
export type GlassSliderTheme = 'light' | 'dark'
