// @vitest-environment happy-dom
import type { VNode } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isVNode, nextTick, Teleport } from 'vue'
import LoadingProvider from './LoadingProvider.vue'

type LoadingProviderVm = {
  show: (options?: { text?: string, duration?: number }) => { hide: () => void }
  hide: () => void
}

/**
 * 判断是否为过渡组件 vnode
 * @param node 待判断的 vnode
 * @returns 是否为 NTransition（内部 BaseTransition）
 */
function isTransitionVNode(node: unknown): boolean {
  return isVNode(node) && (node.type as { __name?: string } | undefined)?.__name === 'BaseTransition'
}

/**
 * 在 vnode 树里深度查找
 * @param node 起始 vnode
 * @param predicate 匹配条件
 * @returns 命中的 vnode
 */
function findVNode(node: unknown, predicate: (node: VNode) => boolean): VNode | undefined {
  if (!isVNode(node))
    return undefined
  if (predicate(node))
    return node
  const children = Array.isArray(node.children) ? node.children : []
  for (const child of children) {
    const found = findVNode(child, predicate)
    if (found)
      return found
  }
  return undefined
}

afterEach(() => {
  vi.useRealTimers()
})

describe('loadingProvider 过渡', () => {
  it('teleport 的直接子节点是过渡组件，而不是过渡包住 teleport', () => {
    // 默认 stub 会把 Transition / Teleport 换成替身，这里检查真实 vnode 结构
    const wrapper = mount(LoadingProvider, {
      props: { show: true },
      attachTo: document.body,
      global: { stubs: { transition: false, teleport: false } },
    })
    const root = (wrapper.vm as unknown as { $: { subTree: VNode } }).$.subTree

    const teleport = findVNode(root, node => node.type === Teleport)
    expect(teleport).toBeTruthy()

    const children = Array.isArray(teleport!.children) ? teleport!.children as VNode[] : []
    expect(isTransitionVNode(children[0])).toBe(true)

    wrapper.unmount()
  })
})

describe('loadingProvider show', () => {
  it('内部状态与父级 show 不一致时回抛 update:show', async () => {
    const wrapper = mount(LoadingProvider, { props: { show: false } })
    const vm = wrapper.vm as unknown as LoadingProviderVm

    vm.show()
    await nextTick()
    expect(wrapper.emitted('update:show')?.at(-1)).toEqual([true])

    // 父级接受变更后内部 hide 需要回抛 false
    await wrapper.setProps({ show: true })
    vm.hide()
    await nextTick()
    expect(wrapper.emitted('update:show')?.at(-1)).toEqual([false])
  })

  it('连续 show 会重置自动关闭计时，不会被前一次的定时器提前关闭', async () => {
    vi.useFakeTimers()
    // 父级认为当前处于显示态，自动关闭时才需要回抛 false
    const wrapper = mount(LoadingProvider, { props: { show: true } })
    const vm = wrapper.vm as unknown as LoadingProviderVm

    vm.show({ duration: 1000 })
    await nextTick()

    vi.advanceTimersByTime(600)
    vm.show({ duration: 1000 })
    await nextTick()
    vi.advanceTimersByTime(600)

    // 距第二次 show 只有 600ms，不应关闭
    expect(wrapper.emitted('update:show')).toBeUndefined()

    vi.advanceTimersByTime(600)
    await nextTick()

    expect(wrapper.emitted('update:show')?.at(-1)).toEqual([false])
  })

  it('外部 show 变化会清掉未触发的自动关闭定时器', async () => {
    vi.useFakeTimers()
    const wrapper = mount(LoadingProvider, { props: { show: false } })
    const vm = wrapper.vm as unknown as LoadingProviderVm

    vm.show({ duration: 1000 })
    await nextTick()

    await wrapper.setProps({ show: true })
    vi.advanceTimersByTime(2000)
    await nextTick()

    // 定时器已被清理，不会再次派发 false
    expect(wrapper.emitted('update:show')).toHaveLength(1)
  })
})
