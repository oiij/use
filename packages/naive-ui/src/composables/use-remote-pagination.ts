import type { PaginationProps } from 'naive-ui'
import type { ComputedRef, MaybeRefOrGetter } from 'vue'
import type { DataObject, DataRequestFields, UseDataRequestReturns } from './use-data-request'
import { computed, toValue } from 'vue'

/**
 * 创建远程分页的交互处理器与绑定属性
 * 统一处理「切换每页数量回到第一页」以及用户分页配置优先于内部默认值
 * @template P 请求参数类型
 * @template D 响应数据类型
 * @template R 列表项类型
 * @param request useDataRequest 返回对象
 * @param fields 分页字段配置
 * @param pagination 用户分页配置，传 boolean / false / undefined 时使用内部默认值
 * @returns handlers 分页事件处理器，bindings 可直接 v-bind 到 NPagination
 * @example
 * ```ts
 * const { handlers, bindings } = useRemotePagination(request, fields, () => props.pagination)
 * // 模板：<NPagination v-bind="bindings" @update:page="handlers.onUpdatePage" />
 * ```
 */
export function useRemotePagination<P extends DataObject, D extends DataObject, R extends DataObject>(
  request: UseDataRequestReturns<P, D, R>,
  fields: Pick<Required<DataRequestFields>, 'page' | 'pageSize'>,
  pagination?: MaybeRefOrGetter<PaginationProps | boolean | undefined>,
): {
  handlers: {
    onUpdatePage: (page: number) => void
    onUpdatePageSize: (pageSize: number) => void
  }
  bindings: ComputedRef<PaginationProps>
} {
  const handlers = {
    /**
     * 切换页码
     * @param page 目标页码
     * @example
     * ```ts
     * handlers.onUpdatePage(2)
     * ```
     */
    onUpdatePage: (page: number): void => {
      request.runParams({ [fields.page]: page } as P)
    },
    /**
     * 切换每页数量，同时回到第一页
     * @param pageSize 目标每页数量
     * @example
     * ```ts
     * handlers.onUpdatePageSize(20)
     * ```
     */
    onUpdatePageSize: (pageSize: number): void => {
      request.runParams({ [fields.page]: 1, [fields.pageSize]: pageSize } as P)
    },
  }

  const bindings = computed<PaginationProps>(() => {
    const config = toValue(pagination)
    const base = request.paginationProps.value
    if (!config || typeof config !== 'object')
      return base
    // page / pageSize / itemCount 由 request 内部状态托管：用户从 pagination 里传进来只会改到展示层，
    // 与真实请求参数脱节（分页器显示每页 20 条、请求仍按 10 条取数，翻页会重复或漏行），这里直接丢弃
    // 初始每页数量 / 页码请用 useDataRequest 的 defaultParams
    const { page: _page, pageSize: _pageSize, itemCount: _itemCount, ...rest } = config
    return { ...base, ...rest }
  })

  return { handlers, bindings }
}
