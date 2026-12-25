import type { LiveViewer } from '../types'

/** 主播侧观众表 */
export type LiveViewerRegistry = {
  /** 加入一个观众，超出上限返回 false */
  add: (key: string) => boolean
  /** 移除观众 */
  remove: (key: string) => void
  /** 当前观众列表（加入顺序） */
  list: () => LiveViewer[]
  /** 清空观众表 */
  clear: () => void
  /** 当前人数 */
  readonly size: number
  /** 是否已达上限 */
  readonly full: boolean
}

/**
 * 创建观众表
 * 负责去重、上限判定与加入顺序，不涉及媒体与信令
 * @param limit 观众上限，传 0 表示不限；传函数可让上限随配置变化
 * @returns 观众表
 * @example
 * const registry = createViewerRegistry(6)
 * registry.add('p2') // true
 * registry.add('p2') // false，重复加入不占位
 */
export function createViewerRegistry(limit: number | (() => number)): LiveViewerRegistry {
  const viewers = new Map<string, LiveViewer>()
  const readLimit = typeof limit === 'function' ? limit : () => limit

  return {
    add(key: string): boolean {
      if (!key || viewers.has(key)) {
        return false
      }
      const max = readLimit()
      if (max > 0 && viewers.size >= max) {
        return false
      }
      viewers.set(key, { key, joinedAt: Date.now() })
      return true
    },
    remove(key: string): void {
      viewers.delete(key)
    },
    list(): LiveViewer[] {
      return [...viewers.values()]
    },
    clear(): void {
      viewers.clear()
    },
    get size(): number {
      return viewers.size
    },
    get full(): boolean {
      const max = readLimit()
      return max > 0 && viewers.size >= max
    },
  }
}
