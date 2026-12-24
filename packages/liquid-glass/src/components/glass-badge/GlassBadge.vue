<script setup lang="ts">
import type { GlassView, Rgb } from '../../engine/engine'
import { useStyle } from '@oiij/css-render'
import { computed, onBeforeUnmount, onMounted, useSlots, useTemplateRef, watch } from 'vue'
import { drawAround, drawDom } from '../../engine/dom-snapshot'
import { getGlassEngine, rgbCss, surfaceColorOf } from '../../engine/engine'
import { ensureGlassStyles } from '../glass-layer/glass-layer-core'
import { cName, glassBadgeCssr } from './glass-badge.cssr'

defineOptions({ name: 'GlassBadge' })

const props = withDefaults(defineProps<{
  /** 分隔点的颜色，默认取文字颜色 */
  dotColor?: string
  /** 静止时文字滚动的循环速度（圈/秒） */
  speed?: number
  /** 底色覆盖程度（0–1） */
  tint?: number
}>(), {
  speed: 0.4,
  tint: 0.82,
})

const slots = useSlots()

/** 从插槽里取出纯文本，徽标只承载一行文字。 */
function readText(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number')
    return String(value)
  if (Array.isArray(value))
    return value.map(readText).join('')
  if (value && typeof value === 'object' && 'children' in value)
    return readText((value as { children: unknown }).children)
  return ''
}

const text = computed(() => readText(slots.default?.() ?? []))

useStyle(cName, glassBadgeCssr())

if (typeof document !== 'undefined')
  ensureGlassStyles()

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')

const OPTION_UNITS = 80
const OPTICS = (OPTION_UNITS * 1.35) / 120

let dispose: (() => void) | null = null
let refresh: (() => void) | null = null

