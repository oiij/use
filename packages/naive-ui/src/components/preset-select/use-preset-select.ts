import type { SelectGroupOption, SelectInst, SelectOption } from 'naive-ui'
import type { ShallowRef } from 'vue'
import type { DataObject } from '../../composables/use-data-request'
import type { PresetSelectEmits, PresetSelectFields, PresetSelectProps, PresetSelectValue } from './index'
import { useDebounceFn } from '@vueuse/core'
import { computed, onMounted, ref, shallowReactive, toRaw, watch } from 'vue'
import { useRemotePagination } from '../../composables/use-remote-pagination'
import { useRemoteRequest } from '../../composables/use-remote-request'
import { createExpose } from '../_utils/expose'
import { mergeFields } from '../_utils/fields'

/**
 * PresetSelect 的选择器逻辑
 * 负责字段配置、远程选项、已选项缓存、搜索防抖、分页与事件派发
 * @template V 值类型
 * @template P 请求参数类型
 * @template D 响应数据类型
 * @template R 列表项类型
 * @param props 组件属性
 * @param emit 组件事件
 * @param selectInstRef 选择器实例引用
 * @returns 选择器状态、事件处理器与暴露对象
 * @example
 * ```ts
 * const { fields, options, expose, slotProps } = usePresetSelect(props, emit, selectInstRef)
 * defineExpose(expose)
 * ```
 */
