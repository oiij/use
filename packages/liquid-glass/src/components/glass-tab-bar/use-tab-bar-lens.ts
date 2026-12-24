// use-tab-bar-lens — the tab bar's lifted lens, on the shared engine.
//
// 上游 glass-tab-bar.tsx 的 `useTabBar` 的 Vue 版：玻璃的形状来自 `glass-tab-bar-motion`，
// 画由引擎完成，这一层只做三件事——把 motion 的一帧写成宿主与 pill 的 CSS、按需把
// 「页面 + 标签」两张画拍成纹理、把 lens 描述交给引擎。
//
// 与上游的差异（本地适配）：
// - 上游用 `stretchGlass()` 补偿宿主被 CSS 拉伸时玻璃画面不跟着拉。本地玻璃画布挂在宿主里，
//   只跟着拉伸 ~1.2%（`weigh().scale` 在 344px 的条上是 1.0116），差异在亚像素量级，故不补偿。
// - 上游用 `paintOptions()` 把标签按强调色重画；本地以 `is-lens-paint` 类临时接管颜色后
//   直接拍 DOM 快照，省掉一层导出，效果相同。
// - 键盘与选中语义不在这里：上游来自 `@ui-sdk/react/tabs`，本地由组件自己按 tablist 规范实现。

import type { Ref } from 'vue'
import type { GlassView, Rgb } from '../../engine/engine'
import type { TabBarFrame, TabBarSize } from './glass-tab-bar-motion'
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { drawAround, drawDom } from '../../engine/dom-snapshot'
import { getGlassEngine, rgbCss, surfaceColorOf } from '../../engine/engine'
import { prefersReducedMotion } from '../../internal/reduced-motion'
import { faceOf } from './glass-face'
import { createTabBarMotion, TAB_BAR } from './glass-tab-bar-motion'

/** pill 比它的标签每侧多出这么多（px）。 */
const PILL_OVER = 4
/** 页面在透镜画布四周多拍这么多（px）：被拉出去的条会盖到的地方。 */
const ROOM = 40
/** 透镜画布超出玻璃的部分：两侧、上方、下方（给投影，px）。 */
const PAD = { x: 32, top: 20, bottom: 44 }
/** 从这以上，透镜完全盖住它下面的东西，标签按「未选中」显示。 */
const COVERS = 0.25
/** 透镜按 GlassLens 打开时的着色来画：为 120 单位高、压在 80 高的选项上的透镜设计。 */
const SHADE = (80 * 1.35) / 120
/** 乳白透镜透出条身后画面的份额：只留环境色，不把背后的颜色整块搬进来。 */
const GLASS_UNDER = 0.3

/** 组件的形状参数，由 `useTabBarLens` 读。 */
export type TabBarLensSource = {
  /** 选中的下标，-1 表示没有选中。 */
  index: () => number
  /** 项数，变化时整条重排。 */
  count: () => number
  /** 背后的内容自己会动：每帧重拍页面。 */
  live: () => boolean
  /** 透镜是 `frosted`（乳白，与着色条配套）还是 `liquid`（清透，亮边）。 */
  glass: () => 'frosted' | 'liquid'
  /** 拖到某一项上松手：交给组件去改选中。 */
  choose: (index: number) => void
}

/**
 * 跑起一条 tab bar 的玻璃：把 motion 接到引擎上，并在卸载时原样收回。
 *
 * 只在客户端调用；没有 WebGL2 或系统要求减少动态效果时，`select()` 直接落位、不抬透镜。
 *
 * @param host 整排（`role="tablist"`）的宿主，玻璃画布与 pill 都是它的子元素
 * @param pill 静止态的高亮
 * @param canvas 透镜画布
 * @param source 见 `TabBarLensSource`
 * @example
 * ```ts
 * const lens = useTabBarLens(host, pill, canvas, { index: () => i.value, count: () => items.length, live: () => false, glass: () => 'frosted', choose })
 * watch(i, n => lens.select(n))
 * ```
 */
