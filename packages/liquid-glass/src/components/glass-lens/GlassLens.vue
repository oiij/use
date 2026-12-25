<script setup lang="ts">
import type { GlassView, Rgb, Spring } from '../../engine/engine'
import type { GlassSurface } from '../glass-layer'
import { useStyle } from '@oiij/css-render'
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { drawAround, textBehind } from '../../engine/dom-snapshot'
import { clamp, getGlassEngine, lerp, SPRINGS, stepSpring, surfaceColorOf } from '../../engine/engine'
import { useReducedMotion } from '../../internal/reduced-motion'
import { ensureGlassStyles, injectGlassSurface } from '../glass-layer'
import { faceOf } from '../glass-layer/glass-surface'
import { cName, glassLensCssr } from './glass-lens.cssr'

const props = withDefaults(defineProps<{
  /** 当前选中的值；变化时镜片滑动。`null` 表示没有选中项 */
  value: string | number | null
  /** 拖动轴；不传时跟随容器的 `aria-orientation` / `data-orientation` 或选项布局 */
  orientation?: 'horizontal' | 'vertical'
  /** 禁用镜片，回退到扁平高亮 */
  disabled?: boolean
  /** 把镜片视口内的页面画进折射层，默认开启；关闭后只折射容器内容与表面色 */
  backdrop?: boolean
  /**
   * 这套组件用哪种玻璃（同 `GlassLayer` 的 `surface`）：`liquid` 是清透镜片，
   * `frosted` 镜片自己也磨砂，`hybrid` 仍是清透镜片、但轨道是 `hybrid` 玻璃。
   * 不传时取最近一层 `provideGlassSurface()` 的，再没有就是 `liquid`。
   */
  surface?: GlassSurface
}>(), {
  disabled: false,
  backdrop: true,
})

useStyle(cName, glassLensCssr())
const reduced = useReducedMotion()

const provided = injectGlassSurface()
/** 引擎的这套玻璃。轨道是玻璃时（`frosted` / `hybrid`），镜片要把它连同背后的页面一起弯折。 */
const glass = computed<GlassSurface>(() => props.surface ?? provided ?? 'liquid')
/** 轨道自己也是一块玻璃（`GlassLayer`）：镜片弯折的是它，不是一块平的色。 */
const overGlass = computed(() => glass.value !== 'liquid')
/** 镜片自己也磨砂：按 TabBar 那块透镜的方式折，不再是这套自己的清透镜片。 */
const frosted = computed(() => glass.value === 'frosted')

/** 选项按 80 单位设计；光学参数缩放到滑杆的 120 单位镜片 */
const OPTION_UNITS = 80
const OPTICS = (OPTION_UNITS * 1.35) / 120
/** 镜片移动时膨胀：宽度 +12%，高度 +35% */
const TRAVEL_W = 0.12
const TRAVEL_H = 0.35
/** 按在另一个选项上，玻璃出现前需要按住的时间（ms）；更快的点击让镜片直接滑过去 */
const HOLD = 100
/** 松手后等待点击的时间（ms），超时则玻璃收回 */
const GRACE = 80

/** 选项的中心与尺寸；`r` 是圆角半径（px），`null` 表示药丸 */
type Box = { x: number, y: number, w: number, h: number, r: number | null }

/** `el` 在 w × h 盒子上的圆角半径（px），支持 `rounded-lg` 与 `50%` */
function cornerOf(el: Element, w: number, h: number) {
  const v = getComputedStyle(el).borderTopLeftRadius
  return v.endsWith('%') ? (Math.min(w, h) * Number.parseFloat(v)) / 100 : Number.parseFloat(v) || 0
}

const svgCache = new WeakMap<Element, Map<string, HTMLImageElement>>()

