// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import GlassSlideToConfirm from './GlassSlideToConfirm.vue'

/**
 * 这个组件在 `onMounted` 里拿 2D 画布、量尺寸、挂观察器。环境里没有 WebGL2，引擎就是 `null`，
 * 拇指停在兜底的白圆盘上——这里只验结构与键位，玻璃那部分由浏览器走查覆盖。
 */
function stubEnv() {
  const ctx = {
    canvas: { width: 0, height: 0 },
    clearRect() {},
    save() {},
    restore() {},
  }
  // 只给 2D：`webgl2` 必须返回 null，否则引擎会拿着 2D 上下文去编译着色器
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((id: string) => (id === '2d' ? ctx : null)) as never)
  if (!globalThis.IntersectionObserver) {
    vi.stubGlobal('IntersectionObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() { return [] }
    })
  }
  if (!globalThis.ResizeObserver) {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    })
  }
}

function mountSlide(props: Record<string, unknown> = {}, slots: Record<string, string> = {}) {
  return mount(GlassSlideToConfirm, {
    props: { label: '滑动以发送 ¥240', action: () => {}, ...props },
    slots,
    attachTo: document.body,
  })
}

const rootOf = (wrapper: ReturnType<typeof mountSlide>) => wrapper.find('.lg-slide')

beforeEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  stubEnv()
})