export function usePresetSelect<V extends PresetSelectValue, P extends DataObject, D extends DataObject, R extends DataObject>(
  props: PresetSelectProps<V, P, D, R>,
  emit: PresetSelectEmits<V, P, D, R>,
  selectInstRef: Readonly<ShallowRef<SelectInst | null>>,
) {
  const fields = mergeFields<Required<PresetSelectFields>>({
    page: 'page',
    pageSize: 'pageSize',
    search: 'search',
    list: 'list',
    count: 'count',
    label: 'label',
    value: 'value',
    children: 'children',
  }, props.fields)

  const request = useRemoteRequest<P, D, R>(props.api, {
    defaultParams: {
      [fields.search]: null,
      ...props.defaultParams,
    } as P,
    manual: props.manual ?? true,
    fields,
    requestOptions: props.requestOptions,
    requestPlugins: props.requestPlugins,
    cache: props.cache,
  }, emit)

  // 已选项缓存：跨页/搜索后仍能还原 label 与原始行
  // 只记录被选中的行，并限制容量，避免长时间翻页/搜索后无限增长
  const SELECTED_CACHE_MAX = 200
  const selectedCache = shallowReactive(new Map<string | number, R>())

  /**
   * 把行格式化为 Naive UI 标准 SelectOption（`label` / `value` / `children`）
   * 统一在这里做字段映射，不要依赖 NSelect 的 labelField / valueField：
   * 否则 `optionFormat` 返回标准键时会与自定义字段名冲突，
   * 导致所有选项的 value 都是 undefined（表现为整列同时高亮 / 无文字）。
   */
  function formatRow(row: R): SelectOption | SelectGroupOption | null {
    if (typeof props.optionFormat === 'function')
      return props.optionFormat(row) || null
    const option = {
      label: row?.[fields.label],
      value: row?.[fields.value],
    } as SelectOption
    const children = row?.[fields.children]
    if (children !== undefined)
      (option as SelectOption & { children?: unknown }).children = children
    return option
  }

  /**
   * 写入已选项缓存
   * 命中已有 key 时先删后插，保持 Map 的访问顺序用于超限淘汰
   * @param row 被选中的行
   */
  function cacheRow(row: R | undefined | null): void {
    const key = row?.[fields.value] as string | number | undefined
    if (key === undefined || key === null)
      return
    if (selectedCache.has(key))
      selectedCache.delete(key)
    selectedCache.set(key, row as R)
    if (selectedCache.size > SELECTED_CACHE_MAX) {
      const oldest = selectedCache.keys().next().value
      if (oldest !== undefined)
        selectedCache.delete(oldest)
    }
  }

  /** 只刷新已缓存条目的数据，不为未选中的行占用内存 */
  function refreshCachedRows(rows: R[]) {
    for (const row of rows) {
      const key = row?.[fields.value] as string | number | undefined
      if (key === undefined || key === null)
        continue
      if (selectedCache.has(key))
        selectedCache.set(key, row)
    }
  }

  watch(request.list, rows => refreshCachedRows(rows), { immediate: true })

  const options = computed<(SelectOption | SelectGroupOption)[]>(() => {
    return request.list.value
      .map(formatRow)
      .filter((item): item is SelectOption | SelectGroupOption => !!item)
  })

  function fallbackOption(val: string | number): SelectOption {
    const cached = selectedCache.get(val)
    if (cached) {
      const option = formatRow(cached)
      if (option)
        return option as SelectOption
    }
    return typeof props.fallbackLabel === 'function'
      ? props.fallbackLabel(val)
      : {
          label: props.fallbackLabel ?? `${val}`,
          value: val,
        }
  }

  const searchValue = ref('')
  const debounceSearch = useDebounceFn(() => {
    request.runParams({
      [fields.page]: 1,
      [fields.search]: searchValue.value,
    } as P)
  }, typeof props.debounce === 'number' ? props.debounce : 500)

  function onSearch(val: string) {
    emit('search', val)
    searchValue.value = val
    if (props.debounce ?? true) {
      debounceSearch()
    }
    else {
      request.runParams({
        [fields.page]: 1,
        [fields.search]: val,
      } as P)
    }
  }

  function createInitialQuery(): P {
    return {
      [fields.page]: 1,
      [fields.pageSize]: request.pagination.value.pageSize,
      [fields.search]: null,
      ...props.defaultParams,
    } as P
  }

  function forgetSelected(keys: (string | number)[]) {
    for (const key of keys)
      selectedCache.delete(key)
  }

  onMounted(() => {
    if (props.prefetch)
      void request.warmCache(createInitialQuery())
  })

  function onUpdateShow(show: boolean) {
    emit('update:show', show)
    if (show && !request.data.value && (props.manual ?? true))
      request.runParams(createInitialQuery())
  }

  function onUpdateValue(val: V | null, option: SelectOption | SelectOption[] | null) {
    // 先查已选缓存，再回落到当前页列表，保证跨页选中的行也能拿到原始数据
    const pickRow = (key: string | number) => selectedCache.get(key) ?? request.list.value.find(row => row?.[fields.value] === key)
    const raw = Array.isArray(val)
      ? val.map(pickRow).filter((row): row is R => !!row)
      : val === null || val === undefined
        ? null
        : pickRow(val) ?? null

    // 只在真正选中时写入缓存，未选中的行不再占用内存
    if (Array.isArray(raw))
      raw.forEach(row => cacheRow(row))
    else
      cacheRow(raw)

    emit(
      'update:value',
      val,
      option,
      Array.isArray(raw) ? raw.map(item => toRaw(item)) : toRaw(raw),
    )
    emit(
      'updateValue',
      val,
      option,
      Array.isArray(raw) ? raw.map(item => toRaw(item)) : toRaw(raw),
    )
  }

  const pagination = useRemotePagination<P, D, R>(request, fields, () => props.pagination)
  const paginationHandlers = {
    onUpdatePage: (page: number) => {
      emit('update:page', page)
      pagination.handlers.onUpdatePage(page)
    },
    onUpdatePageSize: (pageSize: number) => {
      emit('update:pageSize', pageSize)
      pagination.handlers.onUpdatePageSize(pageSize)
    },
  }

  const { expose, slotProps } = createExpose({
    ...request,
    selectInst: selectInstRef,
    forgetSelected,
  })

  return {
    ...request,
    fields,
    options,
    fallbackOption,
    handlers: {
      onSearch,
      onUpdateShow,
      onUpdateValue,
    },
    paginationBindings: pagination.bindings,
    paginationHandlers,
    expose,
    slotProps,
  }
}
