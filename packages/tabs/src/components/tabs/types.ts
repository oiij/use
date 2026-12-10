import type { VNodeChild } from 'vue'

/**
 * 单个标签项配置
 *
 * @example
 * ```ts
 * const option: TabsOption = {
 *   key: 'overview',
 *   label: '概览',
 *   icon: 'i-simple-icons-vuedotjs',
 *   closable: true,
 * }
 * ```
 */
export type TabsOption = {
  /** 唯一标识，用于 `v-model:value` 与选中判断 */
  key: string
  /** 标签展示内容，支持字符串或任意 VNode 内容 */
  label: string | VNodeChild
  /**
   * 标签图标
   *
   * 传入字符串时按 CSS class 渲染（适合 UnoCSS 图标类），
   * 也可以传入 VNode。
   */
  icon?: string | VNodeChild
  /**
   * 是否展示关闭按钮
   *
   * 传入函数时接收当前 option，返回是否展示。
   */
  closable?: boolean | ((option: TabsOption) => boolean)
  /**
   * 是否禁用该标签
   *
   * 传入函数时接收当前 option，返回是否禁用。
   */
  disabled?: boolean | ((option: TabsOption) => boolean)
  /**
   * 透传到标签根元素的原生属性与事件监听
   *
   * 例如 `onClick`、`onMouseenter`、`title` 等。
   * 在 `onClick` 中调用 `event.preventDefault()` 可阻止选中。
   */
  props?: Record<string, unknown>
  /**
   * 是否处于加载状态
   *
   * 加载中显示 spinner 并阻止选中。
   * 传入函数时接收当前 option，返回是否加载中。
   */
  loading?: boolean | ((option: TabsOption) => boolean)
}

/**
 * 标签样式变体
 *
 * - `pill`：胶囊背景 + 滑动指示器（默认）
 * - `underline`：底部下划线指示器
 * - `segment`：无间隙分段控件
 * - `chrome`：类似 Chrome 标签栏的凸型标签，使用 SVG 绘制
 *
 * @example
 * ```ts
 * const variant: TabsVariant = 'underline'
 * ```
 */
export type TabsVariant = 'pill' | 'underline' | 'segment' | 'chrome'

/**
 * 图标显示模式
 *
 * - `always`：所有标签始终显示图标
 * - `selected`：仅选中标签显示图标，切换时带弹簧动画
 *
 * @example
 * ```ts
 * const icons: TabsIconMode = 'selected'
 * ```
 */
export type TabsIconMode = 'always' | 'selected'

/**
 * TabsTrigger 组件属性
 *
 * `TabsTrigger` 由 `Tabs` 内部渲染，需要处于 `Tabs` 子树中。
 *
 * @example
 * ```vue
 * <TabsTrigger
 *   :option="{ key: 'overview', label: '概览' }"
 *   :index="0"
 * />
 * ```
 */
export type TabsTriggerProps = {
  /** 标签项配置 */
  option: TabsOption
  /** 在当前标签列表中的索引，用于键盘导航 */
  index: number
}

/**
 * TabsTriggerIcon 组件属性
 *
 * @example
 * ```vue
 * <TabsTriggerIcon icon="i-simple-icons-vuedotjs" />
 * <TabsTriggerIcon :icon="MyIcon" />
 * ```
 */
export type TabsTriggerIconProps = {
  /**
   * 图标
   *
   * 传入字符串时按 CSS class 渲染，也可以传入 VNode。
   */
  icon?: string | VNodeChild
  /** 所在标签是否处于选中状态 */
  active?: boolean
}

/**
 * 主题模式
 *
 * - `light`：始终使用亮色主题
 * - `dark`：始终使用暗色主题
 * - `auto`：跟随页面暗色模式，未检测到页面主题时回退到系统偏好
 *
 * @example
 * ```ts
 * const mode: TabsThemeMode = 'auto'
 * ```
 */
export type TabsThemeMode = 'light' | 'dark' | 'auto'

/**
 * 自定义主题
 *
 * 未提供的字段会回退到 `mode` 对应模式的默认色值。
 * 直接传入该对象时，`mode` 默认为 `auto`。
 *
 * @example
 * ```ts
 * const theme: TabsTheme = {
 *   mode: 'dark',
 *   background: '#1f2937',
 *   activeBackground: '#374151',
 *   activeForeground: '#f9fafb',
 * }
 * ```
 */
export type TabsTheme = {
  /** 自定义主题的基准模式，默认 `auto` */
  mode?: TabsThemeMode
  /** 标签栏背景 */
  background?: string
  /** 未选中项文字颜色 */
  foreground?: string
  /** 选中项背景（滑动指示器） */
  activeBackground?: string
  /** 选中项文字颜色 */
  activeForeground?: string
  /** 标签栏边框颜色 */
  border?: string
  /** 未选中项悬停背景 */
  hoverBackground?: string
  /** 关闭按钮颜色 */
  closeColor?: string
  /** 选中指示器阴影 */
  shadow?: string
}

/**
 * Tabs 组件属性
 *
 * @example
 * ```vue
 * <Tabs
 *   v-model:value="value"
 *   :options="options"
 *   theme="auto"
 * />
 * ```
 */
export type TabsProps = {
  /** 标签项列表 */
  options: TabsOption[]
  /**
   * 主题模式或自定义主题
   *
   * @default 'auto'
   */
  theme?: TabsThemeMode | TabsTheme
  /**
   * 标签样式变体
   *
   * @default 'pill'
   */
  variant?: TabsVariant
  /**
   * 图标显示模式
   *
   * @default 'selected'
   */
  icons?: TabsIconMode
  /** 当前选中项的 key */
  value?: string
  /**
   * 关闭前的拦截钩子
   *
   * 返回 `false` 时阻止本次 `close` 事件。
   */
  beforeClose?: (key: string, option: TabsOption) => boolean | void
}

/**
 * Tabs 组件事件
 *
 * @example
 * ```vue
 * <Tabs
 *   v-model:value="value"
 *   :options="options"
 *   @close="handleClose"
 * />
 * ```
 */
export type TabsEmits = {
  /** 选中项变化，配合 `v-model:value` 使用 */
  (e: 'update:value', value: string): void
  /**
   * 点击可关闭项的关闭按钮
   *
   * 组件不会自行修改 `options`，需要调用方移除对应项。
   * 通过 `beforeClose` 返回 `false` 可拦截本次事件。
   */
  (e: 'close', key: string, option: TabsOption): void
}
