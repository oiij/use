import type { GlassLevels } from './glass-adapt'
import { drawAround } from '../engine/dom-snapshot'
import { pickOnGlass, readLevels } from './glass-adapt'

/** 两次读数之间的最短间隔（ms）：滚动或重排时不要把每一帧都做成一次 DOM 快照。 */
const SETTLE = 160

/**
 * 跟着一块玻璃宿主背后的内容，持续写 `--lg-on-glass`：亮页面写深色、暗页面或文字密集处写浅色。
 *
 * 读数取自宿主所在的矩形（跳过宿主自身与其画布），因此这个变量只描述「此刻玻璃下面是什么」，
 * 组件把文字色写成 `var(--lg-on-glass, inherit)` 就能拿到合适的对比色。
 *
 * 服务端渲染或宿主尺寸为 0 时不写变量，组件保持原有颜色。
 *
 * @example
 * ```ts
 * // 在组件挂载后接上，卸载时调用返回的函数
 * const stop = watchOnGlass(hostEl)
 * onBeforeUnmount(stop)
 * ```
 *
 * **Returns** 停止监听并清除变量的函数。
 */
export function watchOnGlass(
  host: HTMLElement,
  options?: {
    /** 只在某个祖先内取景（与 `GlassLayer` 的 `backdrop` 同义），缺省取 `document.body` */
    backdrop?: string
    /** 取景时跳过的元素选择器 */
    except?: string
    /**
     * 玻璃本身是否清透。清透玻璃显示的就是背后的页面，读数才有意义，此时写 `--lg-on-glass`；
     * 带底色的磨砂玻璃（`tinted`、或长了 `frosted` / `clear` / `hybrid` 的面）呈现的是自己的颜色，
     * 读数与观感无关，此时**不写**这个变量（字色由玻璃写在宿主上的 `data-glass-tone` 决定）。
     * 无论写不写，取样照常进行，`onLevels` 仍会拿到读数。
     */
    clear?: boolean
    /**
     * 玻璃的底色覆盖程度（0–1，与 `GlassLayer` 的 `tint` 同义）。
     * 清透玻璃带着一层白底时，它呈现的是「背后被漂白之后」的样子：
     * 直接按背后的亮度判字色会判反（彩色球后面明明很亮），所以先按这个比例把读数推向白再判。
     */
    tint?: number
    /**
     * 每次读数后交回原始分量（平均亮度、变化幅度、亮部占比、细节量），供组件自己决定
     * 玻璃要多实（`GlassCard` 的 `adaptive`）。
     */
    onLevels?: (levels: GlassLevels) => void
  },
): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined')
    return () => {}

  const scratch = document.createElement('canvas')
  let timer = 0
  let frame = 0
  let stopped = false

  const fillOf = () => {
    const body = document.body
    const colour = body ? getComputedStyle(body).backgroundColor : ''
    // 透明背景读不到颜色：按亮色页面处理，与 `--lg-solid-bg` 的默认值一致。
    return !colour || colour === 'rgba(0, 0, 0, 0)' || colour === 'transparent' ? '#fff' : colour
  }

  /** 一个颜色的感知亮度（0–1）。用 1×1 画布解析，任何 CSS 颜色写法都认。 */
  const probe = document.createElement('canvas')
  probe.width = 1
  probe.height = 1
  const lumaOf = (colour: string): number | null => {
    const ctx = probe.getContext('2d', { willReadFrequently: true })
    if (!ctx)
      return null
    // 先铺白做哨兵：颜色写错时 fillStyle 会被忽略，这时拿到的就是白（= 不改变原有判定）。
    ctx.fillStyle = '#fff'
    ctx.fillStyle = colour
    ctx.fillRect(0, 0, 1, 1)
    const px = ctx.getImageData(0, 0, 1, 1).data
    return (0.2126 * (px[0] ?? 255) + 0.7152 * (px[1] ?? 255) + 0.0722 * (px[2] ?? 255)) / 255
  }

  const measure = () => {
    frame = 0
    if (stopped)
      return
    const rect = host.getBoundingClientRect()
    if (rect.width < 2 || rect.height < 2)
      return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.round(rect.width * dpr)
    const h = Math.round(rect.height * dpr)
    if (scratch.width < w || scratch.height < h) {
      scratch.width = Math.max(scratch.width, w)
      scratch.height = Math.max(scratch.height, h)
    }
    const ctx = scratch.getContext('2d')
    if (!ctx)
      return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, scratch.width, scratch.height)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const root = (options?.backdrop ? host.closest(options.backdrop) : null) ?? document.body
    drawAround(ctx, root, { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, 0, {
      skip: el => el === host || el.hasAttribute('data-glass-skip') || (!!options?.except && el.matches(options.except)),
    })
    const levels = readLevels(scratch, { x: 0, y: 0, w, h }, dpr, fillOf())
    if (!levels)
      return
    // 白底把背后漂白了多少，就按多少比例把读数推向「面的底色」：字色要跟玻璃呈现出来的样子走，
    // 而不是跟裸露的页面走。目标不是纯白 —— 暗色主题下 clear 玻璃的面是深色（`--lg-solid-bg`），
    // 一律推向白会把字色判反（深色字落在深色玻璃上）。
    const wash = Math.min(1, Math.max(0, options?.tint ?? 0))
    const target = wash > 0 ? (lumaOf(fillOf()) ?? 1) : 0
    const shown = wash > 0
      ? { luma: levels.luma + (target - levels.luma) * wash, contrast: levels.contrast * (1 - wash), bright: levels.bright + (target - levels.bright) * wash, detail: levels.detail * (1 - wash) }
      : levels
    if (options?.clear !== false) {
      host.style.setProperty('--lg-on-glass', pickOnGlass(shown) === 'dark' ? '#171717' : '#fff')
      // 同时打标记：CSS 只对「真的写了变量」的宿主改字色，自绘玻璃（没有这一步）保留自己的颜色。
      host.setAttribute('data-glass-on-glass', '')
    }
    options?.onLevels?.(levels)
  }

  const schedule = () => {
    if (stopped || timer)
      return
    timer = window.setTimeout(() => {
      timer = 0
      if (!frame)
        frame = requestAnimationFrame(measure)
    }, SETTLE)
  }

  // 第一次读数不等待：挂载后一帧内就把变量写好，避免先闪一下页面的默认字色。
  frame = requestAnimationFrame(measure)

  const resize = new ResizeObserver(schedule)
  resize.observe(host)
  window.addEventListener('resize', schedule, { passive: true })
  window.addEventListener('scroll', schedule, { passive: true, capture: true })
  const theme = new MutationObserver(schedule)
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] })

  return () => {
    if (stopped)
      return
    stopped = true
    if (timer)
      clearTimeout(timer)
    if (frame)
      cancelAnimationFrame(frame)
    resize.disconnect()
    theme.disconnect()
    window.removeEventListener('resize', schedule)
    window.removeEventListener('scroll', schedule, { capture: true })
    host.style.removeProperty('--lg-on-glass')
    host.removeAttribute('data-glass-on-glass')
  }
}
