import type { MaybeRefOrGetter } from 'vue'
import type { DataObject } from '../../composables/use-data-request'
import type { PresetFormOptionItem, PresetFormOptions } from './index'
import { computed, toValue } from 'vue'

type IndexedOption<V extends DataObject> = {
  option: PresetFormOptionItem<V>
  index: number
}

/**
 * 预设表单选项
 * 过滤隐藏项并生成渲染所需的属性
 * @template V 表单值类型
 * @param options 表单选项，支持响应式
 * @returns renderProps 表单项渲染属性
 * @example
 * ```ts
 * const { renderProps } = usePresetFormOptions(() => props.options)
 * ```
 */
export function usePresetFormOptions<V extends DataObject = DataObject>(options: MaybeRefOrGetter<PresetFormOptions<V> | undefined>) {
  const visibleOptions = computed(() => {
    const visible: IndexedOption<V>[] = []

    for (const [index, option] of (toValue(options) ?? []).entries()) {
      if (toValue(option.hidden))
        continue
      visible.push({ option, index })
    }

    return visible
  })

  function createOptionRenderProps({ option, index }: IndexedOption<V>) {
    const { key, label, required, span, rule, itemProps, render, type, emptyValue, clearValue: _clearValue, ...inputOption } = option
    const { offset, suffix, ...extraItemProps } = itemProps ?? {}

    const normalizedKey = typeof key === 'string' || typeof key === 'number' ? String(key) : undefined

    return {
      key: normalizedKey,
      type,
      emptyValue,
      label: toValue(label),
      span: toValue(span) ?? itemProps?.span,
      rule,
      offset,
      suffix,
      itemProps: extraItemProps,
      render,
      inputOption,
      rawKey: key,
      optionIndex: index,
      required: toValue(required),
    }
  }

  const renderProps = computed(() => visibleOptions.value.map(createOptionRenderProps))

  return { renderProps }
}
