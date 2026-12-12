/** 复选框尺寸：盒子 18 / 22 / 28 px */
export type GlassCheckboxSize = 'sm' | 'md' | 'lg'

/**
 * 复选框外形：`rounded` 为 30% 圆角，`circle` 为正圆。
 *
 * @example
 * ```vue
 * <GlassCheckbox shape="circle" />
 * ```
 */
export type GlassCheckboxShape = 'rounded' | 'circle'

/**
 * 局部明暗覆盖，不传时跟随页面（`class="dark"` / `class="light"`）、最近的 `data-theme` 或系统偏好。
 *
 * @example
 * ```vue
 * <GlassCheckbox theme="dark" />
 * ```
 */
export type GlassCheckboxTheme = 'light' | 'dark'