onMounted(() => {
  const canvas = canvasRef.value
  const host = canvas?.parentElement
  const ctx = canvas?.getContext('2d')
  const engine = getGlassEngine()
  if (!canvas || !host || !ctx || !engine)
    return

  let w = 0
  let h = 0
  let surface: Rgb = [1, 1, 1]
  let paint = 'blue'
  let ink = 'white'
  let font = '600 12px sans-serif'
  let offset = 0
  let still = false
  // 指针停在徽标上就停下滚动（WCAG 2.2.2：自动开始、超过 5 秒的移动内容要有暂停的办法），
  // 停下时 step 返回 false，引擎不再为它排帧；离开后从原处接着滚。
  let paused = false
  const snap = { small: document.createElement('canvas'), stale: true, at: 0 }

  let view: GlassView

  const dirty = () => {
    view.dirty = true
    engine.wake()
  }

  const measure = () => {
    w = host.offsetWidth
    h = host.offsetHeight
    const s = engine.resolveColor(surfaceColorOf(host.parentElement))
    surface = [s[0], s[1], s[2]]
    // 徽标是自绘玻璃：字色只认组件自己声明的 color。
    // 不要读 --lg-on-glass —— 那个变量会从外面的玻璃宿主一路继承下来，一旦读到就会把字
    // 改成外面的对比色，而字色只在重新量尺寸时才取一次，指针离开后颜色就留在那里回不去。
    // 底色只在非 ready 态读得到（ready 态被 GLASS_CSS 置为透明），读完再恢复 ready。
    const had = 'glassReady' in host.dataset
    if (had)
      delete host.dataset.glassReady
    // 属性刚删，强制一次样式解析，避免读到删之前的缓存值。
    void host.offsetWidth
    const st = getComputedStyle(host)
    const p = engine.resolveColor(st.backgroundColor)
    const own = st.color
    if (had)
      host.dataset.glassReady = ''
    paint = rgbCss([p[0], p[1], p[2]])
    ink = own
    font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`
    snap.stale = true
  }

  refresh = () => {
    snap.stale = true
    dirty()
  }

  view = {
    canvas,
    ctx,
    dirty: true,
    visible: false,
    step: (dt, reduced) => {
      still = reduced
      if (reduced || !view.visible || paused)
        return false
      offset += dt * props.speed
      return true
    },
    lens: (redraw) => {
      if (redraw || !w)
        measure()
      if (w < 2 || h < 2)
        return null
      const padX = 6
      const padTop = 8
      const padBottom = Math.round(h * 0.9 + 6)
      const box = host.getBoundingClientRect()
      return {
        left: -padX,
        top: -padTop,
        width: w + 2 * padX,
        height: h + padTop + padBottom,
        unit: h / OPTION_UNITS,
        cx: padX + w / 2,
        cy: padTop + h / 2,
        hx: w / 2,
        hy: h / 2,
        radius: 999,
        bodyX: 0,
        bevel: OPTION_UNITS * 0.42,
        shadow: 0.1,
        shadowSoftness: 30 * OPTICS,
        shadowOffset: 12 * OPTICS,
        strength: 1,
        color: surface,
        surface,
        edgeClear: 0,
        refraction: {
          paint: (back) => {
            const dpr = back.getTransform().a
            back.translate(padX, padTop)
            // 徽标背后只画一份四分之一分辨率的画面，作为廉价的模糊。
            const now = performance.now()
            const W = back.canvas.width
            const H = back.canvas.height
            if (snap.stale || now - snap.at > 500) {
              snap.stale = false
              snap.at = now
              const sw = Math.max(1, Math.round(W / 4))
              const sh = Math.max(1, Math.round(H / 4))
              snap.small.width = sw
              snap.small.height = sh
              const sc = snap.small.getContext('2d')
              if (sc) {
                sc.setTransform(dpr / 4, 0, 0, dpr / 4, (padX * dpr) / 4, (padTop * dpr) / 4)
                sc.fillStyle = rgbCss(surface)
                sc.fillRect(-padX, -padTop, W, H)
                const root = host.offsetParent ?? document.body
                drawDom(sc, root, {
                  origin: { left: box.left, top: box.top },
                  region: { left: box.left - padX, top: box.top - padTop, right: box.right + padX, bottom: box.bottom + padBottom },
                  skip: el => el === host,
                  onStale: () => {
                    snap.stale = true
                    view.dirty = true
                    engine.wake()
                  },
                })
              }
            }
            back.save()
            back.setTransform(1, 0, 0, 1, 0, 0)
            back.imageSmoothingQuality = 'high'
            back.drawImage(snap.small, 0, 0, W, H)
            back.restore()
            back.globalAlpha = props.tint
            back.fillStyle = paint
            back.fillRect(-padX, -padTop, w + 2 * padX, h + padTop + padBottom)
            back.globalAlpha = 1
            back.font = font
            back.textBaseline = 'middle'
            back.fillStyle = ink
            const mid = h / 2 + 0.5
            if (still) {
              back.textAlign = 'center'
              back.fillText(text.value, w / 2, mid)
              return
            }
            const tw = back.measureText(text.value).width + 12
            back.textAlign = 'left'
            for (let x = -((offset % 1) * tw) - tw; x < w + tw; x += tw) {
              back.fillStyle = ink
              back.fillText(text.value, x + 6, mid)
              back.fillStyle = props.dotColor ?? ink
              back.fillRect(x - 2, h / 2 - 1.5, 4, 4)
            }
          },
          refract: 22 * OPTICS,
          magnify: 0.1,
          dispersion: 0.12,
          blurCenter: 0,
          blurEdge: 2.2,
          frost: 0,
        },
        cursorLight: true,
        pointerLight: true,
        // 清透徽标的边缘映照周围的页面；自带颜色的徽标不映照。
        reflection: props.tint > 0.6
          ? undefined
          : {
              height: h,
              paint: (around, reach) => {
                drawAround(around, document.body, { left: box.left - padX, top: box.top - padTop, width: w + 2 * padX, height: h + padTop + padBottom }, reach, {
                  skip: el => el === host || el.hasAttribute('data-glass-skip'),
                  onStale: dirty,
                })
              },
            },
        screenX: box.left + w / 2,
        screenY: box.top + h / 2,
      }
    },
    drawn: () => {
      host.dataset.glassReady = ''
    },
    lost: () => {
      delete host.dataset.glassReady
    },
  }

  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry?.isIntersecting ?? false
    dirty()
  })
  io.observe(host)
  const ro = new ResizeObserver(dirty)
  ro.observe(host)
  const parent = host.offsetParent
  if (parent)
    ro.observe(parent)

  const enter = (e: Event) => {
    if ((e as PointerEvent).pointerType !== 'mouse')
      return
    paused = true
    // 画布停下时，DOM 兜底里的滚动文字也一起停：徽标自身 pointer-events 为 none，:hover 永远不成立。
    host.setAttribute('data-glass-paused', '')
    dirty()
  }
  const leave = () => {
    paused = false
    host.removeAttribute('data-glass-paused')
    dirty()
  }
  parent?.addEventListener('pointerenter', enter)
  parent?.addEventListener('pointerleave', leave)

  engine.add(view)
  dispose = () => {
    host.removeAttribute('data-glass-paused')
    engine.remove(view)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    io.disconnect()
    ro.disconnect()
    parent?.removeEventListener('pointerenter', enter)
    parent?.removeEventListener('pointerleave', leave)
    delete host.dataset.glassReady
    refresh = null
  }
})

onBeforeUnmount(() => {
  dispose?.()
  dispose = null
})

watch([text, () => props.dotColor, () => props.tint, () => props.speed], () => {
  refresh?.()
})
</script>

<template>
  <span class="lg-badge" data-glass-host>
    <canvas ref="canvas" class="lg-badge__canvas" aria-hidden="true" />
    <span class="lg-badge__sr">{{ text }}</span>
    <!-- 玻璃绘制前与不支持 WebGL2 时的兜底滚动文字 -->
    <span aria-hidden="true" data-glass-fallback class="lg-badge__fallback">
      <span data-glass-marquee class="lg-badge__marquee">
        <span v-for="i in 4" :key="i" class="lg-badge__unit">
          <span class="lg-badge__label">{{ text }}</span>
          <span class="lg-badge__dot" :style="{ backgroundColor: props.dotColor ?? 'currentColor' }" />
        </span>
      </span>
    </span>
    <span aria-hidden="true" data-glass-fallback class="lg-badge__still">{{ text }}</span>
  </span>
</template>