export function useTabBarLens(
  host: Readonly<Ref<HTMLElement | null>>,
  pill: Readonly<Ref<HTMLElement | null>>,
  canvas: Readonly<Ref<HTMLCanvasElement | null>>,
  source: TabBarLensSource,
): { select: (index: number) => void } {
  let stopAll: (() => void) | null = null
  let select: ((index: number) => void) | null = null

  function start() {
    const el = host.value
    const pillEl = pill.value
    const canvasEl = canvas.value
    const ctx = canvasEl?.getContext('2d')
    const engine = getGlassEngine()
    if (!el || !pillEl || !canvasEl || !ctx || !engine)
      return

    const reduced = () => prefersReducedMotion()

    const tabs = () => [...el.querySelectorAll<HTMLElement>('[role="tab"]')]
    const chosen = () => tabs().findIndex(t => t.getAttribute('aria-selected') === 'true')
    const measure = (): TabBarSize => ({
      w: el.offsetWidth,
      h: el.offsetHeight,
      slots: tabs().map(t => ({ x: t.offsetLeft + t.offsetWidth / 2, w: t.offsetWidth + 2 * PILL_OVER, off: t.matches(':disabled, [aria-disabled="true"]') })),
    })

    let size = measure()
    const motion = createTabBarMotion(size, Math.max(0, chosen()))
    let now: TabBarFrame | null = null
    let stopDriving: (() => void) | null = null
    let lost = false
    // 这三者互相回指（透镜的画要重拍、重拍要唤醒视图），所以先声明、后赋值。
    let again: () => void
    let view: GlassView
    let onUp: (e: PointerEvent) => void

    // 透镜要看的：玻璃背后的页面，和这排标签，各自在按下时拍一次。
    const page = { canvas: document.createElement('canvas'), stale: true }
    const labels = { canvas: document.createElement('canvas'), stale: true }
    let surface: Rgb = [1, 1, 1]
    let pillColor = ''

    const dprNow = () => Math.min(window.devicePixelRatio || 1, 2)
    const fit = (c: HTMLCanvasElement, w: number, h: number) => {
      const dpr = dprNow()
      c.width = Math.max(1, Math.round(w * dpr))
      c.height = Math.max(1, Math.round(h * dpr))
      const x = c.getContext('2d')!
      x.setTransform(dpr, 0, 0, dpr, 0, 0)
      return x
    }
    /** 条在窗口里不动时的位置（把拉扯量去掉）。 */
    const restAt = () => {
      const r = el.getBoundingClientRect()
      return { left: r.left + r.width / 2 - (now?.bar.x ?? 0) - size.w / 2, top: r.top + r.height / 2 - (now?.bar.y ?? 0) - size.h / 2 }
    }
    const takePage = () => {
      page.stale = false
      const s = engine.resolveColor(surfaceColorOf(el.parentElement))
      surface = [s[0], s[1], s[2]]
      const x = PAD.x + ROOM
      const y = PAD.bottom + ROOM
      const at = restAt()
      const pc = fit(page.canvas, size.w + 2 * x, size.h + 2 * y)
      pc.fillStyle = rgbCss(surface)
      pc.fillRect(0, 0, size.w + 2 * x, size.h + 2 * y)
      drawDom(pc, document.body, {
        origin: { left: at.left - x, top: at.top - y },
        region: { left: at.left - x, top: at.top - y, right: at.left + size.w + x, bottom: at.top + size.h + y },
        skip: target => target === el || target.hasAttribute('data-glass-skip'),
        onStale: () => {
          page.stale = true
          again()
        },
      })
    }
    const takeLabels = () => {
      labels.stale = false
      const st = getComputedStyle(pillEl)
      const accent = st.color
      pillColor = st.backgroundColor
      const lc = fit(labels.canvas, size.w, size.h)
      // 标签按自己的排版读，不按这一帧被拉扯后的样子读。
      const { translate, scale } = el.style
      el.style.translate = el.style.scale = ''
      // 透镜里的字是强调色：临时接管整排的颜色，拍完就还回去。
      el.classList.add('lg-tab-bar--lens-paint')
      const r = el.getBoundingClientRect()
      drawDom(lc, el, {
        origin: { left: r.left, top: r.top },
        skip: target => target === canvasEl || target.tagName === 'CANVAS',
        onStale: () => {
          labels.stale = true
          again()
        },
      })
      el.classList.remove('lg-tab-bar--lens-paint')
      el.style.translate = translate
      el.style.scale = scale
      pillEl.dataset.accent = accent
    }
    again = () => {
      view.repaint = true
      engine.wake()
    }

    const clearPill = () => {
      for (const name of ['left', 'right', 'top', 'bottom', 'width', 'height', 'opacity'])
        pillEl.style.removeProperty(name)
    }
    const stop = () => {
      stopDriving?.()
      stopDriving = null
      now = null
      clearPill()
      el.style.translate = el.style.scale = ''
      delete el.dataset.glassMoving
      canvasEl.style.opacity = '0'
      view.dirty = true
      engine.wake()
    }
    const pillHeight = (f: TabBarFrame) => (size.h - 2 * PILL_OVER + f.lens.grow) * f.lens.sy
    /** motion 的一帧，先写 CSS，再谈玻璃。 */
    const step = (dt: number) => {
      const f = motion.step(dt)
      if (!f.moving) {
        stop()
        return false
      }
      now = f
      const { bar, lens, up } = f
      el.style.translate = `${bar.x.toFixed(3)}px ${bar.y.toFixed(3)}px`
      el.style.scale = `${bar.sx.toFixed(5)} ${bar.sy.toFixed(5)}`
      const h = pillHeight(f)
      pillEl.style.left = `${(lens.x - lens.w / 2).toFixed(2)}px`
      pillEl.style.right = 'auto'
      pillEl.style.top = `${((size.h - h) / 2).toFixed(2)}px`
      pillEl.style.bottom = 'auto'
      pillEl.style.width = `${lens.w.toFixed(2)}px`
      pillEl.style.height = `${h.toFixed(2)}px`
      // 透镜是一块透明的玻璃，它把背后画在下面，所以只有当它真的跟着手指走（拖动过）
      // 才该显形。单纯按一下就让透镜浮上来，等于把背后那层暗色直接掀给用户看。
      const covered = f.dragged ? Math.min(1, up / COVERS) : 0
      pillEl.style.opacity = (1 - covered).toFixed(3)
      canvasEl.style.opacity = covered.toFixed(3)
      if (covered >= 1)
        el.dataset.glassMoving = ''
      else
        delete el.dataset.glassMoving
      return true
    }
    const run = () => {
      stopDriving ??= engine.drive(step)
      engine.wake()
    }

    view = {
      canvas: canvasEl,
      ctx,
      dirty: false,
      visible: false,
      step: (_, still) => {
        if (still && now) {
          motion.release(false)
          motion.rest(Math.max(0, chosen()))
          stop()
        }
        return !!now
      },
      lens: () => {
        const f = now
        // 没拖动过就没有透镜：画了也只会被 `opacity: 0` 藏起来，白费一次取景。
        if (!f || f.up < 0.002 || !f.dragged)
          return null
        const { bar, lens, up } = f
        const h = pillHeight(f)
        const unit = (size.h - 2 * PILL_OVER) / 80
        const width = size.w + 2 * PAD.x
        const height = size.h + PAD.top + PAD.bottom
        const at = restAt()
        const dark = el.dataset.glassTone === 'dark'
        return {
          left: -PAD.x,
          top: -PAD.top,
          width,
          height,
          unit,
          cx: PAD.x + lens.x,
          cy: PAD.top + size.h / 2,
          hx: lens.w / 2,
          hy: h / 2,
          radius: 999,
          bodyX: 0,
          face: source.glass() === 'frosted' ? faceOf('frosted', lens.w, h, dark) : undefined,
          bevel: 62 * SHADE,
          shadow: 0.12,
          shadowSoftness: 34 * SHADE,
          shadowOffset: 22 * SHADE,
          cursorLight: true,
          pointerLight: true,
          strength: Math.max(up, 1e-4),
          color: surface,
          surface,
          edgeClear: 0,
          refraction: {
            paint: (back, front) => {
              if (page.stale || source.live())
                takePage()
              if (labels.stale)
                takeLabels()
              back.translate(PAD.x, PAD.top)
              const { w, h: tall } = size
              // 页面与条自己的玻璃不随宿主拉伸：这里把它撤回去，与条自己的画布一致。
              back.save()
              back.translate(w / 2, tall / 2)
              back.scale(1 / bar.sx, 1 / bar.sy)
              back.translate(-w / 2, -tall / 2)
              // 乳白透镜（`frosted`）只借一点环境色：整块搬进来的话，透镜边缘会把条身后的深色
              // （彩色背景、深色卡片）原样透出来，按下时看着像底下压着一块暗色。清透透镜照旧。
              const frosted = source.glass() === 'frosted'
              if (frosted)
                back.globalAlpha = GLASS_UNDER
              back.drawImage(page.canvas, -bar.x - PAD.x - ROOM, -bar.y - PAD.bottom - ROOM, w + 2 * (PAD.x + ROOM), tall + 2 * (PAD.bottom + ROOM))
              const glass = el.querySelector<HTMLCanvasElement>(':scope > canvas')
              if (glass && glass !== canvasEl && glass.width > 1)
                back.drawImage(glass, Number.parseFloat(glass.style.left), Number.parseFloat(glass.style.top), Number.parseFloat(glass.style.width), Number.parseFloat(glass.style.height))
              back.restore()
              if (up < 1) {
                back.globalAlpha = 1 - up
                back.fillStyle = pillColor
                back.beginPath()
                back.roundRect(lens.x - lens.w / 2, (tall - h) / 2, lens.w, h, Math.min(lens.w, h) / 2)
                back.fill()
                back.globalAlpha = 1
              }
              // 标签由它自己弯折：透镜放大的是标签，不是整条。
              front.translate(PAD.x, PAD.top)
              front.drawImage(labels.canvas, 0, 0, w, tall)
            },
            refract: 0,
            magnify: 0,
            dispersion: 0,
            tab: { lift: Math.max(up, 1e-4), size: f.size, zoom: 1 + TAB_BAR.magnify * f.size, dark },
            blurCenter: 0,
            blurEdge: 0,
            frost: 0,
          },
          // 透镜的边映出的东西：条四周的页面。
          reflection: {
            height: size.h,
            paint: (around, reach) => {
              drawAround(around, document.body, { left: at.left - PAD.x, top: at.top - PAD.top, width, height }, reach, {
                skip: target => target === canvasEl || target.hasAttribute('data-glass-skip'),
                onStale: again,
              })
            },
          },
          screenX: at.left + bar.x + size.w / 2 + (lens.x - size.w / 2) * bar.sx,
          screenY: at.top + bar.y + size.h / 2,
        }
      },
      lost: () => {
        lost = true
        motion.release(false)
        stop()
      },
    }

    select = (i) => {
      if (i < 0 || motion.held || i === motion.selected)
        return
      if (lost || reduced() || !view.visible) {
        motion.rest(i)
        if (now)
          stop()
        return
      }
      if (!now) {
        // 一直静着：条可能已经改了大小。
        size = measure()
        motion.layout(size)
        motion.rest(motion.selected)
      }
      labels.stale = true
      motion.select(i)
      run()
    }

    // 按下、拖动、松手。指针不捕获：条在 window 上听这一次按住。
    let finger = -1
    let rest = { left: 0, top: 0 }
    /** 我们自己那次按下最后一次选中的时刻：浏览器随之派发的 click 不算第二次选择。 */
    let letGoAt = Number.NEGATIVE_INFINITY
    const local = (e: PointerEvent) => ({ x: e.clientX - rest.left, y: e.clientY - rest.top })
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== finger)
        return
      motion.move(local(e))
      run()
    }
    const letGo = () => {
      finger = -1
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerup', onUp)
      removeEventListener('pointercancel', onUp)
    }
    onUp = (e: PointerEvent) => {
      if (e.pointerId !== finger)
        return
      letGo()
      const chose = e.type === 'pointerup'
      const i = motion.release(chose)
      run()
      if (!chose)
        return
      letGoAt = performance.now()
      if (i >= 0) {
        source.choose(i)
        // 主人没有接受这次选择：选中回到原处。
        requestAnimationFrame(() => select?.(chosen()))
      }
    }
    const onDown = (e: PointerEvent) => {
      // 手指抬起时这个 tab 才拿到焦点，而浏览器还不知道那是手指：焦点环是给键盘的。
      el.dataset.glassPointed = ''
      if (e.button !== 0 || finger !== -1 || lost || reduced() || !view.visible)
        return
      if (!now) {
        size = measure()
        motion.layout(size)
        motion.rest(Math.max(0, chosen()))
      }
      rest = restAt()
      page.stale = labels.stale = true
      if (!motion.press(local(e)))
        return
      finger = e.pointerId
      addEventListener('pointermove', onMove)
      addEventListener('pointerup', onUp)
      addEventListener('pointercancel', onUp)
      run()
    }
    const onClick = (e: MouseEvent) => {
      if (!e.isTrusted || e.detail === 0 || performance.now() - letGoAt > 500)
        return
      e.preventDefault()
      e.stopPropagation()
    }
    const onKeyDown = () => {
      delete el.dataset.glassPointed
    }
    const onDragStart = (e: DragEvent) => {
      if (finger !== -1)
        e.preventDefault()
    }
    const onScroll = () => {
      if (!now)
        return
      page.stale = true
      again()
    }

    el.addEventListener('pointerdown', onDown)
    // 挂在 window 上：Tab 按下时条还没有焦点。
    addEventListener('keydown', onKeyDown, { capture: true })
    el.addEventListener('click', onClick, { capture: true })
    el.addEventListener('dragstart', onDragStart)
    addEventListener('scroll', onScroll, { passive: true, capture: true })
    const io = new IntersectionObserver(([entry]) => {
      view.visible = !!entry?.isIntersecting
    })
    io.observe(el)
    const ro = new ResizeObserver(() => {
      if (el.offsetWidth === size.w && el.offsetHeight === size.h)
        return
      size = measure()
      motion.layout(size)
      page.stale = labels.stale = true
      if (!now)
        motion.rest(motion.selected)
    })
    ro.observe(el)
    engine.add(view)
    engine.prepare()

    stopAll = () => {
      letGo()
      stop()
      engine.remove(view)
      io.disconnect()
      ro.disconnect()
      el.removeEventListener('pointerdown', onDown)
      removeEventListener('keydown', onKeyDown, { capture: true })
      el.removeEventListener('click', onClick, { capture: true })
      el.removeEventListener('dragstart', onDragStart)
      removeEventListener('scroll', onScroll, { capture: true })
      select = null
    }
  }

  onMounted(start)
  onBeforeUnmount(() => {
    stopAll?.()
    stopAll = null
  })
  // 项数变了要整条重排：与上游 `useEffect` 的依赖一致，重建一次。
  watch([() => source.count(), () => source.glass()], () => {
    stopAll?.()
    stopAll = null
    start()
  })

  return {
    select: (index: number) => select?.(index),
  }
}
