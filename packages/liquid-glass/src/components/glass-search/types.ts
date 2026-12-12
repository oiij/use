import type { Component } from 'vue'

/**
 * 一条搜索结果。`value` 在所属层内唯一，`label` 既展示也用于匹配。
 *
 * @example
 * ```ts
 * const items: GlassSearchItem[] = [
 *   { value: 'notes', label: '备忘', description: '文档' },
 *   { value: 'prayer', label: '祷告时间', keywords: ['salah', 'adhan'] },
 * ]
 * ```
 */
export type GlassSearchItem = {
  /** 层内唯一值，选中时随 `action` 原样回传 */
  value: string
  /** 主文案，输入时与它比对（忽略大小写与变音） */
  label: string
  /** 主文案下方的次级说明 */
  description?: string
  /** 图标，不传时用所属层的 `icon` */
  icon?: Component
  /** 额外的匹配词 */
  keywords?: string[]
  /** 禁用：不会被高亮或选中 */
  disabled?: boolean
}

/**
 * 一层可搜索的内容（应用、文件、联系人……）。
 *
 * `items` 是已经拿到的结果，输入时按相关度排序；`search` 是需要等待的来源，输入变化时中止上一次请求，
 * 结果到达后并入列表（只排序，不再过滤）。
 *
 * @example
 * ```ts
 * const layers: GlassSearchLayer[] = [
 *   { value: 'apps', label: '应用', icon: LayoutGrid, items: apps },
 *   {
 *     value: 'files',
 *     label: '文件',
 *     icon: Folder,
 *     search: async (query, signal) => {
 *       const response = await fetch(`/api/files?q=${encodeURIComponent(query)}`, { signal })
 *       return response.json()
 *     },
 *   },
 * ]
 * ```
 */
export type GlassSearchLayer = {
  /** 层的唯一值 */
  value: string
  /** 层的名称：液滴与标签的无障碍名称，以及标签上的文字 */
  label: string
  /** 层的图标，也用作该层结果的默认图标 */
  icon: Component
  /** 已经拿到的结果 */
  items?: GlassSearchItem[]
  /** 需要等待的来源：输入内容与中止信号，返回结果数组 */
  search?: (query: string, signal: AbortSignal) => Promise<GlassSearchItem[]>
}
