import type { CSSProperties, VNodeChild } from 'vue'

declare module '@vue/reactivity' {
  // eslint-disable-next-line ts/consistent-type-definitions -- 模块增强必须使用 interface 才能合并声明
  interface RefUnwrapBailTypes {
    /**
     * VNodeChild 含递归数组类型，ref 深解包时会触发 TS2589（类型实例化过深）
     * 这里将其加入解包豁免，避免 `ref<TabsOption[]>(...).value.find(...)` 报错
     */
    chromeTabsVNodeChild: VNodeChild
  }
}

/**
 * 标签页键
 *
 * 作为标签页的唯一标识，支持字符串或数字
 *
 * @example
 * const key: TabItemKey = 'home'
 */
export type TabItemKey = string | number

/**
 * 标签页主题
 *
 * @example
 * const theme: TabsTheme = 'dark'
 */
export type TabsTheme = 'light' | 'dark'

/**
 * 标签页颜色配置
 *
 * @example
 * const colors: TabsColors = {
 *   background: '#F1F1F1',
 *   active: '#FFFFFF',
 *   primary: 'rgba(0, 0, 0, 0.1)',
 *   text: '#252525',
 * }
 */
export type TabsColors = {
  /**
   * 标签栏背景色
   */
  background?: string
  /**
   * 激活标签的背景色
   */
  active?: string
  /**
   * 悬浮态、分隔线与关闭按钮的悬浮背景色
   */
  primary?: string
  /**
   * 文字颜色
   */
  text?: string
}

/**
 * 标签页选项
 *
 * @example
 * const option: TabsOption = {
 *   key: 'home',
 *   label: '首页',
 *   closable: true,
 * }
 */
export type TabsOption = {
  /**
   * 标签页键
   */
  key: TabItemKey
  /**
   * 标签页标题，支持静态内容或渲染函数
   */
  label: VNodeChild | ((key: TabItemKey, index: number) => VNodeChild)
  /**
   * 标签页图标，支持静态内容或渲染函数
   */
  icon?: VNodeChild | ((key: TabItemKey, index: number) => VNodeChild)
  /**
   * 是否可关闭
   * @default false
   */
  closable?: boolean | ((key: TabItemKey, index: number) => boolean)
  /**
   * 是否禁用
   * @default false
   */
  disabled?: boolean | ((key: TabItemKey, index: number) => boolean)
  /**
   * 是否加载中
   * @default false
   */
  loading?: boolean | ((key: TabItemKey, index: number) => boolean)
  /**
   * 加载图标，未提供时使用内置图标
   */
  loadingIcon?: VNodeChild | ((key: TabItemKey, index: number) => VNodeChild)
  /**
   * 点击标签页时的回调
   */
  onClick?: (key: TabItemKey, index: number, ev: MouseEvent) => void
  /**
   * 右键标签页时的回调
   */
  onContextMenu?: (key: TabItemKey, index: number, ev: MouseEvent) => void
  /**
   * 关闭标签页时的回调
   */
  onClose?: (key: TabItemKey, index: number, ev: Event) => void
  /**
   * 标签页根节点类名
   */
  class?: string
  /**
   * 标签页根节点样式
   */
  style?: CSSProperties | string
}

/**
 * ChromeTabs 组件属性
 *
 * @example
 * const props: TabsProps = {
 *   value: 'home',
 *   options: [
 *     { key: 'home', label: '首页' },
 *     { key: 'docs', label: '文档' },
 *   ],
 *   theme: 'light',
 *   addable: true,
 * }
 */
export type TabsProps = {
  /**
   * 当前激活的标签页键，支持 v-model:value
   */
  value?: TabItemKey | null
  /**
   * 标签页选项
   * @default []
   */
  options?: TabsOption[]
  /**
   * 浅色主题颜色配置
   */
  colors?: TabsColors
  /**
   * 深色主题颜色配置，未提供时使用内置深色调色板
   */
  darkColors?: TabsColors
  /**
   * 主题
   * @default 'light'
   */
  theme?: TabsTheme
  /**
   * 是否显示下拉按钮，点击时触发 dropdown 事件
   * @default false
   */
  dropdown?: boolean
  /**
   * 下拉按钮的无障碍标签
   * @default 'Show all tabs'
   */
  dropdownAriaLabel?: string
  /**
   * 是否显示添加按钮，点击时触发 add 事件
   * @default false
   */
  addable?: boolean
  /**
   * 添加按钮的无障碍标签
   * @default 'Add tab'
   */
  addAriaLabel?: string
  /**
   * 外部指定的加载中标签页键，与选项内的 loading 为“或”关系
   */
  loadingValue?: TabItemKey
  /**
   * 图标尺寸（px）
   * @default 20
   */
  iconSize?: number
  /**
   * 滚动内容区域类名
   */
  contentClass?: string
  /**
   * 滚动内容区域样式
   */
  contentStyle?: CSSProperties | string
}

/**
 * ChromeTabs 组件事件
 *
 * @example
 * const onClose: TabsEmits = (e, key, index, ev) => {
 *   console.log(e, key, index, ev)
 * }
 */
export type TabsEmits = {
  /**
   * 激活标签变化时触发
   */
  (e: 'update:value', value: TabItemKey | null): void
  /**
   * 点击标签页时触发
   */
  (e: 'click', key: TabItemKey, index: number, ev: MouseEvent): void
  /**
   * 右键标签页时触发
   */
  (e: 'contextmenu', key: TabItemKey, index: number, ev: MouseEvent): void
  /**
   * 关闭标签页时触发
   */
  (e: 'close', key: TabItemKey, index: number, ev: Event): void
  /**
   * 点击添加按钮时触发
   */
  (e: 'add'): void
  /**
   * 点击下拉按钮时触发
   */
  (e: 'dropdown', ev: MouseEvent): void
}

/**
 * ChromeTabItem 组件属性（低级组件，通常由 ChromeTabs 内部使用）
 *
 * @example
 * const props: ChromeTabItemProps = {
 *   option: { key: 'home', label: '首页' },
 *   itemKey: 'home',
 *   itemIndex: 0,
 *   active: true,
 *   showLine: false,
 *   loading: false,
 *   focusable: true,
 * }
 */
export type ChromeTabItemProps = {
  /**
   * 标签页选项
   */
  option: TabsOption
  /**
   * 标签页键
   */
  itemKey: TabItemKey
  /**
   * 标签页索引
   */
  itemIndex: number
  /**
   * 是否为当前激活项
   */
  active: boolean
  /**
   * 是否展示右侧分隔线
   */
  showLine: boolean
  /**
   * 是否处于加载态
   */
  loading: boolean
  /**
   * 是否可通过 Tab 键聚焦
   */
  focusable: boolean
  /**
   * 图标尺寸（px）
   * @default 20
   */
  iconSize?: number
}

/**
 * ChromeTabItem 组件事件
 */
export type ChromeTabItemEmits = {
  /**
   * 点击标签页时触发
   */
  (e: 'select', ev: MouseEvent): void
  /**
   * 右键标签页时触发
   */
  (e: 'contextmenu', ev: MouseEvent): void
  /**
   * 关闭标签页时触发
   */
  (e: 'close', ev: MouseEvent): void
}
