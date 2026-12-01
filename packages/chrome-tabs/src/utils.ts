import type { VNodeChild } from 'vue'
import type { TabItemKey, TabsOption } from './types'

export function resolveActiveIndex(options: TabsOption[] | undefined, value: TabItemKey | null | undefined): number {
  if (value === undefined || value === null || !options?.length)
    return -1
  return options.findIndex(item => item.key === value)
}

export function resolveBoolean(
  input: boolean | ((key: TabItemKey, index: number) => boolean) | undefined,
  key: TabItemKey,
  index: number,
): boolean {
  return typeof input === 'function' ? input(key, index) : Boolean(input)
}

export function resolveContent(
  input: VNodeChild | ((key: TabItemKey, index: number) => VNodeChild) | undefined,
  key: TabItemKey,
  index: number,
): VNodeChild {
  return typeof input === 'function' ? input(key, index) : input
}

export function resolveShowLine(activeIndex: number, index: number): boolean {
  return activeIndex >= 0 && index !== activeIndex && index !== activeIndex - 1
}

export function resolveFirstEnabledIndex(options: TabsOption[] | undefined): number {
  if (!options?.length)
    return -1
  return options.findIndex((item, index) => !resolveBoolean(item.disabled, item.key, index))
}

export function resolveLastEnabledIndex(options: TabsOption[] | undefined): number {
  if (!options?.length)
    return -1
  for (let index = options.length - 1; index >= 0; index--) {
    const option = options[index]
    if (option && !resolveBoolean(option.disabled, option.key, index))
      return index
  }
  return -1
}

export function resolveNextEnabledIndex(options: TabsOption[], from: number, step: 1 | -1): number {
  const { length } = options
  if (!length)
    return -1
  let index = from
  for (let count = 0; count < length; count++) {
    index = (index + step + length) % length
    const option = options[index]
    if (option && !resolveBoolean(option.disabled, option.key, index))
      return index
  }
  return -1
}