function drawSvg(ctx: CanvasRenderingContext2D, el: SVGSVGElement, color: string, x: number, y: number, w: number, h: number, redraw: () => void) {
  let byColor = svgCache.get(el)
  if (!byColor) {
    byColor = new Map()
    svgCache.set(el, byColor)
  }
  let img = byColor.get(color)
  if (!img) {
    const clone = el.cloneNode(true) as SVGSVGElement
    clone.removeAttribute('class')
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', String(w))
    clone.setAttribute('height', String(h))
    clone.style.color = color
    img = new Image()
    img.onload = redraw
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`
    byColor.set(color, img)
  }
  if (img.complete && img.naturalWidth)
    ctx.drawImage(img, x, y, w, h)
}

const visible = (c: string) => !!c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c) && !/\/\s*0\)$/.test(c)

/**
 * 把容器画到 `back`（镜片之下的一切），把标签按选中色画到 `front`。
 * `through` 是标签在清透镜片之下应有的颜色。
 */
function paintOptions(
  back: CanvasRenderingContext2D,
  front: CanvasRenderingContext2D,
  root: HTMLElement,
  selectedColor: string,
  through: (own: string) => string,
  redraw: () => void,
) {
  const o = root.getBoundingClientRect()
  let lang: string | undefined
  try {
    lang = Intl.getCanonicalLocales(document.documentElement.lang)[0]
  }
  catch {
    // 不是合法语言标签时使用默认区域规则
  }
  const walk = (el: Element) => {
    if (el instanceof HTMLCanvasElement || el.hasAttribute('data-glass-highlight'))
      return
    const st = getComputedStyle(el)
    if (st.display === 'none' || st.visibility === 'hidden')
      return
    const r = el.getBoundingClientRect()
    const x = r.left - o.left
    const y = r.top - o.top
    if (el instanceof SVGSVGElement) {
      if (r.width < 1 || r.height < 1)
        return
      drawSvg(back, el, through(st.color), x, y, r.width, r.height, redraw)
      drawSvg(front, el, selectedColor, x, y, r.width, r.height, redraw)
      return
    }
    if (st.display !== 'contents' && r.width > 1 && r.height > 1) {
      const radius = Math.min(Number.parseFloat(st.borderTopLeftRadius) || 0, r.width / 2, r.height / 2)
      if (visible(st.backgroundColor)) {
        back.beginPath()
        back.roundRect(x, y, r.width, r.height, radius)
        back.fillStyle = st.backgroundColor
        back.fill()
      }
      const bw = Number.parseFloat(st.borderTopWidth) || 0
      if (bw > 0 && st.borderTopStyle !== 'none' && visible(st.borderTopColor)) {
        back.beginPath()
        back.roundRect(x + bw / 2, y + bw / 2, r.width - bw, r.height - bw, Math.max(0, radius - bw / 2))
        back.lineWidth = bw
        back.strokeStyle = st.borderTopColor
        back.stroke()
      }
    }
    for (const n of el.childNodes) {
      if (n instanceof Element) {
        walk(n)
      }
      else if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) {
        const range = document.createRange()
        range.selectNodeContents(n)
        const m = range.getBoundingClientRect()
        if (m.width < 1)
          continue
        // 标签按页面实际显示的样子绘制（例如 `uppercase` 的标签）
        const raw = (n.textContent ?? '').trim()
        const text = st.textTransform === 'uppercase' ? raw.toLocaleUpperCase(lang) : st.textTransform === 'lowercase' ? raw.toLocaleLowerCase(lang) : raw
        for (const [ctx, color] of [
          [back, through(st.color)],
          [front, selectedColor],
        ] as const) {
          ctx.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`
          ctx.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing
          ctx.textAlign = 'left'
          ctx.textBaseline = 'alphabetic'
          const mt = ctx.measureText(text)
          ctx.fillStyle = color
          ctx.fillText(text, m.left - o.left, m.top - o.top + (m.height - mt.fontBoundingBoxAscent - mt.fontBoundingBoxDescent) / 2 + mt.fontBoundingBoxAscent)
        }
      }
    }
  }
  walk(root)
}

const canvasEl = shallowRef<HTMLCanvasElement | null>(null)
let sync: ((slide: boolean) => void) | null = null
let teardown: (() => void) | null = null

// 必须在 DOM 更新后测量：选中项的高亮刚刚换到新选项，pre 阶段拿到的还是旧位置
watch(() => props.value, () => sync?.(true), { flush: 'post' })

watch([() => props.disabled, () => props.orientation], () => {
  teardown?.()
  teardown = null
  sync = null
  mount()
}, { flush: 'post' })

onMounted(() => {
  ensureGlassStyles()
  mount()
})

onBeforeUnmount(() => {
  teardown?.()
  teardown = null
  sync = null
})