describe('glassSlideToConfirm', () => {
  it('根元素就是滑块：名字、范围、初始值与状态都在', () => {
    const wrapper = mountSlide()
    const root = rootOf(wrapper)
    expect(root.attributes('role')).toBe('slider')
    expect(root.attributes('aria-label')).toBe('滑动以发送 ¥240')
    expect(root.attributes('aria-valuemin')).toBe('0')
    expect(root.attributes('aria-valuemax')).toBe('100')
    expect(root.attributes('aria-valuenow')).toBe('0')
    expect(root.attributes('data-state')).toBe('idle')
    expect(root.attributes('data-glass-host')).toBeDefined()
    // 这一帧的位置另有去处，不和「送到的值」混用一个属性
    expect(root.attributes('data-glass-value')).toBe('0')
    wrapper.unmount()
  })

  it('指令写在轨道里，微光时再加一份点亮的与一份填充上的', () => {
    const wrapper = mountSlide()
    expect(wrapper.findAll('.lg-slide__lit').length).toBe(1)
    expect(wrapper.findAll('.lg-slide__band').length).toBe(1)
    expect(wrapper.findAll('.lg-slide__copy').length).toBe(1)
    expect(wrapper.find('.lg-slide__band').text()).toBe('滑动以发送 ¥240')
    wrapper.unmount()
  })

  it('shimmer 关掉只有一份标签，也没有光带', () => {
    const wrapper = mountSlide({ shimmer: false })
    expect(wrapper.findAll('.lg-slide__band').length).toBe(0)
    expect(wrapper.findAll('.lg-slide__lit').length).toBe(0)
    expect(wrapper.find('.lg-slide__label').text()).toBe('滑动以发送 ¥240')
    wrapper.unmount()
  })

  it('尺寸类跟着 size 走，默认 md', () => {
    expect(rootOf(mountSlide()).classes()).toContain('lg-slide--md')
    for (const size of ['sm', 'md', 'lg', 'xl'] as const) {
      const wrapper = mountSlide({ size })
      expect(rootOf(wrapper).classes()).toContain(`lg-slide--${size}`)
      wrapper.unmount()
    }
  })

  it('fill 关掉时拇指走空轨道那套（图标换成白/深两色）', () => {
    const bare = mountSlide({ fill: false })
    expect(bare.find('.lg-slide__thumb').classes()).toContain('lg-slide__thumb--bare')
    bare.unmount()
    const filled = mountSlide()
    expect(filled.find('.lg-slide__thumb').classes()).toContain('lg-slide__thumb--fill')
    filled.unmount()
  })

  it('自定义图标：对勾描边比默认箭头粗（它俩是原地交换，不弯折）', () => {
    const plain = mountSlide()
    expect(plain.find('.lg-slide__check svg').attributes('stroke-width')).toBe('2.25')
    plain.unmount()
    const custom = mountSlide({}, { icon: '<span class="my-mark">★</span>' })
    expect(custom.find('.lg-slide__glyph .my-mark').exists()).toBe(true)
    expect(custom.find('.lg-slide__check svg').attributes('stroke-width')).toBe('2.5')
    custom.unmount()
  })

  it('键盘：方向键一步 10%，PageUp 20%，End 直接送到 100', async () => {
    const wrapper = mountSlide()
    const root = rootOf(wrapper)
    await root.trigger('keydown', { key: 'ArrowRight' })
    expect(root.attributes('aria-valuenow')).toBe('10')
    await root.trigger('keydown', { key: 'PageUp' })
    expect(root.attributes('aria-valuenow')).toBe('30')
    await root.trigger('keydown', { key: 'Home' })
    expect(root.attributes('aria-valuenow')).toBe('0')
    await root.trigger('keydown', { key: 'End' })
    expect(root.attributes('aria-valuenow')).toBe('100')
    wrapper.unmount()
  })

  it('disabled 时不吃键盘，也不把 aria 写成可用', async () => {
    const wrapper = mountSlide({ disabled: true })
    const root = rootOf(wrapper)
    expect(root.attributes('tabindex')).toBe('-1')
    expect(root.attributes('aria-disabled')).toBe('true')
    await root.trigger('keydown', { key: 'End' })
    expect(root.attributes('aria-valuenow')).toBe('0')
    expect(root.attributes('data-state')).toBe('idle')
    wrapper.unmount()
  })

  it('动作 reject：回到空闲、换成 errorLabel、抛 error 事件', async () => {
    const wrapper = mountSlide({
      action: () => Promise.reject(new Error('余额不足')),
      errorLabel: '支付失败，再滑一次',
    })
    await rootOf(wrapper).trigger('keydown', { key: 'End' })
    // 拇指落到末端要一两帧，`run()` 才被唤醒
    await vi.waitFor(() => expect(wrapper.emitted('error')).toBeTruthy(), { timeout: 2000 })
    expect(String(wrapper.emitted('error')![0]![0])).toContain('余额不足')
    await vi.waitFor(() => expect(rootOf(wrapper).attributes('data-state')).toBe('idle'), { timeout: 2000 })
    expect(wrapper.find('.lg-slide__label').text()).toContain('支付失败，再滑一次')
    expect(rootOf(wrapper).attributes('aria-valuenow')).toBe('0')
    wrapper.unmount()
  })

  it('动作成功：状态走过 pending，成功文案进 status 播报区', async () => {
    const wrapper = mountSlide({ action: () => new Promise(resolve => setTimeout(resolve, 20)), pendingLabel: '发送中', successLabel: '已发送' })
    await rootOf(wrapper).trigger('keydown', { key: 'End' })
    await vi.waitFor(() => expect(rootOf(wrapper).attributes('data-state')).toBe('success'), { timeout: 2000 })
    expect(wrapper.find('[role="status"]').text()).toContain('已发送')
    // 成功态保留焦点，是只读而不是禁用
    expect(rootOf(wrapper).attributes('aria-readonly')).toBe('true')
    expect(rootOf(wrapper).attributes('aria-disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('没给标签就什么都不写', async () => {
    const wrapper = mountSlide({ pendingLabel: undefined, successLabel: undefined })
    await rootOf(wrapper).trigger('keydown', { key: 'End' })
    await vi.waitFor(() => expect(rootOf(wrapper).attributes('data-state')).toBe('success'), { timeout: 2000 })
    expect(wrapper.find('[role="status"]').text()).toBe('')
    wrapper.unmount()
  })
})