function mount() {
  const canvas = canvasEl.value
  const root = canvas?.parentElement
  const ctx = canvas?.getContext('2d')
  const engine = props.disabled ? null : getGlassEngine()
  if (!canvas || !root || !ctx || !engine)
    return

  let target: Box | null = null
  let active = false
  let vertical = false
  let pressed = false
  /** 一次按下只跟随一个指针：第二根手指不改变任何东西 */
  let finger = -1
  /** 上一次选择是否由键盘改变（方向键通常连续按，镜片应立刻到位） */
  let byKey = false
  /** 容器内的拖动坐标；`appear()` 之后，另一轴停在按下的位置 */
  let dragX: number | null = null
  let dragY: number | null = null
  /** 按在另一个选项上出现的玻璃，与选中项无关：此时还没有选中任何东西 */
  let apart = false
  /** 那块玻璃正在收回：松手后没有选中任何项 */
  let leaving = false
  let holdTimer = 0
  let graceTimer = 0
  /** 选中的高亮，在玻璃分离期间淡出 */
  let fade: Animation | null = null
  let color: Rgb = [0, 0, 0]
  let surface: Rgb = [1, 1, 1]
  let selectedColor = 'white'
  /** 选项所在的轨道，即清透镜片看到的底色 */
  let track: Rgb = [1, 1, 1]
  const luminance = (c: readonly number[]) => {
    const [r, g, b] = c.map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
  }
  /** 颜色在轨道上的可读性：与轨道的对比度，1–21 */
  const reads = (css: string) => {
    const c = engine.resolveColor(css)
    const a = luminance([0, 1, 2].map(i => lerp(track[i] ?? 0, c[i] ?? 0, c[3])))
    const b = luminance(track)
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  }
  // 清透镜片下标签也使用选中色，于是颜色在镜片边缘切换；
  // 但若在那里会看不清，就保留标签自己的颜色。
  const through = (own: string) => (reads(selectedColor) >= reads(own) ? selectedColor : own)
  const mx: Spring = { x: 0, v: 0 }
  const my: Spring = { x: 0, v: 0 }
  const mw: Spring = { x: 0, v: 0 }
  const mh: Spring = { x: 0, v: 0 }
  /** 圆角矩形镜片的圆角半径（px），随尺寸一起过渡 */
  const mr: Spring = { x: 0, v: 0 }
  const press: Spring = { x: 0, v: 0 }
  /** 与选中项分离的玻璃尺寸：从按下的位置长出，0 到 1 */
  const bud: Spring = { x: 1, v: 0 }
  const place = (b: Box) => {
    mx.x = b.x
    my.x = b.y
    mw.x = b.w
    mh.x = b.h
    mr.x = b.r ?? Math.min(b.w, b.h) / 2
    mx.v = my.v = mw.v = mh.v = mr.v = 0
  }
  const options = () =>
    [...root.querySelectorAll<HTMLElement>('[role="radio"], [role="tab"]')].map((el) => {
      const a = root.getBoundingClientRect()
      const b = el.getBoundingClientRect()
      return { el, x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height }
    })
  const isColumn = (list: ReturnType<typeof options>) =>
    list.length >= 2
    && Math.min(...list.map(o => o.x + o.w / 2)) > Math.max(...list.map(o => o.x - o.w / 2))
    && Math.max(...list.map(o => o.y)) - Math.min(...list.map(o => o.y)) > 0.5
  const syncOrientation = () => {
    if (props.orientation === 'vertical' || props.orientation === 'horizontal') {
      vertical = props.orientation === 'vertical'
    }
    else {
      const attr = root.getAttribute('aria-orientation') ?? root.getAttribute('data-orientation')
      vertical = attr === 'vertical' || attr === 'horizontal' ? attr === 'vertical' : isColumn(options())
    }
    root.style.touchAction = vertical ? 'pan-x' : 'pan-y'
  }
  const clampGoal = (x: number, y: number, all: ReturnType<typeof options>, near: ReturnType<typeof options>[number], r: number | null): Box => {
    if (vertical) {
      const ys = all.map(o => o.y)
      return { x: near.x, y: clamp(y, Math.min(...ys), Math.max(...ys)), w: near.w, h: near.h, r }
    }
    const xs = all.map(o => o.x)
    return { x: clamp(x, Math.min(...xs), Math.max(...xs)), y: near.y, w: near.w, h: near.h, r }
  }
  const nearest = (x: number, y: number, list = options()) => {
    const col = vertical && isColumn(list)
    let best: ReturnType<typeof options>[number] | null = null
    let d = Infinity
    for (const o of list) {
      const dd = vertical
        ? Math.abs(o.y - y) + (col ? 0 : Math.max(0, Math.abs(o.x - x) - o.w / 2) * 4)
        : Math.abs(o.x - x) + Math.abs(o.y - y) * 4
      if (dd < d) {
        d = dd
        best = o
      }
    }
    return best
  }
  let view: GlassView
  /** 折射层要重拍一帧：图或 SVG 刚加载好、页面刚变过，都走这里 */
  const again = () => {
    view.dirty = true
    engine.wake()
  }
  // 磨砂镜片只放大标签、不弯折轨道：标签自己的底色画进这块丢掉，免得盖在轨道玻璃上
  const unseen = document.createElement('canvas').getContext('2d')
  /** 镜片背后的页面：拍成一张图缓存起来，位置与尺寸没变就不重拍（上游 `page`）。 */
  const page = { canvas: document.createElement('canvas'), key: '', stale: true }
  const stop = () => {
    active = false
    press.x = press.v = 0
    apart = leaving = false
    bud.x = 1
    bud.v = 0
    fade?.cancel()
    fade = null
    if (target)
      place(target)
    delete root.dataset.glassMoving
    delete root.dataset.glassTraveling
    view.dirty = true
    setTimeout(() => {
      const el = root.querySelector('[data-glass-highlight]')?.parentElement
      if (!active && el)
        selectedColor = getComputedStyle(el).color
    }, 400)
  }
  let wasTraveling = false
  const start = () => {
    if (active || !target)
      return
    place(target)
    active = true
    // 一块新的玻璃：背后的页面重新拍一次
    page.stale = true
  }

  view = {
    canvas,
    ctx,
    dirty: false,
    visible: false,
    step: (dt, still) => {
      if (!active || !target)
        return false
      if (still) {
        stop()
        return false
      }
      let goal: Box = target
      const dragging = dragX !== null || dragY !== null
      if (dragging) {
        const all = options()
        const px = dragX ?? mx.x
        const py = dragY ?? my.x
        const near = nearest(px, py, all)
        if (near && all.length)
          goal = clampGoal(px, py, all, near, target.r)
      }
      else if (apart) {
        goal = { x: mx.x, y: my.x, w: mw.x, h: mh.x, r: target.r } // 松手后就停在那里
      }
      const spring = dragging ? SPRINGS.drag : SPRINGS.slide
      const a = stepSpring(mx, goal.x, spring, dt)
      const b = stepSpring(my, goal.y, spring, dt)
      const c = stepSpring(mw, goal.w, spring, dt)
      const d = stepSpring(mh, goal.h, spring, dt)
      const f = goal.r !== null && stepSpring(mr, goal.r, spring, dt)
      // 镜片在轴向距离目标 6% 以内之前保持清透
      const traveling = !dragging && Math.hypot(mx.x - goal.x, my.x - goal.y) > (vertical ? target.h : target.w) * 0.06
      // 自己飞到的镜片落地时柔和亮一下（引擎在 GLOW 上方的规则）
      if (wasTraveling && !traveling && !pressed && !apart && !leaving)
        engine.light(view, { brief: true })
      wasTraveling = traveling
      // 与选中项分离的玻璃保持清透，收回途中也是
      const open = pressed || traveling || apart
      if (!open || leaving)
        delete root.dataset.glassTraveling
      else if ('glassMoving' in root.dataset)
        root.dataset.glassTraveling = ''
      const e = stepSpring(press, open ? 1 : 0, SPRINGS.press, dt)
      const g = stepSpring(bud, leaving ? 0 : 1, SPRINGS.press, dt)
      if (leaving && bud.x < 0.02) {
        stop()
        return false
      }
      const moving = a || b || c || d || e || f || g
      // 镜片已经落位，但要等光也结束：过早交还给扁平高亮，剩下的光会在一帧内熄灭
      if (!moving && !pressed && !apart && !engine.lit(view))
        stop()
      return moving
    },
    lens: () => {
      if (!active || !target)
        return null
      // 与选中项分离的玻璃从按下的位置长出，整块且已是清透的：就是放大后的开放镜片
      const s = clamp(bud.x, 0, 1.15)
      if (s < 0.02)
        return null
      const p = clamp(press.x, -0.12, 1.15)
      const pc = clamp(press.x)
      const frost = 1 - pc
      const padX = 16
      // 为镜片与目标的较大者留空间：它可能在尺寸之间移动
      const tall = Math.max(target.h, mh.x)
      const padTop = Math.round(tall * 0.3 + 6)
      const padBottom = Math.round(tall * 1.1 + 8)
      const box = root.getBoundingClientRect()
      // 镜片 canvas 覆盖的视口区域：折射内容与边缘反射共用
      const area = {
        left: box.left - padX,
        top: box.top - padTop,
        width: root.offsetWidth + 2 * padX,
        height: root.offsetHeight + padTop + padBottom,
      }
      // 光学参数跟随镜片自身高度，因此尺寸变化时一起缩放
      const unit = (mh.x / OPTION_UNITS) * s
      const swell = 1 + TRAVEL_H * p
      const hx = (mw.x / 2) * (1 + TRAVEL_W * p) * s
      const hy = (mh.x / 2) * swell * s
      const bevel = lerp(OPTION_UNITS * 0.42, 62 * OPTICS, pc)
      const pill = target.r === null
      // 高亮的圆角随玻璃生长；药丸永远是药丸
      const radius = pill ? 999 : Math.min(mr.x * swell * s, hx, hy)
      return {
        left: -padX,
        top: -padTop,
        width: root.offsetWidth + 2 * padX,
        height: root.offsetHeight + padTop + padBottom,
        unit,
        cx: padX + mx.x,
        cy: padTop + my.x,
        hx,
        hy,
        radius,
        bodyX: 0,
        // 比方角斜接更深的明暗会在对角处形成接缝：bevel 留在圆角内，弯曲在药丸上保持深度
        bevel: pill ? bevel : Math.min(bevel, (radius / unit) * 1.2),
        band: pill ? undefined : bevel * 0.35,
        shadow: 0.12 * lerp(0.55, 1, pc),
        shadowSoftness: 34 * OPTICS * lerp(0.6, 1, pc),
        shadowOffset: 22 * OPTICS * lerp(0.5, 1, pc),
        strength: pc,
        color,
        surface,
        edgeClear: 0,
        // 磨砂镜片长出自己的面（同 GlassTabBar 的透镜），清透镜片不长
        face: frosted.value ? faceOf('frosted', 2 * hx, 2 * hy, root.dataset.glassTone === 'dark') : undefined,
        refraction: {
          // 磨砂镜片按 TabBar 那块透镜的方式折：弯深按镜片高折算（78px 是它的原尺）
          tab: frosted.value
            ? { lift: Math.max(pc, 1e-4), size: Math.max(0, p), zoom: 1 + 0.16 * Math.max(0, p), dark: root.dataset.glassTone === 'dark', px: (2 * hy) / 78 }
            : undefined,
          paint: (back, front) => {
            // 先把视口内的页面画进折射层，镜片才能看到渐变、色块与其他元素；
            // 容器子树跳过，稍后由轨道玻璃与 paintOptions 单独绘制，避免重复。
            // （上游这里给页面图先铺一层 `surfaceColorOf(父元素)` 的实色，因为它拍的是整页位图；
            //  本地只搬 DOM，铺实色会把页面自己的渐变挡掉，所以留空、让真实页面从透明处透上来。）
            if (props.backdrop) {
              // 位置与尺寸没变就不重拍：拖动时每帧走一遍整个 body 太贵（上游同一张 `page` 图）。
              const dpr = back.getTransform().a || 1
              const key = `${Math.round(area.left)}:${Math.round(area.top)}:${area.width}:${area.height}:${dpr}`
              if (page.stale || page.key !== key) {
                page.stale = false
                page.key = key
                page.canvas.width = Math.round(area.width * dpr)
                page.canvas.height = Math.round(area.height * dpr)
                const pc = page.canvas.getContext('2d')
                if (pc) {
                  pc.setTransform(dpr, 0, 0, dpr, 0, 0)
                  pc.clearRect(0, 0, area.width, area.height)
                  drawAround(pc, document.body, area, 0, {
                    skip: el => el === canvas || root.contains(el) || el.hasAttribute('data-glass-skip'),
                    onStale: () => {
                      page.stale = true
                      again()
                    },
                  })
                }
              }
              back.drawImage(page.canvas, 0, 0, area.width, area.height)
            }
            back.translate(padX, padTop)
            front.translate(padX, padTop)
            if (overGlass.value) {
              // 轨道自己也是一块玻璃：页面 → 轨道那块玻璃 → 还没被镜片清空的胶囊底。
              const pane = [...root.querySelectorAll<HTMLCanvasElement>(':scope > canvas')].find(c => c !== canvas && c.width > 1)
              if (pane) {
                const dpr = window.devicePixelRatio || 1
                back.drawImage(
                  pane,
                  Number.parseFloat(pane.style.left) || 0,
                  Number.parseFloat(pane.style.top) || 0,
                  Number.parseFloat(pane.style.width) || pane.width / dpr,
                  Number.parseFloat(pane.style.height) || pane.height / dpr,
                )
              }
              // 清透的镜片把标签连轨道一起弯；磨砂的只弯标签自己。
              // 轨道是玻璃时胶囊底由这张图来清，所以镜片本身没有一块平的色要清（`frost` / `blur` 都为 0）。
              // 这块色按**镜片自己的形状**铺（上游 `pillShape`），不是高亮框：镜片在移动时会胀大，
              // 按高亮框铺会在胀出来的那一圈留下接缝。
              if (pc < 1) {
                const hl = root.querySelector<HTMLElement>('[data-glass-highlight]')
                if (hl) {
                  back.globalAlpha = 1 - pc
                  back.fillStyle = getComputedStyle(hl).backgroundColor
                  back.beginPath()
                  back.roundRect(mx.x - hx, my.x - hy, 2 * hx, 2 * hy, radius)
                  back.fill()
                  back.globalAlpha = 1
                }
              }
            }
            paintOptions(overGlass.value && frosted.value && unseen ? unseen : back, front, root, selectedColor, through, again)
          },
          refract: lerp(6, 37, pc) * OPTICS * lerp(0.06, 1, pc),
          magnify: 0.12 * pc,
          dispersion: 0.12 * pc,
          blurCenter: overGlass.value ? 0.35 * pc : lerp(0.35, 4, frost),
          blurEdge: overGlass.value ? 2.2 * pc : lerp(2.2, 4, frost),
          frost: overGlass.value ? 0 : frost,
        },
        cursorLight: true,
        pointerLight: true,
        // 镜片移动时边缘镜面反射的内容（清透）：选项周围的页面
        reflection: {
          height: tall,
          paint: (around, reach) => {
            drawAround(around, document.body, area, reach, {
              skip: el => el === canvas || el.hasAttribute('data-glass-skip'),
              onStale: () => {
                view.dirty = true
                engine.wake()
              },
            })
          },
        },
        screenX: box.left + mx.x,
        screenY: box.top + my.x,
      }
    },
    // 扁平高亮只有在镜片画出第一帧后才隐藏
    drawn: () => {
      if (!active || 'glassMoving' in root.dataset)
        return
      root.dataset.glassMoving = ''
      root.dataset.glassTraveling = ''
    },
    lost: () => {
      clearTimeout(holdTimer)
      clearTimeout(graceTimer)
      pressed = false
      finger = -1
      dragX = dragY = null
      stop()
    },
  }

  const measure = (): Box | null => {
    const hl = root.querySelector<HTMLElement>('[data-glass-highlight]')
    const el = hl?.parentElement
    if (!hl || !el)
      return null
    const a = root.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    if (b.width < 2 || b.height < 2)
      return null
    const c = engine.resolveColor(getComputedStyle(hl).backgroundColor)
    color = [c[0], c[1], c[2]]
    const s = engine.resolveColor(surfaceColorOf(root.parentElement))
    surface = [s[0], s[1], s[2]]
    const t = engine.resolveColor(getComputedStyle(root).backgroundColor)
    track = [lerp(s[0], t[0], t[3]), lerp(s[1], t[1], t[3]), lerp(s[2], t[2], t[3])]
    const st = getComputedStyle(el)
    if (!active)
      selectedColor = st.color
    // 高亮显示的圆角：自身的，或选项裁剪它时选项的
    let r = cornerOf(hl, b.width, b.height)
    if (st.overflowX !== 'visible' || st.overflowY !== 'visible')
      r = Math.max(r, cornerOf(el, b.width, b.height))
    const w = b.width
    const h = b.height
    return { x: b.left - a.left + w / 2, y: b.top - a.top + h / 2, w, h, r: r >= Math.min(w, h) / 2 - 0.5 ? null : r }
  }
  const applySync = (slide: boolean) => {
    const keepColor = selectedColor
    const old = target
    const next = measure()
    const same = !!next
      && !!old
      && Math.abs(next.x - old.x) < 0.5
      && Math.abs(next.y - old.y) < 0.5
      && Math.abs(next.w - old.w) < 0.5
      && Math.abs(next.h - old.h) < 0.5
      && next.r === old.r
    if (same)
      return
    // 按在下面出现的玻璃从此成为选中项的镜片：落位
    if (apart) {
      apart = leaving = false
      clearTimeout(graceTimer)
      fade?.cancel()
      fade = null
    }
    if (!slide || byKey || !next || !old || !view.visible || reduced.value) {
      target = next
      if (active && !pressed)
        stop()
      return
    }
    selectedColor = keepColor
    start()
    target = next
    engine.wake()
  }
  sync = applySync
  applySync(false)

  // 按下、拖动、松手。不捕获指针：轻点仍然会点击到选项
  let downX = 0
  let downY = 0
  let moved = false
  const localX = (e: PointerEvent) => e.clientX - root.getBoundingClientRect().left
  const localY = (e: PointerEvent) => e.clientY - root.getBoundingClientRect().top
  // 按在另一个选项上并按住时，玻璃从按下的位置长出（已是清透），选中的高亮淡出。
  // 松手之前不选中任何项。
  const appear = () => {
    holdTimer = 0
    if (!pressed || active || !target || !view.visible)
      return
    const all = options()
    if (!all.length)
      return
    const x = dragX ?? downX
    const y = dragY ?? downY
    const near = nearest(x, y, all)
    if (!near)
      return
    place(clampGoal(x, y, all, near, target.r))
    bud.x = bud.v = 0
    press.x = 1
    press.v = 0
    apart = active = true
    dragX = x
    dragY = y
    // 140ms：高亮已隐去并开始回程，玻璃才长出或收回
    const hl = root.querySelector('[data-glass-highlight]')
    fade = hl?.animate([{ opacity: getComputedStyle(hl).opacity }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'both' }) ?? null
    engine.wake()
  }
  // 这次按下没有选中任何项：玻璃缩回长出的位置，高亮恢复
  const leave = () => {
    graceTimer = 0
    if (!apart || pressed)
      return
    leaving = true
    fade?.reverse()
    engine.wake()
  }
  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== finger)
      return
    const x = localX(e)
    const y = localY(e)
    if (!moved && Math.abs(vertical ? y - downY : x - downX) < 4)
      return
    moved = true
    if (vertical)
      dragY = y
    else
      dragX = x
    // 还没按住足够久就开始拖动：玻璃立刻出现
    if (holdTimer) {
      clearTimeout(holdTimer)
      appear()
    }
    engine.wake()
  }
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== finger)
      return
    finger = -1
    removeEventListener('pointermove', onMove)
    removeEventListener('pointerup', onUp)
    removeEventListener('pointercancel', onUp)
    clearTimeout(holdTimer)
    holdTimer = 0
    pressed = false
    if (moved && (dragX !== null || dragY !== null) && e.type === 'pointerup') {
      const near = nearest(dragX ?? mx.x, dragY ?? my.x)
      if (near && !near.el.querySelector('[data-glass-highlight]')) {
        near.el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }))
        near.el.click()
      }
      else {
        apart = false // 拖回选中项上方，玻璃像普通拖动一样落位
      }
    }
    // 在出现的位置松手：随后的点击选中该选项。被取消的按下、或没有后续点击的按下不选中。
    if (apart) {
      if (e.type === 'pointercancel')
        leave()
      else
        graceTimer = window.setTimeout(leave, GRACE)
    }
    dragX = dragY = null
    engine.wake()
  }
  const onDown = (e: PointerEvent) => {
    byKey = false
    if (e.button !== 0 || finger !== -1 || reduced.value || !target || !view.visible)
      return
    const option = e.target instanceof Element ? e.target.closest('[role="radio"], [role="tab"]') : null
    if (!option)
      return
    clearTimeout(holdTimer)
    clearTimeout(graceTimer)
    // 新的按下会终止正在收回的玻璃
    if (leaving)
      stop()
    syncOrientation()
    pressed = true
    finger = e.pointerId
    moved = false
    downX = localX(e)
    downY = localY(e)
    // 玻璃在按下的位置打开。按在选中项上时镜片原地打开；
    // 按在别的项上时，快速点击让镜片照常滑过去；按住（HOLD）或拖动则让玻璃出现在下面。
    const other = !active && !option.querySelector('[data-glass-highlight]') && !option.matches(':disabled, [aria-disabled="true"], [data-disabled]')
    if (other)
      holdTimer = window.setTimeout(appear, HOLD)
    else
      start()
    addEventListener('pointermove', onMove)
    addEventListener('pointerup', onUp)
    addEventListener('pointercancel', onUp)
    engine.wake()
  }
  const onKey = () => {
    byKey = true
  }
  const onDragStart = (e: DragEvent) => {
    if (finger !== -1)
      e.preventDefault()
  }
  root.addEventListener('pointerdown', onDown)
  root.addEventListener('keydown', onKey, { capture: true })
  root.addEventListener('dragstart', onDragStart)
  const touchAction = root.style.touchAction
  syncOrientation()
  const mo = new MutationObserver(() => syncOrientation())
  mo.observe(root, { attributes: true, attributeFilter: ['aria-orientation', 'data-orientation'] })
  // 轨道后面压着页面的文字时，这条轨道要说出来（`data-glass-over-text`），由使用方的样式决定盖多少。
  // 上游在同一条口径下只对清透轨道做这件事：轨道本身是玻璃（frosted / hybrid）时它自己就盖住了。
  let looked = ''
  let looking = 0
  const look = () => {
    if (!view.visible || overGlass.value)
      return
    const r = root.getBoundingClientRect()
    // 跟着页面一起走时，背后还是同一片：位置没变就不用再判一次
    const at = `${Math.round(r.left + scrollX)}:${Math.round(r.top + scrollY)}`
    if (at === looked)
      return
    looked = at
    root.toggleAttribute('data-glass-over-text', textBehind(root))
  }
  const onScroll = (e: Event) => {
    if (e.target instanceof Element)
      looked = ''
    clearTimeout(looking)
    looking = window.setTimeout(look, 120)
  }
  addEventListener('scroll', onScroll, { passive: true, capture: true })
  const io = new IntersectionObserver((entries) => {
    const entry = entries[0]
    if (entry)
      view.visible = entry.isIntersecting
    look()
  })
  io.observe(root)
  const ro = new ResizeObserver(() => {
    looked = ''
    look()
    syncOrientation()
    if (!active)
      applySync(false)
  })
  ro.observe(root)
  engine.add(view)
  // 磨砂镜片走的是带 FACE 的那个 program：先让它去编译，第一帧就不用当场编（上游 `if (frosted) engine.prepare()`）。
  if (frosted.value)
    engine.prepare()

  teardown = () => {
    engine.remove(view)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    io.disconnect()
    ro.disconnect()
    mo.disconnect()
    clearTimeout(looking)
    removeEventListener('scroll', onScroll, { capture: true })
    root.removeAttribute('data-glass-over-text')
    root.removeEventListener('pointerdown', onDown)
    root.removeEventListener('keydown', onKey, { capture: true })
    root.removeEventListener('dragstart', onDragStart)
    removeEventListener('pointermove', onMove)
    removeEventListener('pointerup', onUp)
    removeEventListener('pointercancel', onUp)
    clearTimeout(holdTimer)
    clearTimeout(graceTimer)
    fade?.cancel()
    root.style.touchAction = touchAction
    sync = null
    delete root.dataset.glassMoving
    delete root.dataset.glassTraveling
  }
}
</script>

<template>
  <canvas ref="canvasEl" aria-hidden="true" class="lg-lens" />
</template>
